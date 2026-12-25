import fs from 'node:fs'
import path from 'node:path'
import type { PublicSettings, SaveResult, SettingsUpdate } from '../shared/api'

/** The parts of Electron's safeStorage that the store uses. */
export interface Cipher {
  isAvailable: () => boolean
  encrypt: (plain: string) => Buffer
  decrypt: (encrypted: Buffer) => string
}

interface StoredSettings {
  userName: string
  encryptedGeminiKey?: string
}

const readStored = (file: string): StoredSettings => {
  try {
    const data: unknown = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (!data || typeof data !== 'object') return { userName: '' }
    const { userName, encryptedGeminiKey } = data as Record<string, unknown>
    return {
      userName: typeof userName === 'string' ? userName : '',
      encryptedGeminiKey: typeof encryptedGeminiKey === 'string' ? encryptedGeminiKey : undefined,
    }
  } catch {
    return { userName: '' } // No file yet, or a damaged one.
  }
}

/** Keeps the settings on disk, with the API key encrypted by the operating system. */
export class SettingsStore {
  private stored: StoredSettings
  private geminiKey: string | null = null

  constructor(private readonly file: string, private readonly cipher: Cipher) {
    this.stored = readStored(file)
    if (this.stored.encryptedGeminiKey && cipher.isAvailable()) {
      try {
        this.geminiKey = cipher.decrypt(Buffer.from(this.stored.encryptedGeminiKey, 'base64'))
      } catch (error) {
        console.error('Could not decrypt the saved Gemini key:', error)
      }
    }
  }

  getGeminiKey() {
    return this.geminiKey
  }

  getPublic(): PublicSettings {
    return { userName: this.stored.userName, hasGeminiKey: this.geminiKey !== null }
  }

  save(update: SettingsUpdate): SaveResult {
    const next = { ...this.stored }
    let key = this.geminiKey
    if (typeof update.userName === 'string') next.userName = update.userName.trim()
    if (update.geminiKey !== undefined) {
      key = update.geminiKey?.trim() || null
      next.encryptedGeminiKey =
        key && this.cipher.isAvailable() ? this.cipher.encrypt(key).toString('base64') : undefined
    }

    // Write a new file and rename it, so a crash can't leave half a file.
    fs.mkdirSync(path.dirname(this.file), { recursive: true })
    const temporary = `${this.file}.tmp`
    fs.writeFileSync(temporary, JSON.stringify(next), { mode: 0o600 })
    fs.renameSync(temporary, this.file)

    this.stored = next
    this.geminiKey = key
    return { settings: this.getPublic(), keyPersisted: key === null || next.encryptedGeminiKey !== undefined }
  }
}
