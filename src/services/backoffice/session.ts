import { ApiError } from '@/services/client'
import { createSignalsClient } from '@/services/client/api-client'
import type { AppConfig } from '@/types/config'

async function checkSSO({
  authEndpoint,
  clientId,
  realm,
}: NonNullable<AppConfig['oidc']>) {
  const { default: Keycloak } = await import('keycloak-js')
  const client = new Keycloak({ url: authEndpoint, clientId, realm })
  const authenticated = await client.init({
    onLoad: 'check-sso',
    checkLoginIframe: false,
    pkceMethod: 'S256',
  })
  if (!authenticated) {
    localStorage.removeItem('oauthDomain')
    return null
  }

  return {
    getToken: async () => {
      await client.updateToken(30)
      if (!client.token) throw new Error('Session expired')
      return client.token
    },
    logout: () => {
      localStorage.removeItem('oauthDomain')
      return client.logout()
    },
  }
}

// A Keycloak callback can only be processed once, including in React Strict Mode.
let sso: ReturnType<typeof checkSSO> | undefined

function getCredentials(oidc: AppConfig['oidc']) {
  if (localStorage.getItem('oauthDomain') === 'keycloak') {
    if (!oidc) return null
    return (sso ??= checkSSO(oidc))
  }

  const token = localStorage.getItem('accessToken')
  if (!token) return null
  return {
    getToken: async () => {
      if (localStorage.getItem('accessToken') !== token)
        throw new Error('Session changed')
      return token
    },
    logout: () => {
      localStorage.removeItem('accessToken')
      window.location.replace('/')
    },
  }
}

export async function getStaffSession({ baseUrlApi, oidc }: AppConfig) {
  const credentials = await getCredentials(oidc)
  if (!credentials) return null

  const api = createSignalsClient(baseUrlApi, credentials.getToken).v1
  try {
    const user = await api.v1PrivateMeRetrieve()
    const can = (code: string) =>
      user.is_superuser || user.permissions?.some((p) => p.codename === code)
    return {
      logout: credentials.logout,
      api,
      userId: user.id,
      canEditTexts: can('sia_statusmessagetemplate_write'),
      canAccessSettings: [
        'view_group',
        'add_group',
        'change_group',
        'add_user',
        'change_user',
        'view_department',
        'add_department',
        'change_department',
        'view_category',
        'change_category',
        'sia_signal_report',
      ].some(can),
    }
  } catch (error) {
    if (error instanceof ApiError && [401, 403].includes(error.status))
      return null
    throw error
  }
}

export type StaffSession = NonNullable<
  Awaited<ReturnType<typeof getStaffSession>>
>
