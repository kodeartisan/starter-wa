import { BroadcastFile } from '@/constants'
import db from '@/libs/db'

const firstByBroadcastId = async (broadcastId: number) => {
  return await db.broadcastFiles
    .where({
      parentId: broadcastId,
      type: BroadcastFile.BROADCAST,
    })
    .first()
}

export default {
  firstByBroadcastId,
}
