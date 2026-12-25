import { describe, expect, it } from 'vitest'
import { canOpenExternally, decideNavigation, isServiceUrl } from '../shared/navigation'
import { SERVICES, type ServiceId } from '../shared/services'

const service = (id: ServiceId) => SERVICES.find((item) => item.id === id)!

describe('decideNavigation', () => {
  it.each(SERVICES.map((item) => [item.label, item] as const))('lets %s open its own app', (_, item) => {
    expect(decideNavigation(item, item.url, item.url)).toBe('allow')
    expect(decideNavigation(item, '', item.url)).toBe('allow')
    expect(isServiceUrl(item, item.url)).toBe(true)
  })

  it.each([
    ['gmail', 'https://mail.google.com/mail/u/0/', 'https://accounts.google.com/ServiceLogin'],
    ['gmail', 'https://accounts.google.com/signin', 'https://mail.google.com/mail/u/0/'],
    ['slack', 'https://slack.com/signin', 'https://acme.slack.com/sso/saml/start'],
    ['slack', 'https://acme.slack.com/', 'https://acme.okta.com/app/slack/sso'],
    ['slack', 'https://acme.okta.com/login', 'https://acme.slack.com/sso/saml'],
    ['discord', 'https://discord.com/channels/@me', 'https://discord.com/login'],
  ] as const)('keeps %s sign-in inside: %s to %s', (id, from, to) => {
    expect(decideNavigation(service(id), from, to)).toBe('allow')
  })

  it.each([
    ['slack', 'https://app.slack.com/client/T1/C1', 'https://example.com/'],
    ['slack', 'https://app.slack.com/client/T1/C1', 'https://slack.com/help'],
    ['slack', 'https://app.slack.com/client/T1/C1', 'https://app.slack.com/clients'],
    ['slack', 'https://app.slack.com/client/T1/C1', 'https://app.slack.com.evil.example/client'],
    ['slack', 'https://app.slack.com/client/T1/C1', 'https://evilslack.com/signin'],
    ['slack', 'https://app.slack.com/client/T1/C1', 'https://example.com/client'],
    ['discord', 'https://discord.com/channels/1/2', 'http://discord.com/app'],
    ['telegram', 'https://web.telegram.org/k/', 'https://telegram.org/faq'],
  ] as const)('sends links from %s to the browser: %s to %s', (id, from, to) => {
    expect(decideNavigation(service(id), from, to)).toBe('external')
  })

  it.each(['slack://open', 'file:///etc/passwd', 'javascript:alert(1)', 'not a url'])('blocks %s', (target) => {
    expect(decideNavigation(service('slack'), '', target)).toBe('block')
    expect(canOpenExternally(target)).toBe(false)
  })
})

describe('isServiceUrl', () => {
  it.each(['https://discord.com.evil.example/', 'http://discord.com/', 'https://discord.com:8443/', ''])(
    'refuses %s',
    (url) => expect(isServiceUrl(service('discord'), url)).toBe(false),
  )
})
