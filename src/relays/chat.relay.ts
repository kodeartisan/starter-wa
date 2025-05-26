import { Action } from '@/constants'
import { response } from '@/utils/response'
import serialize from '@/utils/serialize'
import { relay } from '@plasmohq/messaging/relay'

const list = () => {
  relay(
    {
      name: Action.Chat.LIST,
    },
    async ({ body }) => {
      const { options } = body
      return (await WPP.chat.list(options)).map(serialize.chat)
    },
  )
}

const find = () => {
  relay(
    {
      name: Action.Chat.FIND,
    },
    async (req) => {
      try {
        const chatId = req.body
        const chat = await WPP.chat.find(chatId)
        return response.success(serialize.chat(chat))
      } catch (error) {
        return response.error(error.message)
      }
    },
  )
}

const openChatBottom = () => {
  relay(
    {
      name: Action.Chat.OPEN_CHAT_BOTTOM,
    },
    async (req) => {
      try {
        const chatId = req.body
        return await WPP.chat.openChatBottom(chatId)
      } catch (error) {
        return false
      }
    },
  )
}

const setChatList = () => {
  relay(
    {
      name: Action.Chat.SET_CHAT_LIST,
    },
    async (req) => {
      try {
        const { type, ids } = req.body
        await WPP.chat.setChatList(type, ids)
      } catch (error) {
        console.error(`setChatList: ${error}`)
      }
    },
  )
}

const getActiveChat = () => {
  relay(
    {
      name: Action.Chat.GET_ACTIVE_CHAT,
    },
    async (req) => {
      try {
        const chat = WPP.chat.getActiveChat()
        if (!chat) {
          return null
        }
        return serialize.chat(chat)
      } catch (error) {
        return null
      }
    },
  )
}

const initChatRelay = () => {
  list()
  find()
  openChatBottom()
  setChatList()
  getActiveChat()
}

export default initChatRelay
