import wa from '@/libs/wa'
import { useAppStore } from '@/stores/app'

const useWa = () => {
  const { isReady } = useAppStore()

  return {
    isReady,
    ...wa,
  }
}

export default useWa
