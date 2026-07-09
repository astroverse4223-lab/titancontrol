import { create } from 'zustand'

export type ToastLevel = 'info' | 'success' | 'warning' | 'error'

export interface Toast {
  id: string
  title: string
  message?: string
  level: ToastLevel
}

interface ToastState {
  toasts: Toast[]
  push: (toast: Omit<Toast, 'id'>) => string
  dismiss: (id: string) => void
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (toast) => {
    const id = Math.random().toString(36).slice(2)
    set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }))
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
    }, 4500)
    return id
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
}))

/** Convenience helpers for firing toasts from anywhere. */
export const toast = {
  success: (title: string, message?: string) =>
    useToastStore.getState().push({ title, message, level: 'success' }),
  error: (title: string, message?: string) =>
    useToastStore.getState().push({ title, message, level: 'error' }),
  info: (title: string, message?: string) =>
    useToastStore.getState().push({ title, message, level: 'info' }),
  warning: (title: string, message?: string) =>
    useToastStore.getState().push({ title, message, level: 'warning' })
}
