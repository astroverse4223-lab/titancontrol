import { create } from 'zustand'
import type { AuthSession, Role, UserDTO } from '@shared/types/models'
import type { LoginInput, RegisterInput } from '@shared/types/api'

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

interface AuthState {
  status: AuthStatus
  user: UserDTO | null
  token: string | null
  bootstrap: () => Promise<void>
  login: (input: LoginInput) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => Promise<void>
  hasRole: (...roles: Role[]) => boolean
}

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'loading',
  user: null,
  token: null,

  bootstrap: async () => {
    const session = await window.titan.auth.current()
    applySession(set, session)
  },

  login: async (input) => {
    const session = await window.titan.auth.login(input)
    applySession(set, session)
  },

  register: async (input) => {
    const session = await window.titan.auth.register(input)
    applySession(set, session)
  },

  logout: async () => {
    await window.titan.auth.logout()
    set({ status: 'unauthenticated', user: null, token: null })
  },

  hasRole: (...roles) => {
    const user = get().user
    return !!user && roles.includes(user.role)
  }
}))

function applySession(
  set: (partial: Partial<AuthState>) => void,
  session: AuthSession | null
): void {
  if (session) {
    set({ status: 'authenticated', user: session.user, token: session.token })
  } else {
    set({ status: 'unauthenticated', user: null, token: null })
  }
}
