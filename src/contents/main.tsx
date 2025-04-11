import App from '@/components/App'
import theme from '@/libs/theme'
import style from '@/utils/style'
import { MantineProvider } from '@mantine/core'
import type { PlasmoCSConfig } from 'plasmo'

export const config: PlasmoCSConfig = {
  matches: ['https://web.whatsapp.com/*'],
}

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
        cssVariablesSelector="div.plasmo-csui-container"
        getRootElement={() =>
          document
            .querySelector('plasmo-csui')
            .shadowRoot.querySelector('div.plasmo-csui-container')
        }
      >
        <App />
      </MantineProvider>
    </>
  )
}

export default Main
