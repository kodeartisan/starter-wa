import useStatusScheduler from '@/hooks/useStatusScheduler'
import useWa from '@/hooks/useWa'
import { useEffect } from 'react'

const StatusListener: React.FC = () => {
  const wa = useWa()
  const statusScheduler = useStatusScheduler()

  useEffect(() => {
    if (!wa.isReady) return

    console.log('StatusListener: WA is ready, initializing scheduler.')
    statusScheduler.initializeScheduler().catch(console.error)

    const interval = setInterval(() => {
      console.log('StatusListener: Interval check for scheduled statuses.')
      statusScheduler.checkScheduled().catch(console.error)
    }, 30000) // Cek setiap 30 detik, sesuaikan jika perlu

    return () => {
      console.log('StatusListener: Cleaning up interval.')
      clearInterval(interval)
    }
  }, [wa.isReady, statusScheduler])

  return null
}

export default StatusListener
