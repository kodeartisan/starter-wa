import { Action, Page } from '@/constants'
import useLicense from '@/hooks/useLicense'
import useWa from '@/hooks/useWa'
import useWindowMessage from '@/hooks/useWindowMessage'
import { useAppStore } from '@/stores/app'
import env from '@/utils/env'
import { Icon } from '@iconify/react'
import { Box, Paper, Stack, Tabs, Tooltip } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import React, { useEffect, useState } from 'react'
import { When } from 'react-if'
import classes from './App.module.css'
import Modal from './Modal/Modal'
import ModalActivation from './Modal/ModalActivation'
import ModalUpgrade from './Modal/ModalUpgrade'
import PageChat from './Pages/Chat/PageChat'
import PageContact from './Pages/Contact/PageContact'
import PageFaq from './Pages/Faq/PageFaq'
import PageGroup from './Pages/Group/PageGroup'
import PageProfile from './Pages/Profile/PageProfile'
import PageSetting from './Pages/Setting/PageSetting'

const App: React.FC = () => {
  const wa = useWa()
  const { setIsReady, setGroups, setProfile } = useAppStore()
  const license = useLicense()
  const [showMainModel, mainModal] = useDisclosure(env.isDevelopment())
  const [showModalUpgrade, modalUpgrade] = useDisclosure(false)
  const [showModalActivation, modalActivation] = useDisclosure(false)
  const [activeTab, setActiveTab] = useState<string | null>(Page.CONTACT)

  useWindowMessage(async (event: MessageEvent) => {
    const {
      data: { action },
    } = event
    switch (action) {
      case Action.Window.READY:
        setIsReady(true)
        break
      case Action.Window.SHOW_MODAL_MAIN:
        mainModal.toggle()
        break
      case Action.Window.SHOW_MODAL_UPGRADE:
        modalUpgrade.toggle()
        break
      case Action.Window.SHOW_MODAL_ACTIVATION:
        modalActivation.toggle()
        break
    }
  })

  useEffect(() => {
    license.init().then().catch(console.error)
  }, [])

  useEffect(() => {
    ;(async function () {
      if (!wa.isReady) return
      const profile = await wa.conn.getProfile()
      setProfile(profile)
      setTimeout(async () => {
        const groups = await wa.group.all()
        setGroups(groups)
      }, 3000)
    })()
  }, [wa.isReady])

  const handleChangeTab = (value: string) => {
    if (Page.UPGRADE === value) {
      modalUpgrade.toggle()
      return
    }
    if (Page.ACTIVATE === value) {
      modalActivation.toggle()
      return
    }
    setActiveTab(value)
  }

  const renderTabList = (
    <Tabs.List
      style={{
        gap: 10,
        height: '100%',
        flexDirection: 'row',
        background: 'var(--mantine-primary-color-filled)',
      }}
    >
      <Stack justify="space-between">
        <Box>
          <Tabs.Tab value={Page.CONTACT} className={classes.tab}>
            <Tooltip label="Contacts">
              <Icon icon="tabler:user" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
          <Tabs.Tab value={Page.CHAT} className={classes.tab}>
            <Tooltip label="Chats">
              <Icon icon="tabler:message" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
          <Tabs.Tab value={Page.GROUP} className={classes.tab}>
            <Tooltip label="Groups">
              <Icon icon="tabler:users-group" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
          <Tabs.Tab value={Page.SETTING} className={classes.tab}>
            <Tooltip label="Settings">
              <Icon icon="tabler:settings" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
        </Box>
        <Box>
          <Tabs.Tab value={Page.FAQ} className={classes.tab}>
            <Tooltip label="Faqs">
              <Icon icon="tabler:world-question" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
          <Tabs.Tab value={Page.UPGRADE} className={classes.tab}>
            <Tooltip label="Upgrade">
              <Icon icon="tabler:crown" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
          <Tabs.Tab value={Page.ACTIVATE} className={classes.tab}>
            <Tooltip label="Activate">
              <Icon icon="tabler:key" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
          <Tabs.Tab value={Page.PROFILE} className={classes.tab}>
            <Tooltip label="Profile">
              <Icon
                icon="tabler:user-square-rounded"
                color="white"
                fontSize={26}
              />
            </Tooltip>
          </Tabs.Tab>
        </Box>
      </Stack>
    </Tabs.List>
  )

  const renderTabPanel = (
    <>
      <Tabs.Panel value={Page.CONTACT}>
        <PageContact />
      </Tabs.Panel>
      <Tabs.Panel value={Page.CHAT}>
        <PageChat />
      </Tabs.Panel>
      <Tabs.Panel value={Page.GROUP}>
        <PageGroup />
      </Tabs.Panel>
      <Tabs.Panel value={Page.SETTING}>
        <PageSetting />
      </Tabs.Panel>
      <Tabs.Panel value={Page.FAQ}>
        <PageFaq />
      </Tabs.Panel>
      <Tabs.Panel value={Page.PROFILE}>
        <PageProfile />
      </Tabs.Panel>
    </>
  )

  return (
    <>
      <Modal opened={showMainModel} onClose={mainModal.close} p={0}>
        <Tabs
          orientation="vertical"
          variant="pills"
          radius={0}
          value={activeTab}
          onChange={handleChangeTab}
        >
          <Paper shadow="xl">{renderTabList}</Paper>
          {renderTabPanel}
        </Tabs>
      </Modal>
      <ModalUpgrade opened={showModalUpgrade} onClose={modalUpgrade.close} />
      <ModalActivation
        opened={showModalActivation}
        onClose={modalActivation.close}
      />
    </>
  )
}

export default App
