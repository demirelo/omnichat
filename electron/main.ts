import { app, BrowserWindow, dialog, ipcMain, Menu, MenuItem, safeStorage, session, shell } from 'electron'
import type { IpcMainInvokeEvent, Session, WebContents } from 'electron'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { canOpenExternally, decideNavigation, isServiceUrl } from '../shared/navigation'
import { partitionFor, SERVICES, type Service } from '../shared/services'
import { AIService } from './ai'
import { SettingsStore } from './settings'
import { parseMessages, parseSettingsUpdate, parseTurns } from './validate'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const APP_ROOT = path.join(__dirname, '..')

const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
const RENDERER_DIST = path.join(APP_ROOT, 'dist')

// The permissions that the messaging apps need for calls, alerts and copy.
const ALLOWED_PERMISSIONS = new Set([
  'notifications',
  'media',
  'fullscreen',
  'clipboard-read',
  'clipboard-sanitized-write',
])

let win: BrowserWindow | null = null
const servicesBySession = new Map<Session, Service>()

const openExternal = (url: string) => {
  if (canOpenExternally(url)) void shell.openExternal(url)
}

// The services refuse browsers they don't know, so remove the Electron and app names.
app.userAgentFallback = app.userAgentFallback
  .split(' ')
  .filter((part) => !part.startsWith('Electron/') && !part.toLowerCase().startsWith(`${app.name.toLowerCase()}/`))
  .join(' ')

function prepareServiceSessions() {
  for (const service of SERVICES) {
    const serviceSession = session.fromPartition(partitionFor(service.id))
    servicesBySession.set(serviceSession, service)
    serviceSession.setPermissionRequestHandler((_contents, permission, callback, details) => {
      callback(ALLOWED_PERMISSIONS.has(permission) && isServiceUrl(service, details.requestingUrl))
    })
    serviceSession.setPermissionCheckHandler(
      (_contents, permission, origin) => ALLOWED_PERMISSIONS.has(permission) && isServiceUrl(service, origin),
    )
  }
}

function registerIpc() {
  const settings = new SettingsStore(path.join(app.getPath('userData'), 'settings.json'), {
    // On Linux without a keyring, Electron "encrypts" with a fixed password. That isn't secure storage.
    isAvailable: () =>
      safeStorage.isEncryptionAvailable() &&
      (process.platform !== 'linux' || safeStorage.getSelectedStorageBackend() !== 'basic_text'),
    encrypt: (plain) => safeStorage.encryptString(plain),
    decrypt: (encrypted) => safeStorage.decryptString(encrypted),
  })
  const ai = new AIService(
    () => settings.getGeminiKey(),
    () => settings.getPublic().userName,
  )

  const handle = (channel: string, run: (payload: unknown) => unknown) =>
    ipcMain.handle(channel, (event: IpcMainInvokeEvent, payload: unknown) => {
      if (event.senderFrame !== win?.webContents.mainFrame) throw new Error('Request refused')
      return run(payload)
    })

  handle('settings:get', () => settings.getPublic())
  handle('settings:save', (payload) => settings.save(parseSettingsUpdate(payload)))
  handle('ai:chat', (payload) => ai.chat(parseTurns(payload)))
  handle('ai:summarize', (payload) => ai.summarize(parseMessages(payload)))
  return ai
}

function createWindow() {
  win = new BrowserWindow({
    icon: path.join(VITE_DEV_SERVER_URL ? path.join(APP_ROOT, 'public') : RENDERER_DIST, 'electron-vite.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      webviewTag: true,
    },
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 12, y: 12 },
    width: 1200,
    height: 800,
  })
  win.on('closed', () => {
    win = null
  })

  // The window shows only the app itself. All other pages go in the browser.
  win.webContents.on('will-navigate', (event, url) => {
    if (VITE_DEV_SERVER_URL && url.startsWith(VITE_DEV_SERVER_URL)) return
    event.preventDefault()
    openExternal(url)
  })

  win.webContents.on('will-attach-webview', (event, webPreferences, params) => {
    delete webPreferences.preload
    webPreferences.nodeIntegration = false
    webPreferences.contextIsolation = true
    webPreferences.sandbox = true
    const service = SERVICES.find(({ id }) => params.partition === partitionFor(id))
    if (!service || !isServiceUrl(service, params.src)) event.preventDefault()
  })

  if (VITE_DEV_SERVER_URL) {
    void win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    void win.loadFile(path.join(RENDERER_DIST, 'index.html'))
  }
}

async function refineSelection(ai: AIService, contents: WebContents, text: string) {
  const result = await ai.refine(text)
  if (contents.isDestroyed()) return
  if (result.ok) {
    await contents.insertText(result.text)
  } else if (win) {
    await dialog.showMessageBox(win, { type: 'warning', message: 'Refine with AI did not work', detail: result.error })
  }
}

function setUpWebview(contents: WebContents, ai: AIService) {
  const service = servicesBySession.get(contents.session)
  if (!service) return

  contents.on('will-navigate', (event, url) => {
    const decision = decideNavigation(service, contents.getURL(), url)
    if (decision === 'allow') return
    event.preventDefault()
    if (decision === 'external') openExternal(url)
  })

  contents.on('context-menu', (_, params) => {
    const menu = new Menu()
    if (params.selectionText.trim() && params.isEditable) {
      menu.append(
        new MenuItem({
          label: 'Refine with AI',
          click: () => void refineSelection(ai, contents, params.selectionText),
        }),
      )
      menu.append(new MenuItem({ type: 'separator' }))
    }
    menu.append(new MenuItem({ role: 'copy' }))
    menu.append(new MenuItem({ role: 'paste' }))
    menu.append(new MenuItem({ role: 'cut' }))
    menu.append(new MenuItem({ role: 'selectAll' }))
    menu.append(new MenuItem({ type: 'separator' }))
    menu.append(new MenuItem({ label: `Reload ${service.label}`, click: () => void contents.loadURL(service.url) }))
    menu.popup()
  })
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (app.isReady() && BrowserWindow.getAllWindows().length === 0) createWindow()
})

void app.whenReady().then(() => {
  prepareServiceSessions()
  const ai = registerIpc()
  app.on('web-contents-created', (_, contents) => {
    contents.setWindowOpenHandler(({ url }) => {
      openExternal(url)
      return { action: 'deny' }
    })
    if (contents.getType() === 'webview') setUpWebview(contents, ai)
  })
  createWindow()
})
