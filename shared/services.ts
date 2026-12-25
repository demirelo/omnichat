export type ServiceId = 'slack' | 'discord' | 'telegram' | 'gmail'

export interface Service {
  id: ServiceId
  label: string
  url: string
  /** Hosts that belong to the service. Permission requests are accepted only from these. */
  hosts: string[]
  /** Pages that are the messaging app itself, as `host/path-prefix`. */
  appPages: string[]
  /** Sign-in and sign-out pages that must stay inside the app, as `host/path-prefix`. */
  authPages: string[]
}

// A host that starts with "*." matches the domain and all of its subdomains.
export const SERVICES: readonly Service[] = [
  {
    id: 'slack',
    label: 'Slack',
    url: 'https://app.slack.com/client',
    hosts: ['*.slack.com'],
    appPages: ['app.slack.com/client'],
    authPages: [
      '*.slack.com/signin',
      '*.slack.com/signout',
      '*.slack.com/sign_in_with_password',
      '*.slack.com/workspace-signin',
      '*.slack.com/checkcookie',
      '*.slack.com/sso',
      '*.slack.com/ssb',
      '*.slack.com/get-started',
    ],
  },
  {
    id: 'discord',
    label: 'Discord',
    url: 'https://discord.com/app',
    hosts: ['*.discord.com'],
    appPages: ['discord.com/app', 'discord.com/channels'],
    authPages: ['discord.com/login', 'discord.com/logout', 'discord.com/register'],
  },
  {
    id: 'telegram',
    label: 'Telegram',
    url: 'https://web.telegram.org/k/',
    hosts: ['web.telegram.org'],
    appPages: ['web.telegram.org/k', 'web.telegram.org/a'],
    authPages: [],
  },
  {
    id: 'gmail',
    label: 'Gmail',
    url: 'https://mail.google.com/mail/u/0/',
    hosts: ['mail.google.com'],
    appPages: ['mail.google.com/mail'],
    authPages: ['accounts.google.com/'],
  },
]

export const partitionFor = (id: ServiceId) => `persist:${id}`

export const isServiceId = (value: unknown): value is ServiceId =>
  SERVICES.some((service) => service.id === value)
