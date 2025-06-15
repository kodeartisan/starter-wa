import initAiRelay from './ai.relay'
import initChatRelay from './chat.relay'
import initConnRelays from './conn.relay'
import initContactRelay from './contact.relay'
import initGroupRelay from './group.relay'
import initSendRelay from './send.relay'
import initStatusRelay from './status.relay'

export const initInjectScriptRelays = () => {
  initConnRelays()
  initSendRelay()
  initContactRelay()
  initGroupRelay()
  initChatRelay()
  initStatusRelay()
  initAiRelay()
}

export const initContentScriptRelays = () => {}
