import App from '@/components/App'
import ToastContainer from '@/components/Toast/ToastContainer'
import theme from '@/libs/theme'
import { useAppStore } from '@/stores/app'
import style from '@/utils/style'
import { MantineProvider } from '@mantine/core'
import { Notifications } from '@mantine/notifications'
import { relayMessage } from '@plasmohq/messaging'
import type { PlasmoCSConfig, PlasmoGetShadowHostId } from 'plasmo'
import { useEffect } from 'react'

export const getShadowHostId: PlasmoGetShadowHostId = () => `crm-main`

export const config: PlasmoCSConfig = {
  matches: ['https://web.whatsapp.com/*'],
}

relayMessage({
  name: 'ai',
})

export const getStyle = () => {
  const $style = document.createElement('style')
  $style.textContent = style.generate()
  return $style
}

const Main = () => {
  return (
    <>
      <MantineProvider
        theme={theme}
        //@ts-ignore
        cssVariablesSelector="div.plasmo-csui-container"
        getRootElement={() =>
          document
            .getElementById('crm-main')
            ?.shadowRoot?.querySelector('div.plasmo-csui-container') ||
          undefined
        }
      >
        <App />
        <ToastContainer />
      </MantineProvider>
    </>
  )
}

export default Main
