import { Action } from '@/constants'
import filterBy from '@/utils/filterBy'
import serialize from '@/utils/serialize'
import { delay } from '@/utils/util'
import { relay } from '@plasmohq/messaging/relay'
import _ from 'lodash'

const list = () => {
  relay(
    {
      name: Action.Group.ALL,
    },
    async (req) => {
      try {
        await delay(4000)
        const me = WPP.conn.getMyUserId()
        const groups = (await WPP.chat.list({ onlyGroups: true })).map(
          (group) => {
            const participants = group.groupMetadata.participants
              .getModelsArray()
              .map(serialize.participant)
              .filter((participant) => participant.number !== me.user)
            return {
              id: `${group.id.user}@${group.id.server}`,
              name: group.name || group.formattedTitle,
              participants,
            }
          },
        )

        return _.sortBy(groups, 'name')
      } catch (error) {
        return []
      }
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
