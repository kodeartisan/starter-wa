import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Button,
  Group,
  Popover,
  Stack,
  Text,
  Textarea,
  Tooltip,
} from '@mantine/core'
import EmojiPicker from 'emoji-picker-react'
import React, { useRef, useState } from 'react'

interface Props {
  value: string
  onChange: (value: string) => void
  error?: any
  placeholder?: string | null
  variables?: { label: string; variable: string }[]
}

const InputTextarea: React.FC<Props> = ({
  value,
  onChange,
  error = null,
  placeholder = 'Enter your message here',
  variables = [],
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [emojiPickerOpened, setEmojiPickerOpened] = useState<boolean>(false)
  const [showPreview, setShowPreview] = useState<boolean>(false)

  const applyFormat = (startTag: string, endTag: string = '') => {
    const textarea = textareaRef.current
    if (!textarea) return

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const selectedText = value.substring(start, end)
    const newText =
      value.substring(0, start) +
      startTag +
      (selectedText || '') +
      endTag +
      value.substring(end)
    onChange(newText)

    setTimeout(() => {
      if (textarea) {
        const newPosition = start + startTag.length + (selectedText.length || 0)
        textarea.focus()
        textarea.setSelectionRange(newPosition, newPosition)
      }
    }, 0)
  }

  const handleEmojiSelect = (emojiData) => {
    applyFormat(emojiData.emoji)
    setEmojiPickerOpened(false)
  }

  const insertVariable = (variable: string) => {
    const textarea = textareaRef.current
    if (!textarea) return

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const newText = value.substring(0, start) + variable + value.substring(end)
    onChange(newText)

    setTimeout(() => {
      if (textarea) {
        const newPosition = start + variable.length
        textarea.focus()
        textarea.setSelectionRange(newPosition, newPosition)
      }
    }, 0)
  }

  const renderEmojiToolbar = () => {
    return (
      <Popover
        opened={emojiPickerOpened}
        onChange={setEmojiPickerOpened}
        position="right-end"
      >
        <Popover.Target>
          <Tooltip label="Emoji" position="top">
            <ActionIcon
              onClick={() => setEmojiPickerOpened((o) => !o)}
              variant="subtle"
            >
              <Icon icon="tabler:mood-smile" width={16} />
            </ActionIcon>
          </Tooltip>
        </Popover.Target>
        <Popover.Dropdown p={0}>
          <EmojiPicker
            width={350}
            height={370}
            onEmojiClick={handleEmojiSelect}
            searchDisabled
            skinTonesDisabled
            previewConfig={{ showPreview: false }}
          />
        </Popover.Dropdown>
      </Popover>
    )
  }

  const renderPreviewToolbar = () => {
    return (
      <Popover
        opened={showPreview}
        onChange={setShowPreview}
        position="right-end"
      >
        <Popover.Target>
          <Tooltip label="Preview" position="top">
            <ActionIcon
              onClick={() => setShowPreview((o) => !o)}
              variant="subtle"
            >
              <Icon icon="tabler:eye" width={16} />
            </ActionIcon>
          </Tooltip>
        </Popover.Target>
        <Popover.Dropdown p={0}>Preview</Popover.Dropdown>
      </Popover>
    )
  }

  return (
    <Stack gap={3}>
      <Group justify="space-between">
        <Group gap={6}>
          <Tooltip label="Italic" position="top">
            <ActionIcon onClick={() => applyFormat('_', '_')} variant="subtle">
              <Icon icon="tabler:italic" fontSize={18} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Bold" position="top">
            <ActionIcon onClick={() => applyFormat('*', '*')} variant="subtle">
              <Icon icon="tabler:bold" width={18} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Strikethrough" position="top">
            <ActionIcon onClick={() => applyFormat('~', '~')} variant="subtle">
              <Icon icon="tabler:strikethrough" width={18} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Monospace" position="top">
            <ActionIcon
              onClick={() => applyFormat('```', '```')}
              variant="subtle"
            >
              <Icon icon="tabler:code" width={18} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Bulleted List" position="top">
            <ActionIcon onClick={() => applyFormat('\n- ')} variant="subtle">
              <Icon icon="tabler:list" width={18} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Numbered List" position="top">
            <ActionIcon onClick={() => applyFormat('\n1. ')} variant="subtle">
              <Icon icon="tabler:list-numbers" width={18} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Quote" position="top">
            <ActionIcon onClick={() => applyFormat('\n> ')} variant="subtle">
              <Icon icon="tabler:blockquote" width={18} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Inline Code" position="top">
            <ActionIcon onClick={() => applyFormat('`', '`')} variant="subtle">
              <Icon icon="tabler:code-minus" width={18} />
            </ActionIcon>
          </Tooltip>
          {renderEmojiToolbar()}
        </Group>
      </Group>
      <Stack gap={8}>
        <Textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
          placeholder={placeholder}
          minRows={6}
          autosize
          styles={{
            input: {
              ...(error ? { borderColor: 'red', borderWidth: '1px' } : {}),
              transition: 'border-color 0.3s ease',
            },
          }}
        />
        {variables.length > 0 && (
          <Group mb={4}>
            {variables.map((variable, index) => (
              <Button
                key={index}
                variant="outline"
                size="compact-xs"
                onClick={() => insertVariable(variable.variable)}
              >
                {variable.label}
              </Button>
            ))}
          </Group>
        )}
      </Stack>

      {error && (
        <Text c="red" size="sm">
          {error}
        </Text>
      )}
    </Stack>
  )
}

export default InputTextarea
