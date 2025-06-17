// src/components/App.tsx
import { Action, Page, Setting } from '@/constants'
import useLicense from '@/hooks/useLicense'
import useWa from '@/hooks/useWa'
import useWindowMessage from '@/hooks/useWindowMessage'
import seed from '@/libs/seed'
import { useAppStore } from '@/stores/app'
import { Icon } from '@iconify/react'
import {
  Box,
  Group,
  Menu,
  Paper,
  Stack,
  Tabs,
  Text,
  Tooltip,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { useStorage } from '@plasmohq/storage/hook'
import React, { useEffect, useState } from 'react'
import { When } from 'react-if'
import classes from './App.module.css'
import BroadcastListener from './Listeners/BroadcastListener'
import ChatbotListener from './Listeners/ChatbotListener'
import PrivacyListener from './Listeners/PrivacyListener'
import StatusListener from './Listeners/StatusListener'
import ModalActivation from './Modal/ModalActivation'
import ModalUpgrade from './Modal/ModalUpgrade'
import PageBroadcast from './Pages/Broadcast/PageBroadcast'
import PageChatbot from './Pages/Chatbot/PageChatbot'
import PageDashboard from './Pages/Dashboard/PageDashboard'
import ModalDirectChat from './Pages/DirectChat/ModalDirectChat'
import PageExport from './Pages/Export/PageExport'
import PageFaq from './Pages/Faq/PageFaq'
import PageContactInfo from './Pages/MyContact/PageContactInfo'
import PageMyContact from './Pages/MyContact/PageMyContact'
import PagePrivacy from './Pages/Privacy/PagePrivacy'
import PageProfile from './Pages/Profile/PageProfile'
import PageQuickReply from './Pages/QuickReply/PageQuickReply'
import PageSettings from './Pages/Settings/PageSettings'
import PageStatus from './Pages/Status/PageStatus'
import PageTools from './Pages/Tools/PageTools'
import FirstTimeTour from './Tour/FirstTimeTour'

const App: React.FC = () => {
  const wa = useWa()
  const { setIsReady, setGroups, setProfile, setActiveChat, isReady } =
    useAppStore()
  const license = useLicense()
  const [showModalUpgrade, modalUpgrade] = useDisclosure(false)
  const [showModalActivation, modalActivation] = useDisclosure(false)
  const [showModalDirectChat, modalDirectChat] = useDisclosure(false)

  // The default active tab is now the Dashboard.
  const [activeTab, setActiveTab] = useState<string | null>(null)
  const [isFirstTime, setIsFirstTime] = useStorage(Setting.IS_FIRST_TIME)
  const [tourOpened, tourHandlers] = useDisclosure(false)

  const handleTourClose = () => {
    tourHandlers.close()
    setIsFirstTime(false).catch(console.error)
  }

  useWindowMessage(async (event: MessageEvent) => {
    const {
      data: { action, body },
    } = event
    switch (action) {
      case Action.Window.READY:
        setIsReady(true)
        break
      case Action.Window.ACTIVE_CHAT:
        setActiveChat(body)
        break
      case Action.Window.SHOW_MODAL_UPGRADE:
        modalUpgrade.toggle()
        break
      case Action.Window.SHOW_MODAL_ACTIVATION:
        modalActivation.toggle()
        break
      case Action.Window.SHOW_CONTACT_INFO:
        setActiveTab(Page.CONTACT_INFO)
        break
      case Action.Window.CLOSE_PAGE:
        setActiveTab(null)
        break
      case Action.Window.GO_TO_HISTORY_PAGE:
        setActiveTab(Page.BROADCAST_HISTORY)
        break
    }
  })

  useEffect(() => {
    license.init().then().catch(console.error)
  }, [])

  useEffect(() => {
    if (isFirstTime && isReady) {
      seed.run().then().catch(console.error)
      tourHandlers.open()
    }
  }, [isFirstTime, isReady])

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

  const handleChangeTab = (value: string | null) => {
    if (Page.UPGRADE === value) {
      modalUpgrade.toggle()
      return
    }
    if (Page.ACTIVATE === value) {
      modalActivation.toggle()
      return
    }
    if (Page.DIRECT_CHAT === value) {
      modalDirectChat.toggle()
      return
    }
    setActiveTab(value)
  }

  /**
   * ADD THIS FUNCTION
   * @description A handler function to change the active tab. This will be passed down
   * to child components like the Dashboard to allow them to trigger navigation.
   * @param {string | null} page - The key of the page to navigate to from the `Page` enum.
   */
  const handleNavigate = (page: string | null) => {
    setActiveTab(page)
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
          {/* The new tab icon for the Dashboard, placed at the top. */}
          <Tabs.Tab value={Page.DASHBOARD} className={classes.tab}>
            <Tooltip label="Dashboard">
              <Icon icon="tabler:home" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
          <Tabs.Tab value={Page.BROADCAST} className={classes.tab}>
            <Tooltip label="Broadcast">
              <Icon icon="tabler:broadcast" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
          <Tabs.Tab value={Page.STATUS} className={classes.tab}>
            <Tooltip label="Status">
              <Icon icon="tabler:history-toggle" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
          <Tabs.Tab value={Page.DIRECT_CHAT} className={classes.tab}>
            <Tooltip label="Start chatting without saving number">
              <Icon icon="tabler:message-search" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
          <Tabs.Tab value={Page.QUICK_REPLY} className={classes.tab}>
            <Tooltip label="Quick Reply">
              <Icon
                icon="tabler:message-circle-bolt"
                color="white"
                fontSize={26}
              />
            </Tooltip>
          </Tabs.Tab>
          <Tabs.Tab value={Page.CHATBOT} className={classes.tab}>
            <Tooltip label="Chatbot / Auto-reply">
              <Icon icon="tabler:robot-face" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
          <Tabs.Tab value={Page.MY_CONTACT} className={classes.tab}>
            <Tooltip label="Contacts">
              <Icon icon="tabler:address-book" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
          <Tabs.Tab value={Page.EXPORT} className={classes.tab}>
            <Tooltip label="Export">
              <Icon icon="tabler:database-export" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
          <Tabs.Tab value={Page.PRIVACY} className={classes.tab}>
            <Tooltip label="Privacy">
              <Icon icon="tabler:eye" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
          <Tabs.Tab value={Page.TOOL} className={classes.tab}>
            <Tooltip label="Tools">
              <Icon icon="tabler:tools" color="white" fontSize={26} />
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
      {/* The panel that corresponds to the Dashboard tab. */}
      <Tabs.Panel value={Page.DASHBOARD}>
        {/* MODIFY THIS LINE: Pass the `handleNavigate` function as a prop */}
        <PageDashboard onNavigate={handleNavigate} />
      </Tabs.Panel>
      <Tabs.Panel value={Page.BROADCAST}>
        <PageBroadcast />
      </Tabs.Panel>
      <Tabs.Panel value={Page.STATUS}>
        <PageStatus />
      </Tabs.Panel>
      <Tabs.Panel value={Page.MY_CONTACT}>
        <PageMyContact />
      </Tabs.Panel>
      <Tabs.Panel value={Page.CONTACT_INFO}>
        <PageContactInfo />
      </Tabs.Panel>
      <Tabs.Panel value={Page.QUICK_REPLY}>
        <PageQuickReply />
      </Tabs.Panel>
      <Tabs.Panel value={Page.CHATBOT}>
        <PageChatbot />
      </Tabs.Panel>
      <Tabs.Panel value={Page.EXPORT}>
        <PageExport />
      </Tabs.Panel>
      <Tabs.Panel value={Page.PRIVACY}>
        <PagePrivacy />
      </Tabs.Panel>
      <Tabs.Panel value={Page.FAQ}>
        <PageFaq />
      </Tabs.Panel>
      <Tabs.Panel value={Page.PROFILE}>
        <PageProfile />
      </Tabs.Panel>
      <Tabs.Panel value={Page.TOOL}>
        <PageTools />
      </Tabs.Panel>
      <Tabs.Panel value={Page.SETTING}>
        <PageSettings />
      </Tabs.Panel>
    </>
  )

  return (
    <>
      <When condition={wa.isReady}>
        <Group>
          <Tabs
            inverted
            orientation="vertical"
            variant="pills"
            radius={0}
            value={activeTab}
            onChange={handleChangeTab}
            style={{
              height: '100vh',
            }}
          >
            {renderTabPanel}
            <Paper shadow="xl">{renderTabList}</Paper>
          </Tabs>
        </Group>
      </When>
      <ModalUpgrade opened={showModalUpgrade} onClose={modalUpgrade.close} />
      <ModalActivation
        opened={showModalActivation}
        onClose={modalActivation.close}
      />
      <ModalDirectChat
        opened={showModalDirectChat}
        onClose={modalDirectChat.close}
      />
      <FirstTimeTour opened={tourOpened} onClose={handleTourClose} />
      <BroadcastListener />
      <PrivacyListener />
      <StatusListener />
      <ChatbotListener />
    </>
  )
}

export default App
