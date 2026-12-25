import type { Service } from './services'

export type NavigationDecision = 'allow' | 'external' | 'block'

const parse = (url: string): URL | null => {
  try {
    return new URL(url)
  } catch {
    return null
  }
}

const hostMatches = (host: string, pattern: string) =>
  pattern.startsWith('*.')
    ? host === pattern.slice(2) || host.endsWith(pattern.slice(1))
    : host === pattern

/** Matches whole path segments, so `/client` matches `/client/T1` but not `/clients`. */
const pageMatches = (url: URL, page: string) => {
  const slash = page.indexOf('/')
  const prefix = page.slice(slash).replace(/\/$/, '')
  return (
    hostMatches(url.hostname, page.slice(0, slash)) &&
    (url.pathname === prefix || url.pathname.startsWith(`${prefix}/`))
  )
}

const isSecure = (url: URL) => url.protocol === 'https:' && !url.port

export const isServiceUrl = (service: Service, url: string) => {
  const parsed = parse(url)
  return !!parsed && isSecure(parsed) && service.hosts.some((host) => hostMatches(parsed.hostname, host))
}

/** Only web links may leave the app. Other schemes can start programs on the computer. */
export const canOpenExternally = (url: string) => {
  const parsed = parse(url)
  return parsed?.protocol === 'https:' || parsed?.protocol === 'http:'
}

/**
 * Decides where a link in a service page opens.
 *
 * Links clicked in the messaging app open in the browser. Until the app itself is
 * open, the user is signing in, and a company sign-in can go through any HTTPS
 * host, so those pages stay inside.
 */
export const decideNavigation = (service: Service, currentUrl: string, targetUrl: string): NavigationDecision => {
  const target = parse(targetUrl)
  if (!target || !canOpenExternally(targetUrl)) return 'block'
  if (!isSecure(target)) return 'external'

  const matches = (pages: string[], url: URL) => pages.some((page) => pageMatches(url, page))
  if (matches(service.appPages, target) || matches(service.authPages, target)) return 'allow'

  const current = parse(currentUrl)
  const appIsOpen = !!current && matches(service.appPages, current)
  return appIsOpen ? 'external' : 'allow'
}
