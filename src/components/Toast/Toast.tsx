import { type Toast } from '@/stores/toast'
import { ActionIcon, Group, Paper, Stack, Text, ThemeIcon } from '@mantine/core'
import { AlertTriangle, Check, Info, X } from 'lucide-react' // <-- Lucide icons
import { useEffect } from 'react'
import classes from './Toast.module.css'

interface ToastProps extends Toast {
  onClose: () => void
}

const ToastComponent: React.FC<ToastProps> = ({
  id,
  type,
  title,
  message,
  duration = 2000,
  onClose,
}) => {
  // Auto-close after duration
  useEffect(() => {
    const timer = setTimeout(onClose, duration)
    return () => clearTimeout(timer)
  }, [id, duration, onClose])

  // Konfigurasi tiap tipe toast (icon + warna Mantine)
  const toastConfig = {
    success: { Icon: Check, color: 'teal' },
    error: { Icon: X, color: 'red' },
    info: { Icon: Info, color: 'blue' },
    warning: { Icon: AlertTriangle, color: 'orange' },
  } as const

  const { Icon: ToastIcon, color } = toastConfig[type]

  return (
    <Paper
      shadow="lg"
      p="sm"
      radius="md"
      withBorder
      className={classes.toast}
      style={{ minWidth: 350, maxWidth: 400 }}
    >
      <Group align="flex-start" wrap="nowrap">
        <ThemeIcon color={color} size={36} radius="xl" variant="light" mt={4}>
          <ToastIcon size={22} strokeWidth={2.5} />
        </ThemeIcon>

        <Stack gap={2} style={{ flex: 1 }}>
          <Text fw={600} size="md">
            {title}
          </Text>
          <Text size="sm" c="dimmed">
            {message}
          </Text>
        </Stack>

        <ActionIcon variant="transparent" color="gray" onClick={onClose}>
          <X size={20} />
        </ActionIcon>
      </Group>
    </Paper>
  )
}

export default ToastComponent
