import ModalCreateUpdateLabel from '@/components/Label/ModalCreateUpdateLabel'
import useWa from '@/hooks/useWa'
import db, { type Label } from '@/libs/db'
import theme from '@/libs/theme'
import style from '@/utils/style'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Badge, // ++ MODIFIED: Imported Badge
  Box,
  Group,
  MantineProvider,
  Popover,
  ScrollArea,
  Stack,
  Text,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { useLiveQuery } from 'dexie-react-hooks'
import $ from 'jquery'
import type {
  PlasmoCSConfig,
  PlasmoGetInlineAnchor,
  PlasmoGetShadowHostId,
} from 'plasmo'
import { useState } from 'react'
import { When } from 'react-if'

export const getShadowHostId: PlasmoGetShadowHostId = () => `crm-header`

export const config: PlasmoCSConfig = {
  matches: ['https://web.whatsapp.com/*'],
}

export const getStyle = () => {
  const $style = document.createElement('style')
  $style.textContent = style.generate()
  return $style
}

export const getInlineAnchor: PlasmoGetInlineAnchor = async () => ({
  element: $('div[class="x78zum5 xdt5ytf x5yr21d"]')[0],
  insertPosition: 'afterbegin',
})

const Header = () => {
  const wa = useWa()
  const labels = useLiveQuery(() => db.labels.toArray())
  const [showModalLabel, modalLabel] = useDisclosure(false)
  const [dataEditLabel, setDataEditLabel] = useState(null)

  const handleFilterChat = async (label: Label) => {
    if (label.custom) {
      await wa.chat.setChatList('custom', label.numbers)
      return
    }
    await wa.chat.setChatList(label.value)
  }

  const handleLableShowHide = async (label: Label) => {
    await db.labels.update(label.id, { show: label.show ? 0 : 1 })
  }

  const handleDeleteLabel = async (label: Label) => {
    // Prevent deletion of non-custom labels
    if (!label.custom) {
      alert('Default labels cannot be deleted.')
      return
    }
    if (
      confirm(`Are you sure you want to delete the label "${label.label}"?`)
    ) {
      await db.labels.delete(label.id)
    }
  }

  // ++ MODIFIED: This function now renders labels as colored Badges for better visual distinction.
  const renderLabel = (label: Label) => {
    return (
      <When condition={label.show} key={label.id}>
        <Badge
          size="lg"
          variant="light"
          color={label.color || 'gray'} // Use label color
          radius={'sm'}
          onClick={() => handleFilterChat(label)}
          mr={'sm'}
          style={{ cursor: 'pointer' }}
        >
          {label.label}
        </Badge>
      </When>
    )
  }

  const renderLabelAdjustment = (label: Label) => {
    return (
      <Group justify="space-between" key={`adjustment-${label.id}`}>
        <Group gap="xs">
          <Box
            w={10}
            h={10}
            style={{
              borderRadius: '50%',
              backgroundColor: label.color || 'gray',
            }}
          />
          <Text>{label.label}</Text>
        </Group>
        <Group gap={1}>
          <ActionIcon
            variant="transparent"
            onClick={async () => await handleLableShowHide(label)}
          >
            <Icon
              fontSize={18}
              icon={label.show ? 'tabler:eye' : 'tabler:eye-closed'}
            />
          </ActionIcon>
          {/* Only allow deleting custom labels */}
          {label.custom ? (
            <ActionIcon
              variant="transparent"
              color="red"
              onClick={() => handleDeleteLabel(label)}
            >
              <Icon fontSize={18} icon={'tabler:trash'} />
            </ActionIcon>
          ) : (
            <ActionIcon variant="transparent" color="gray" disabled>
              <Icon fontSize={18} icon={'tabler:trash'} />
            </ActionIcon>
          )}
        </Group>
      </Group>
    )
  }

  return (
    <>
      <MantineProvider
        theme={theme}
        cssVariablesSelector="div.plasmo-csui-container"
        getRootElement={() =>
          document
            .getElementById('crm-header')
            ?.shadowRoot?.querySelector('div.plasmo-csui-container') ||
          undefined
        }
      >
        <Group
          style={{
            backgroundColor: '#ffffff',
            borderBottom: '1px solid var(--mantine-color-gray-3)',
          }}
          w={'100%'}
          px="lg"
          pt={12}
          pb={13}
          justify="space-between"
        >
          <ScrollArea w={'80%'}>
            <Box
              w={'100%'}
              style={{
                textWrap: 'nowrap',
              }}
            >
              {labels?.map(renderLabel)}
            </Box>
          </ScrollArea>
          <Group mr={60}>
            <ActionIcon variant="transparent" onClick={modalLabel.toggle}>
              <Icon fontSize={22} icon={'tabler:plus'} />
            </ActionIcon>
            <Popover width={300} position="left">
              <Popover.Target>
                <ActionIcon variant="transparent">
                  <Icon fontSize={22} icon={'tabler:adjustments-alt'} />
                </ActionIcon>
              </Popover.Target>
              <Popover.Dropdown>
                <ScrollArea h={300}>
                  <Stack gap={'xs'}>{labels?.map(renderLabelAdjustment)}</Stack>
                </ScrollArea>
              </Popover.Dropdown>
            </Popover>
          </Group>
        </Group>
        <ModalCreateUpdateLabel
          opened={showModalLabel}
          data={dataEditLabel}
          onClose={modalLabel.close}
        />
      </MantineProvider>
    </>
  )
}

export default Header
