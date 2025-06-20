// src/stores/toast.ts

import { create } from 'zustand'

export interface Toast {
  id: number
  type: 'success' | 'error' | 'info'
  title: string
  message: string
  duration?: number
}

interface ToastState {
  toasts: Toast[]
  addToast: (toast: Omit<Toast, 'id'>) => void
  removeToast: (id: number) => void
}

export const useToastStore = create<ToastState>((set) => ({
  // The array holding all currently visible toasts.
  toasts: [],

  // Action to add a new toast to the list.
  // It generates a unique ID based on the current timestamp.
  addToast: (toast) =>
    set((state) => ({
      toasts: [...state.toasts, { ...toast, id: Date.now() }],
    })),

  // Action to remove a toast from the list by its ID.
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    })),
}))
