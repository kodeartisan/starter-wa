import { Action } from '@/constants'
import filterBy from '@/utils/filterBy'
import serialize from '@/utils/serialize'
import { relay } from '@plasmohq/messaging/relay'

const list = () => {
  relay(
    {
      name: Action.Contact.LIST,
    },
    async (req) => {
      const options = req.body
      const contact = ((await WPP.contact.list(options)) ?? [])
        .filter(filterBy.dontIncludeLid)
        .map(serialize.contact)

      return contact
    },
  )
}

const isExist = () => {
  relay(
    {
      name: Action.Contact.IS_EXIST,
    },
    async (req) => {
      try {
        const contactId = req.body
        const result = await WPP.contact.queryExists(contactId)
        return !!result
      } catch (error) {
        return false
      }
    },
  )
}

const initContactRelay = () => {
  isExist()
  list()
}

export default initContactRelay
