// src/contents/chat.tsx
// ++ MODIFIED: Import `Setting` to get the storage key.
import { Action, Setting } from '@/constants'
import useLicense from '@/hooks/useLicense'
import useWa from '@/hooks/useWa'
import db, { type Label } from '@/libs/db'
import theme from '@/libs/theme'
import { useAppStore } from '@/stores/app'
import style from '@/utils/style'
import toast from '@/utils/toast'
import { postMessage, showModalUpgrade } from '@/utils/util'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Checkbox,
  Group,
  MantineProvider,
  Popover,
  ScrollArea,
  Stack,
  Text,
  Tooltip,
} from '@mantine/core'
import { useClipboard } from '@mantine/hooks'
// ++ ADDED: Import the `useStorage` hook to get the current theme.
import { useStorage } from '@plasmohq/storage/hook'
import { useLiveQuery } from 'dexie-react-hooks'
import $ from 'jquery'
import _ from 'lodash'
import type {
  PlasmoCSConfig,
  PlasmoGetInlineAnchor,
  PlasmoGetShadowHostId,
} from 'plasmo'
import { When } from 'react-if'

export const getShadowHostId: PlasmoGetShadowHostId = () => `crm-chat`

export const config: PlasmoCSConfig = {
  matches: ['https://web.whatsapp.com/*'],
}

export const getStyle = () => {
  const $style = document.createElement('style')
  $style.textContent = style.generate()
  return $style
}

export const getInlineAnchor: PlasmoGetInlineAnchor = async () => ({
  element: $(
    'div[class="x78zum5 xdt5ytf x1iyjqo2 xl56j7k xeuugli xtnn1bt x9v5kkp xmw7ebm xrdum7p"]',
  )[0],
})

const Chat = () => {
  const wa = useWa()
  const license = useLicense()
  const { activeChat } = useAppStore()
  const labels = useLiveQuery(
    () => db.labels.where({ show: 1, custom: 1 }).toArray(),
    [],
  )
  // ++ ADDED: Get the current color scheme from storage.
  const [colorScheme] = useStorage(Setting.COLOR_SCHEME, 'light')

  // MODIFIED: Destructure the 'copied' state and 'copy' function from useClipboard.
  // The 'copied' state will be true for a short duration after copying.
  const { copy, copied } = useClipboard()

  // MODIFIED: The handleCopy function now uses the 'copy' method from the hook.
  const handleCopy = () => {
    copy(activeChat.number)
  }

  const handleContactInfo = async () => {
    // At this point, the contact does not exist in the DB. We need to check if we can create it.
    if (license.isFree()) {
      const count = await db.contacts.count()
      if (count >= 5) {
        // If the free limit is reached, show an error and do not create the contact.
        toast.error(
          'Contact limit of 5 reached. Upgrade to Pro to save more contacts.',
        )
        showModalUpgrade()
        return
      }
    }
    const isExist = await db.contacts
      .where({ number: activeChat.number })
      .first()
    if (!isExist) {
      await db.contacts.add({
        name: activeChat.name,
        number: activeChat.number,
      })
    }
    postMessage(Action.Window.SHOW_CONTACT_INFO)
  }

  const handleIncludeExclude = async (label: Label) => {
    const number = activeChat.number
    const numbers = label.numbers
    const updatedNumbers = _.xor(numbers, [number])
    await db.labels.update(label.id, { numbers: updatedNumbers })
  }

  const renderLabel = (label: Label) => {
    return (
      <Group key={`popup-chat-${label.id}`}>
        <Checkbox
          size="sm"
          defaultChecked={label.numbers.includes(activeChat.number)}
          onChange={async (event) => {
            await handleIncludeExclude(label)
          }}
        />
        <Text fw={500}>{label.label}</Text>
      </Group>
    )
  }

  return (
    <>
      {/* ++ MODIFIED: Pass `forceColorScheme` to this provider. */}
      <MantineProvider
        theme={theme}
        //@ts-ignore
        forceColorScheme={colorScheme}
        cssVariablesSelector="div.plasmo-csui-container"
        getRootElement={() =>
          document
            .getElementById('crm-chat')
            ?.shadowRoot?.querySelector('div.plasmo-csui-container') ||
          undefined
        }
      >
        <When condition={activeChat?.isUser}>
          <Group
            style={{ borderRight: '2px solid var(--mantine-color-gray-3)' }}
            pr={'lg'}
          >
            {/* MODIFIED: The Tooltip label and ActionIcon color/icon now change based on the 'copied' state. */}
            <Tooltip
              label={copied ? 'Copied!' : 'Copy number'}
              position="top"
              withArrow
            >
              <ActionIcon variant="subtle" onClick={handleCopy}>
                <Icon
                  fontSize={24}
                  icon={copied ? 'tabler:check' : 'tabler:copy'}
                />
              </ActionIcon>
            </Tooltip>
            <Tooltip
              label="Add to contact"
              position="top"
              onClick={handleContactInfo}
            >
              <ActionIcon variant="subtle">
                <Icon fontSize={28} icon={'tabler:address-book'} />
              </ActionIcon>
            </Tooltip>
            <Popover width={300}>
              <Popover.Target>
                <Tooltip label="Add to label" position="top">
                  <ActionIcon variant="subtle">
                    <Icon fontSize={24} icon={'tabler:folder-symlink'} />
                  </ActionIcon>
                </Tooltip>
              </Popover.Target>
              <Popover.Dropdown>
                <ScrollArea h={300}>
                  <Stack>{labels?.map(renderLabel)}</Stack>
                </ScrollArea>
              </Popover.Dropdown>
            </Popover>
          </Group>
        </When>
      </MantineProvider>
    </>
  )
}

export default Chat
