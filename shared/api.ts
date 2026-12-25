export interface PublicSettings {
  userName: string
  /** The key itself never goes to the renderer. */
  hasGeminiKey: boolean
}

export interface SettingsUpdate {
  userName?: string
  /** A new key, or null to remove the stored key. */
  geminiKey?: string | null
}

export interface SaveResult {
  settings: PublicSettings
  /** False when the system has no secure storage. The key then lasts until the app quits. */
  keyPersisted: boolean
}

export interface ChatTurn {
  role: 'user' | 'assistant'
  content: string
}

export interface CapturedMessage {
  platform: string
  content: string
}

export type AIResult = { ok: true; text: string } | { ok: false; error: string }

export interface OmniChatApi {
  getSettings: () => Promise<PublicSettings>
  saveSettings: (update: SettingsUpdate) => Promise<SaveResult>
  chat: (turns: ChatTurn[]) => Promise<AIResult>
  summarize: (messages: CapturedMessage[]) => Promise<AIResult>
}
