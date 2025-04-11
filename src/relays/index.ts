import initChatRelay from './chat.relay'
import initConnRelays from './conn.relay'
import initContactRelay from './contact.relay'
import initGroupRelay from './group.relay'
import initSendRelay from './send.relay'

export const initInjectScriptRelays = () => {
  initConnRelays()
  initSendRelay()
  initContactRelay()
  initGroupRelay()
  initChatRelay()
}

export const initContentScriptRelays = () => {}
