import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { getStaffSession } from './session'
import { createSignalsClient } from '@/services/client/api-client'
import type { AppConfig } from '@/types/config'

const keycloak = vi.hoisted(() => ({
  init: vi.fn().mockResolvedValue(true),
  updateToken: vi.fn(),
  token: 'refreshed-token',
  logout: vi.fn(),
}))

vi.mock('keycloak-js', () => ({
  default: class {
    constructor() {
      return keycloak
    }
  },
}))

vi.mock('@/services/client/api-client', () => ({
  createSignalsClient: vi.fn(() => ({
    v1: { v1PrivateMeRetrieve: async () => ({ id: 12 }) },
  })),
}))

const config = {
  baseUrlApi: 'https://api.example.org/',
  oidc: {
    clientId: 'frontend',
    realm: 'city',
    authEndpoint: 'https://sso.example.org/',
  },
} as AppConfig

beforeEach(() => {
  const values = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

test('anonymous visits do not start SSO or make private requests', async () => {
  expect(await getStaffSession(config)).toBeNull()
  expect(keycloak.init).not.toHaveBeenCalled()
  expect(createSignalsClient).not.toHaveBeenCalled()
})

test('backoffice SSO checks once, refreshes the bearer token and logs out', async () => {
  localStorage.setItem('oauthDomain', 'keycloak')
  const [session] = await Promise.all([
    getStaffSession(config),
    getStaffSession(config),
  ])
  expect(keycloak.init).toHaveBeenCalledOnce()
  expect(keycloak.init).toHaveBeenCalledWith(
    expect.objectContaining({ onLoad: 'check-sso', pkceMethod: 'S256' })
  )
  expect(session?.userId).toBe(12)
  const resolveToken = vi.mocked(createSignalsClient).mock.calls[0][1]
  if (typeof resolveToken !== 'function')
    throw new Error('Expected token resolver')
  expect(await resolveToken({ method: 'GET', url: '/' })).toBe(
    'refreshed-token'
  )
  expect(keycloak.updateToken).toHaveBeenCalled()
  expect(localStorage.getItem('accessToken')).toBeNull()
  await session?.logout()
  expect(keycloak.logout).toHaveBeenCalled()
  expect(localStorage.getItem('oauthDomain')).toBeNull()
})
