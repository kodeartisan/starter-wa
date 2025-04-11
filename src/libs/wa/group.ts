import { Action } from '@/constants'
import { sendToBackgroundViaRelay } from '@plasmohq/messaging'

export const all = async (): Promise<[]> => {
  return await sendToBackgroundViaRelay({
    //@ts-ignore
    name: Action.Group.ALL,
  })
}
