import App from '@/components/App'
import theme from '@/libs/theme'
import { useAppStore } from '@/stores/app'
import style from '@/utils/style'
import { MantineProvider } from '@mantine/core'
import type { PlasmoCSConfig, PlasmoGetShadowHostId } from 'plasmo'
import { useEffect } from 'react'

export const getShadowHostId: PlasmoGetShadowHostId = () => `crm-main`

export const config: PlasmoCSConfig = {
  matches: ['https://web.whatsapp.com/*'],
}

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

    // Function to check and update theme
    const checkAndUpdateTheme = () => {
      const isDark = targetNode.classList.contains('dark')
      const currentScheme = isDark ? 'dark' : 'light'
      // Only update store if the scheme actually changed
      setColorScheme(currentScheme)
      // console.log('WhatsApp Theme Detected:', currentScheme); // For debugging
    }

    // Initial check
    checkAndUpdateTheme()

    // Options for the observer (watch for class attribute changes)
    const config = { attributes: true, attributeFilter: ['class'] }

    // Callback function to execute when mutations are observed
    const callback: MutationCallback = (mutationsList) => {
      for (const mutation of mutationsList) {
        if (
          mutation.type === 'attributes' &&
          mutation.attributeName === 'class'
        ) {
          checkAndUpdateTheme()
          break // No need to check other mutations if class changed
        }
      }
    }

    // Create an observer instance linked to the callback function
    const observer = new MutationObserver(callback)

    // Start observing the target node for configured mutations
    observer.observe(targetNode, config)

    // Cleanup function to disconnect the observer when the component unmounts
    return () => {
      // console.log('Disconnecting WhatsApp theme observer'); // For debugging
      observer.disconnect()
    }
  }, [setColorScheme]) // Dependency ensures effect runs if store setter changes (though unlikely)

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
