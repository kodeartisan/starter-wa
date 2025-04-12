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
import classes from './App.module.css'
import BroadcastListener from './Listeners/BroadcastListener'
import Modal from './Modal/Modal'
import ModalActivation from './Modal/ModalActivation'
import ModalUpgrade from './Modal/ModalUpgrade'
import PageBroadcast from './Pages/Broadcast/PageBroadcast'
import PageExport from './Pages/Export/PageExport'
import PageFaq from './Pages/Faq/PageFaq'
import PageHome from './Pages/Home/PageHome'
import PageProfile from './Pages/Profile/PageProfile'

const App: React.FC = () => {
  const wa = useWa()
  const { setIsReady, setGroups, setProfile } = useAppStore()
  const license = useLicense()
  const [showMainModel, mainModal] = useDisclosure(env.isDevelopment())
  const [showModalUpgrade, modalUpgrade] = useDisclosure(false)
  const [showModalActivation, modalActivation] = useDisclosure(false)
  const [activeTab, setActiveTab] = useState<string | null>(Page.BROADCAST)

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
      case Action.Window.GO_TO_HISTORY_PAGE:
        setActiveTab(Page.HISTORY)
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
          <Tabs.Tab value={Page.BROADCAST} className={classes.tab}>
            <Tooltip label="Broadcast">
              <Icon icon="tabler:broadcast" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>

          <Tabs.Tab value={Page.EXPORT} className={classes.tab}>
            <Tooltip label="History">
              <Icon icon="tabler:database-export" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
          <Tabs.Tab value={Page.FAQ} className={classes.tab}>
            <Tooltip label="Faqs">
              <Icon icon="tabler:world-question" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
        </Box>
        <Box>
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
      <Tabs.Panel value={Page.BROADCAST}>
        <PageBroadcast />
      </Tabs.Panel>
      <Tabs.Panel value={Page.FAQ}>
        <PageFaq />
      </Tabs.Panel>
      <Tabs.Panel value={Page.EXPORT}>
        <PageExport />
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
      <BroadcastListener />
    </>
  )
}

export default App
