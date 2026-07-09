import { create } from 'zustand'

interface UiState {
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  setSidebar: (collapsed: boolean) => void
  commandOpen: boolean
  setCommandOpen: (open: boolean) => void
}

const STORAGE_KEY = 'titan.sidebar'

export const useUiStore = create<UiState>((set, get) => ({
  sidebarCollapsed: localStorage.getItem(STORAGE_KEY) === '1',
  toggleSidebar: () => get().setSidebar(!get().sidebarCollapsed),
  setSidebar: (collapsed) => {
    localStorage.setItem(STORAGE_KEY, collapsed ? '1' : '0')
    set({ sidebarCollapsed: collapsed })
  },
  commandOpen: false,
  setCommandOpen: (open) => set({ commandOpen: open })
}))
