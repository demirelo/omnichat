// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { OmniChatApi } from '../shared/api'
import { badgeLabel, unreadFromTitle } from '../shared/unread'
import { loadSettings } from '../src/services/legacySettings'
import { MemoryService } from '../src/services/MemoryService'
import { getScraperScript, parseScrapedMessage } from '../src/services/MessageScraper'

beforeEach(() => localStorage.clear())

describe('unread counts', () => {
  it.each([
    ['(3) Discord', 3],
    ['Inbox (1,204) - Gmail', 1204],
    ['Slack', 0],
    ['Notes (draft)', 0],
  ])('reads %s', (title, count) => expect(unreadFromTitle(title)).toBe(count))

  it('shortens large counts', () => {
    expect(badgeLabel(9)).toBe('9')
    expect(badgeLabel(10)).toBe('9+')
  })
})

describe('MemoryService', () => {
  it('skips repeated and empty messages but keeps the same text from another service', () => {
    const memory = new MemoryService(localStorage)
    memory.addMessage('slack', 'Hello')
    memory.addMessage('slack', ' Hello ')
    memory.addMessage('slack', '  ')
    memory.addMessage('discord', 'Hello')
    expect(memory.getMessages()).toHaveLength(2)
  })

  it('keeps the 100 newest messages after a restart', () => {
    const memory = new MemoryService(localStorage)
    for (let i = 0; i < 150; i++) memory.addMessage('slack', `Message ${i}`)
    memory.flush()
    const loaded = new MemoryService(localStorage).getMessages()
    expect(loaded).toHaveLength(100)
    expect(loaded[99].content).toBe('Message 149')
  })

  it('writes one time for many messages', () => {
    vi.useFakeTimers()
    const write = vi.spyOn(Storage.prototype, 'setItem')
    const memory = new MemoryService(localStorage)
    for (let i = 0; i < 50; i++) memory.addMessage('slack', `Message ${i}`)
    vi.runAllTimers()
    expect(write).toHaveBeenCalledTimes(1)
    write.mockRestore()
    vi.useRealTimers()
  })

  it('deletes saved messages and does not write them again', () => {
    const memory = new MemoryService(localStorage)
    memory.addMessage('slack', 'Hello')
    memory.clear()
    expect(memory.getMessages()).toEqual([])
    expect(localStorage.length).toBe(0)
  })

  it.each(['null', '{"messages":[null,{"platform":1}]}'])('starts with damaged data: %s', (data) => {
    localStorage.setItem('omnichat_memory', data)
    expect(new MemoryService(localStorage).getMessages()).toEqual([])
  })
})

describe('loadSettings', () => {
  const setup = (keyPersisted: boolean) => {
    const saveSettings = vi.fn<OmniChatApi['saveSettings']>(async (update) => ({
      settings: { userName: update.userName ?? '', hasGeminiKey: !!update.geminiKey },
      keyPersisted,
    }))
    const api = { getSettings: async () => ({ userName: '', hasGeminiKey: false }), saveSettings } as unknown as OmniChatApi
    return { api, saveSettings }
  }
  const legacy = JSON.stringify({ userName: 'Sam', geminiKey: 'old-key', openaiKey: 'unused' })

  it('moves old settings, then deletes the plain text', async () => {
    localStorage.setItem('omnichat_settings', legacy)
    const { api, saveSettings } = setup(true)
    expect(await loadSettings(api, localStorage)).toEqual({ userName: 'Sam', hasGeminiKey: true })
    expect(saveSettings).toHaveBeenCalledWith({ userName: 'Sam', geminiKey: 'old-key' })
    expect(localStorage.length).toBe(0)
  })

  it('keeps the old copy when the key cannot be stored safely', async () => {
    localStorage.setItem('omnichat_settings', legacy)
    await loadSettings(setup(false).api, localStorage)
    expect(localStorage.getItem('omnichat_settings')).toBe(legacy)
  })

  it('does not save when there is nothing to move, or when the old data is damaged', async () => {
    const { api, saveSettings } = setup(true)
    await loadSettings(api, localStorage)
    localStorage.setItem('omnichat_settings', '{broken')
    await loadSettings(api, localStorage)
    expect(saveSettings).not.toHaveBeenCalled()
  })
})

describe('message scraper', () => {
  it('finds messages already on the page and new messages inside added elements', async () => {
    document.body.innerHTML = '<div class="c-message__body">First</div><p>Menu</p>'
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    window.eval(getScraperScript('slack'))
    const list = document.createElement('section')
    list.innerHTML = '<div><div class="c-message__body">Second</div></div><p>Online</p>'
    document.body.append(list)
    await new Promise((resolve) => setTimeout(resolve))
    const found = log.mock.calls.map(([line]) => parseScrapedMessage(String(line)))
    log.mockRestore()
    expect(found).toEqual(['First', 'Second'])
  })

  it('ignores other console lines', () => {
    expect(parseScrapedMessage('hello')).toBeNull()
    expect(parseScrapedMessage('__OMNICHAT_MSG__:{broken')).toBeNull()
    expect(parseScrapedMessage('__OMNICHAT_MSG__:{"content":5}')).toBeNull()
  })
})
