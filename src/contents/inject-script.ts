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
  onReady()
})

const onReady = () => {
  postMessage(Action.Window.READY)
  WPP.on('chat.active_chat', (chat) => {
    postMessage(Action.Window.ACTIVE_CHAT, {
      name: chat.name,
      fomattedTitle: chat.formattedTitle,
      number: chat.id.user,
      formattedNumber: chat.id._serialized,
      isUser: chat.id._serialized.includes('@c.us'),
      isGroup: chat.id._serialized.includes('@g.us'),
    })
  })
}
