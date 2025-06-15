import App from '@/components/App'
import theme from '@/libs/theme'
import { useAppStore } from '@/stores/app'
import style from '@/utils/style'
import { MantineProvider } from '@mantine/core'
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
  const { colorScheme, setColorScheme } = useAppStore()

  useEffect(() => {
    const targetNode = document.body
    if (!targetNode) return

    const checkAndUpdateTheme = () => {
      const isDark = targetNode.classList.contains('dark')
      const currentScheme = isDark ? 'dark' : 'light'

      setColorScheme(currentScheme)
    }

    checkAndUpdateTheme()

    const config = { attributes: true, attributeFilter: ['class'] }

    const callback: MutationCallback = (mutationsList) => {
      for (const mutation of mutationsList) {
        if (
          mutation.type === 'attributes' &&
          mutation.attributeName === 'class'
        ) {
          checkAndUpdateTheme()
          break
        }
      }
    }

    // Create an observer instance linked to the callback function
    const observer = new MutationObserver(callback)

    // Start observing the target node for configured mutations
    observer.observe(targetNode, config)

    return () => {
      observer.disconnect()
    }
  }, [setColorScheme])

  return (
    <>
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
      </MantineProvider>
    </>
  )
}

export default Main
