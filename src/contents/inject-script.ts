import { Action } from '@/constants'
import wa from '@/libs/wa'
import { initInjectScriptRelays } from '@/relays'
import { postMessage } from '@/utils/util'
import type { PlasmoCSConfig } from 'plasmo'

export const config: PlasmoCSConfig = {
  matches: ['https://web.whatsapp.com/*'],
  world: 'MAIN',
}

initInjectScriptRelays()

wa.on.ready(() => {
  postMessage(Action.Window.READY)
})
