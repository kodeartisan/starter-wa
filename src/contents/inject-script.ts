import { Action, Setting } from '@/constants'
import db from '@/libs/db'
import { storage } from '@/libs/storage'
import wa from '@/libs/wa'
import { initInjectScriptRelays } from '@/relays'
import chatbot from '@/utils/chatbot'
///import chatbot from '@/utils/chatbot'
import { postMessage } from '@/utils/util'
import type { MsgModel } from '@wppconnect/wa-js/dist/whatsapp'
import $ from 'jquery'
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
      name:
        chat.contact?.__x_pushname ||
        chat.contact?.__x_verifiedName ||
        chat.name ||
        chat.formattedTitle,
      number: chat.id.user,
      formattedNumber: chat.id._serialized,
      isUser: chat.id._serialized.includes('@c.us'),
      isGroup: chat.id._serialized.includes('@g.us'),
      isBusiness: chat.contact?.__x_isBusiness,
    })
  })

  WPP.on('chat.new_message', async (message: MsgModel) => {
    chatbot.init(message)
  })
}
