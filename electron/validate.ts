import type { CapturedMessage, ChatTurn, SettingsUpdate } from '../shared/api'

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

export const parseTurns = (value: unknown): ChatTurn[] =>
  Array.isArray(value)
    ? value.filter(
        (turn): turn is ChatTurn =>
          isRecord(turn) && (turn.role === 'user' || turn.role === 'assistant') && typeof turn.content === 'string',
      )
    : []

export const parseMessages = (value: unknown): CapturedMessage[] =>
  Array.isArray(value)
    ? value.filter(
        (message): message is CapturedMessage =>
          isRecord(message) && typeof message.platform === 'string' && typeof message.content === 'string',
      )
    : []

export const parseSettingsUpdate = (value: unknown): SettingsUpdate => {
  if (!isRecord(value)) return {}
  const update: SettingsUpdate = {}
  if (typeof value.userName === 'string') update.userName = value.userName
  if (typeof value.geminiKey === 'string' || value.geminiKey === null) update.geminiKey = value.geminiKey
  return update
}
