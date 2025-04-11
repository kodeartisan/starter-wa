import theme from '@/libs/theme'
import style from '@/utils/style'
import { showModalMain } from '@/utils/util'
import { ActionIcon, MantineProvider } from '@mantine/core'
import icon from 'data-base64:../../assets/icon.png'
import $ from 'jquery'
import type { PlasmoCSConfig, PlasmoGetInlineAnchor } from 'plasmo'

export const config: PlasmoCSConfig = {
  matches: ['https://web.whatsapp.com/*'],
}

export const getInlineAnchor: PlasmoGetInlineAnchor = async () => ({
  element: $('div[data-js-navbar="true"]')
    .children()
    .children()
    .children()
    .children()
    .eq(0)
    .children()
    .eq(4)[0],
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
        cssVariablesSelector="div.plasmo-csui-container"
        getRootElement={() =>
          document
            .querySelector('plasmo-csui')
            .shadowRoot.querySelector('div.plasmo-csui-container')
        }
      >
        <ActionIcon
          ml={5}
          mt={20}
          variant="subtle"
          onClick={() => {
            showModalMain()
          }}
        >
          <img width={30} height={30} src={icon} />
        </ActionIcon>
      </MantineProvider>
    </>
  )
}

export default Main
