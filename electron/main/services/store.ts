import Store from 'electron-store'

/**
 * Encrypted-at-rest key/value store for session state, window bounds, and
 * provider API keys. electron-store keeps this outside the SQLite database so
 * auth state survives database resets and never touches the renderer directly.
 */
interface PersistedSession {
  token: string
  userId: string
  remember: boolean
  expiresAt: number
}

interface StoreSchema {
  session: PersistedSession | null
  windowBounds: { width: number; height: number; x?: number; y?: number } | null
  apiKeys: { anthropic?: string; openai?: string }
  prefs: Record<string, string>
}

export const store = new Store<StoreSchema>({
  name: 'titan-control-center',
  // Obfuscation key — deters casual inspection of the on-disk file. Real
  // password security is enforced via bcrypt hashes in the database.
  encryptionKey: 'titan-cc-local-store-v1',
  defaults: {
    session: null,
    windowBounds: null,
    apiKeys: {},
    prefs: {}
  }
})

export type { PersistedSession }
