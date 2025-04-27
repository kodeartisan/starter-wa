// src/stores/app.ts
import type { License } from '@/types'
// --- ADDED ---
import type { MantineColorScheme } from '@mantine/core'
import { create } from 'zustand'

// --- END ADDED ---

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
  // --- ADDED ---
  colorScheme: MantineColorScheme
  setColorScheme: (scheme: MantineColorScheme) => void
  // --- END ADDED ---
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
  // --- ADDED ---
  colorScheme: 'light', // Default to light initially
  setColorScheme: (scheme: MantineColorScheme) => set({ colorScheme: scheme }),
  // --- END ADDED ---
}))
