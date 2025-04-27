// src/components/Listeners/BroadcastListener.tsx
import { Action } from '@/constants'
import useBroadcast from '@/hooks/useBroadcast'
import useWa from '@/hooks/useWa'
import useWindowMessage from '@/hooks/useWindowMessage'
// --- ADDED ---
import BroadcastContactModel from '@/models/BroadcastContactModel'
import _ from 'lodash'
import { useEffect } from 'react'

// --- END ADDED ---

const BroadcastListener: React.FC = () => {
  const wa = useWa()
  const broadcast = useBroadcast() // Contains the new init (initializeBroadcaster)

  useWindowMessage(async (event: MessageEvent) => {
    const {
      data: { action },
    } = event

    switch (action) {
      case Action.Window.SEND_BROADCAST:
        // Trigger the initialization which includes reset and processing loop
        await broadcast.init() // This now points to initializeBroadcaster
        break
      default:
        break
    }
  })

  useEffect(() => {
    if (!wa.isReady) return

    console.log('WhatsApp is ready, initializing broadcast listener...')

    // --- MODIFIED ---
    // Call the main initialization function from the hook
    // This function now includes the reset logic and starts the processing loop.
    broadcast
      .init()
      .then(() => {
        console.log('Broadcast listener initialized.')
      })
      .catch(console.error)
    // --- END MODIFIED ---

    // Setup the interval for scheduled messages
    const interval = setInterval(broadcast.checkScheduled, 5000) // Check every 5 seconds

    // Cleanup function
    return () => {
      console.log('Clearing broadcast listener interval.')
      clearInterval(interval)
      // Optional: You might want to set a flag here to indicate shutdown
      // if you need finer control over stopping ongoing processes.
    }
  }, [wa.isReady]) // Rerun effect if wa.isReady changes

  return null // This component doesn't render anything
}

export default BroadcastListener
