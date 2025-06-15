// src/components/Pages/Settings/Modal/ModalAiSettings.tsx
import Modal from '@/components/Modal/Modal'
import { Setting } from '@/constants'
import { Icon } from '@iconify/react'
import {
  Alert,
  Button,
  Center,
  Group,
  PasswordInput,
  Select,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { useStorage } from '@plasmohq/storage/hook'
import React, { useState } from 'react'

// Define props for the modal, expecting state controllers from the parent
interface Props {
  opened: boolean
  onClose: () => void
}

const ModalAiSettings: React.FC<Props> = ({ opened, onClose }) => {
  const [provider, setProvider] = useStorage(Setting.AI_PROVIDER, 'gemini')
  const [key, setKey] = useStorage(Setting.AI_KEY, '')
  const [model, setModel] = useStorage(Setting.AI_MODEL, 'gemini-pro')
  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)

  // Handler for saving the settings
  const handleSave = async () => {
    setIsSaving(true)
    await Promise.all([setProvider(provider), setKey(key), setModel(model)])
    setTimeout(() => {
      setIsSaving(false)
      setSaveSuccess(true)
      setTimeout(() => {
        setSaveSuccess(false)
        onClose() // Close modal after successful save
      }, 1500)
    }, 500)
  }

  return (
    // Use the generic Modal component
    <Modal opened={opened} onClose={onClose} w={700} withCloseButton>
      <Stack p="sm">
        {/* AI Provider Selection */}
        <Select
          label="AI Provider"
          description="Choose the AI service you want to use."
          data={[{ value: 'gemini', label: 'Google (Gemini Models)' }]}
          value={provider}
          onChange={(value) => setProvider(value || 'gemini')}
        />

        {provider === 'gemini' && (
          <>
            <PasswordInput
              label="Google Gemini API Key"
              placeholder="AIzaSy..."
              description="Generate your key from the Google AI Studio."
              value={key}
              onChange={(event) => setKey(event.currentTarget.value)}
            />
            <Select
              label="Model"
              description="Select the Gemini model to use."
              data={[
                {
                  value: 'gemini-1.5-flash-002',
                  label: 'Gemini 1.5 Flash 002',
                },

                {
                  value: 'gemini-1.5-pro-002',
                  label: 'Gemini 1.5 Pro 002',
                },
                {
                  value: 'gemini-2.0-flash-001',
                  label: 'Gemini 2.0 Flash 001',
                },
                {
                  value: 'gemini-2.0-flash-lite-preview-02-05',
                  label: 'Gemini 2.0 Flash Lite Preview',
                },
                {
                  value: 'gemini-2.5-pro-preview-05-06',
                  label: 'Gemini 2.5 Pro Preview',
                },
              ]}
              value={model}
              onChange={(value) => setModel(value)}
            />
          </>
        )}

        {/* Action Buttons */}
        <Group justify="flex-end" mt="md">
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            loading={isSaving}
            color={saveSuccess ? 'teal' : 'blue'}
            leftSection={
              <Icon
                icon={saveSuccess ? 'tabler:check' : 'tabler:device-floppy'}
              />
            }
          >
            {saveSuccess ? 'Settings Saved!' : 'Save Settings'}
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalAiSettings
