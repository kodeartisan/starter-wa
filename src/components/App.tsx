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
import PageFaq from './Pages/Faq/PageFaq'
import PageHistory from './Pages/History/PageHistory'
import PageHome from './Pages/Home/PageHome'
import PageProfile from './Pages/Profile/PageProfile'
import PageSegmentation from './Pages/Segmentation/PageSegmentation'
import PageSetting from './Pages/Setting/PageSetting'
import PageTemplate from './Pages/Template/PageTemplate'

const App: React.FC = () => {
  const wa = useWa()
  const { setIsReady, setGroups, setProfile } = useAppStore()
  const license = useLicense()
  const [showMainModel, mainModal] = useDisclosure(env.isDevelopment())
  const [showModalUpgrade, modalUpgrade] = useDisclosure(false)
  const [showModalActivation, modalActivation] = useDisclosure(false)
  const [activeTab, setActiveTab] = useState<string | null>(Page.HOME)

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
      const groups = await wa.group.all()
      setGroups(groups)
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
          <Tabs.Tab value={Page.HOME} className={classes.tab}>
            <Tooltip label="Group Sender">
              <Icon icon="tabler:send" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
          <Tabs.Tab value={Page.TEMPLATE} className={classes.tab}>
            <Tooltip label="Template">
              <Icon icon="tabler:template" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
          <Tabs.Tab value={Page.SEGMENTATION} className={classes.tab}>
            <Tooltip label="Segmentation">
              <Icon icon="tabler:filter" color="white" fontSize={26} />
            </Tooltip>
          </Tabs.Tab>
          <Tabs.Tab value={Page.HISTORY} className={classes.tab}>
            <Tooltip label="History">
              <Icon icon="tabler:chart-histogram" color="white" fontSize={26} />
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
      <Tabs.Panel value={Page.HOME}>
        <PageHome />
      </Tabs.Panel>
      <Tabs.Panel value={Page.TEMPLATE}>
        <PageTemplate />
      </Tabs.Panel>
      <Tabs.Panel value={Page.SEGMENTATION}>
        <PageSegmentation />
      </Tabs.Panel>
      <Tabs.Panel value={Page.HISTORY}>
        <PageHistory />
      </Tabs.Panel>
      <Tabs.Panel value={Page.FAQ}>
        <PageFaq />
      </Tabs.Panel>
      <Tabs.Panel value={Page.SETTING}>
        <PageSetting />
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
