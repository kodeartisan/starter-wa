import { relayMessage } from '@plasmohq/messaging'
import type { PlasmoCSConfig, PlasmoGetShadowHostId } from 'plasmo'

export const config: PlasmoCSConfig = {
  matches: ['https://web.whatsapp.com/*'],
}

relayMessage({
  name: 'ai',
})
relayMessage({
  name: 'http',
})
