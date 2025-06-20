// src/utils/toast.ts

import { useToastStore } from '@/stores/toast'

// Utility function to display a success toast.
// It calls the `addToast` action from our Zustand store.
const showSuccess = (message: string, title: string = 'Success') => {
  useToastStore.getState().addToast({
    type: 'success',
    title,
    message,
  })
}

// Utility function to display an error toast.
// It calls the `addToast` action from our Zustand store.
const showError = (message: string, title: string = 'Error') => {
  useToastStore.getState().addToast({
    type: 'error',
    title,
    message,
  })
}

// Utility function to display an info toast.
// It calls the `addToast` action from our Zustand store.
const showInfo = (message: string, title: string = 'Information') => {
  useToastStore.getState().addToast({
    type: 'info',
    title,
    message,
  })
}

// Export the functions in a single object for convenient access.
export default {
  success: showSuccess,
  error: showError,
  info: showInfo,
}
