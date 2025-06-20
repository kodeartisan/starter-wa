// src/contents/main.tsx

import App from '@/components/App'
import ToastContainer from '@/components/Toast/ToastContainer'
import theme from '@/libs/theme'
import { useAppStore } from '@/stores/app'
import style from '@/utils/style'
import { MantineProvider } from '@mantine/core'
import { relayMessage } from '@plasmohq/messaging'
import type { PlasmoCSConfig, PlasmoGetShadowHostId } from 'plasmo'

export const getShadowHostId: PlasmoGetShadowHostId = () => `crm-main`

export const config: PlasmoCSConfig = {
  matches: ['https://web.whatsapp.com/*'],
}

relayMessage({ name: 'ai' })

export const getStyle = () => {
  const $style = document.createElement('style')
  $style.textContent = style.generate()
  return $style
}

const Main = () => {
  // ++ ADDED: Get the current color scheme from the global store.
  const colorScheme = useAppStore((state) => state.colorScheme)

  return (
    <>
      {/* ++ MODIFIED: The MantineProvider is now passed the `forceColorScheme` prop.
          This ensures the theme (light/dark) is correctly applied within the shadow DOM,
          overriding any host page styles. */}
      <MantineProvider
        theme={theme}
        //@ts-ignore
        forceColorScheme={colorScheme}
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
