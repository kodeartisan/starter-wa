import { Action } from '@/constants'
import useBroadcast from '@/hooks/useBroadcast'
import useWa from '@/hooks/useWa'
import useWindowMessage from '@/hooks/useWindowMessage'
import _ from 'lodash'
import { useEffect } from 'react'

const BroadcastListener: React.FC = () => {
  const wa = useWa()
  const broadcast = useBroadcast()

  useWindowMessage(async (event: MessageEvent) => {
    const {
      data: { action },
    } = event
    switch (action) {
      case Action.Window.SEND_BROADCAST:
        console.log('Received SEND_BROADCAST message')
        await broadcast.init()
        break
      default:
        break
    }
  })

  useEffect(() => {
    if (!wa.isReady) return
    console.log('WhatsApp is ready, initializing broadcast')
    broadcast.init().then().catch(console.error)
    const interval = setInterval(() => {
      console.log('Running scheduled check')
      broadcast.checkScheduled()
    }, 15000)
    return () => clearInterval(interval)
  }, [wa.isReady])

  return null
}

export default BroadcastListener
