import { contextBridge, ipcRenderer } from 'electron'
import type { OmniChatApi } from '../shared/api'

// Expose these four calls only, never ipcRenderer itself.
const api: OmniChatApi = {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (update) => ipcRenderer.invoke('settings:save', update),
  chat: (turns) => ipcRenderer.invoke('ai:chat', turns),
  summarize: (messages) => ipcRenderer.invoke('ai:summarize', messages),
}

contextBridge.exposeInMainWorld('omnichat', api)
