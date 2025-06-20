// src/components/Toast/ToastContainer.tsx

import { useToastStore } from '@/stores/toast'
import Toast from '@/utils/toast'
import { Box } from '@mantine/core'
import React from 'react'
import ToastComponent from './Toast'

// The ToastContainer component is responsible for rendering all active toasts.
// It is positioned fixed at the top-right corner of the screen.
const ToastContainer: React.FC = () => {
  // Get the current list of toasts from the global Zustand store.
  const { toasts, removeToast } = useToastStore()

  return (
    <Box
      style={{
        position: 'fixed',
        top: 20,
        right: 20,
        zIndex: 2000, // Ensure toasts appear on top of other content
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      {/* 
        Map through the toasts array and render a ToastComponent for each one.
      */}
      {toasts.map((toast) => (
        <ToastComponent
          key={toast.id}
          id={toast.id}
          type={toast.type}
          title={toast.title}
          message={toast.message}
          duration={toast.duration}
          onClose={() => removeToast(toast.id)}
        />
      ))}
    </Box>
  )
}

export default ToastContainer
