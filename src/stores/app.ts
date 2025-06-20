// src/stores/app.ts

import type { License } from '@/types'
import type { MantineColorScheme } from '@mantine/core'
import { create } from 'zustand'

interface AppState {
  isReady: boolean
  setIsReady: (isReady: boolean) => void
  profile: any
  setProfile: (profile: any) => void
  license?: License | null
  setLicense: (license: any) => void
  groups: any[]
  setGroups: (groups: []) => void
  isLoading: boolean
  setIsLoading: (state: boolean) => void
  activeChat: any
  setActiveChat: (chat: any) => void
  // ++ ADDED: State for managing the current color scheme (light/dark).
  colorScheme: MantineColorScheme
  // ++ ADDED: Action to update the color scheme.
  setColorScheme: (scheme: MantineColorScheme) => void
}

export const useAppStore = create<AppState>((set) => ({
  isReady: false,
  setIsReady: (isReady: boolean) => set({ isReady }),
  license: null,
  setLicense: (license: any) => set({ license: license }),
  groups: [],
  setGroups: (groups: []) => set({ groups }),
  profile: {},
  setProfile: (profile: any) => set({ profile }),
  isLoading: true,
  setIsLoading: (state: any) => set({ isLoading: state }),
  activeChat: {},
  setActiveChat: (chat: any) => set({ activeChat: chat }),
  colorScheme: 'light',
  setColorScheme: (scheme: MantineColorScheme) => set({ colorScheme: scheme }),
}))
