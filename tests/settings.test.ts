import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SettingsStore, type Cipher } from '../electron/settings'

const flip = (data: Buffer) => Buffer.from(data.map((byte) => byte ^ 0xff))
const cipher = (available = true): Cipher => ({
  isAvailable: () => available,
  encrypt: (plain) => flip(Buffer.from(plain)),
  decrypt: (encrypted) => flip(encrypted).toString(),
})

let folder: string
let file: string
beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'omnichat-'))
  file = path.join(folder, 'data', 'settings.json')
})
afterEach(() => fs.rmSync(folder, { recursive: true }))

describe('SettingsStore', () => {
  it('keeps the key after a restart and never writes it as plain text', () => {
    const result = new SettingsStore(file, cipher()).save({ userName: ' Sam ', geminiKey: 'secret-key' })
    expect(result).toEqual({ settings: { userName: 'Sam', hasGeminiKey: true }, keyPersisted: true })
    expect(fs.readFileSync(file, 'utf8')).not.toContain('secret-key')
    expect(new SettingsStore(file, cipher()).getGeminiKey()).toBe('secret-key')
  })

  it('keeps the key when only the name changes', () => {
    const store = new SettingsStore(file, cipher())
    store.save({ geminiKey: 'secret-key' })
    store.save({ userName: 'Sam' })
    expect(new SettingsStore(file, cipher()).getGeminiKey()).toBe('secret-key')
  })

  it('removes the key', () => {
    const store = new SettingsStore(file, cipher())
    store.save({ geminiKey: 'secret-key' })
    expect(store.save({ geminiKey: null }).settings.hasGeminiKey).toBe(false)
    expect(new SettingsStore(file, cipher()).getGeminiKey()).toBeNull()
  })

  it('keeps the key only in memory when there is no secure storage', () => {
    const store = new SettingsStore(file, cipher(false))
    expect(store.save({ geminiKey: 'secret-key' }).keyPersisted).toBe(false)
    expect(store.getGeminiKey()).toBe('secret-key')
    expect(fs.readFileSync(file, 'utf8')).not.toContain('secret-key')
  })

  it.each(['{broken', 'null', '[]', '{"userName":5,"encryptedGeminiKey":{}}'])('starts with a damaged file: %s', (content) => {
    fs.mkdirSync(path.dirname(file))
    fs.writeFileSync(file, content)
    expect(new SettingsStore(file, cipher()).getPublic()).toEqual({ userName: '', hasGeminiKey: false })
  })

  it('starts when the key cannot be decrypted', () => {
    new SettingsStore(file, cipher()).save({ geminiKey: 'secret-key' })
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const broken = { ...cipher(), decrypt: () => { throw new Error('changed keychain') } }
    expect(new SettingsStore(file, broken).getGeminiKey()).toBeNull()
    log.mockRestore()
  })
})
