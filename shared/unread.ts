/** Reads the count from titles such as "(3) Discord" or "Inbox (1,204) - Gmail". */
export const unreadFromTitle = (title: string): number => {
  const match = title.match(/\((\d[\d,.]*)\+?\)/)
  return match ? parseInt(match[1].replace(/[,.]/g, ''), 10) : 0
}

export const badgeLabel = (count: number) => (count > 9 ? '9+' : String(count))
