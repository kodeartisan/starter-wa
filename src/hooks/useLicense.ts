// src/hooks/useLicense.ts
import { Setting } from '@/constants'
import lemonSqueezy from '@/libs/ls'
import { storage } from '@/libs/storage'
import { useAppStore } from '@/stores/app'
import toast from '@/utils/toast'
import { getStoreId } from '@/utils/util'
import { isPast } from 'date-fns'
import pkg from '../../package.json'

const useLicense = () => {
  const license = useAppStore((state) => state.license)
  const setLicense = useAppStore((state) => state.setLicense)
  const setIsLoading = useAppStore((state) => state.setIsLoading)

  const init = async () => {
    const licenseKey = await storage.get<string | null>(Setting.LICENSE_KEY)
    if (!licenseKey) {
      setIsLoading(false)
      return
    }

    const response = await lemonSqueezy.validateLicense(licenseKey)
    setIsLoading(false)

    if (response.error) {
      await storage.set(Setting.LICENSE_KEY, null)
      return
    }

    if (response.data.meta.store_id.toString() !== getStoreId()) {
      await storage.set(Setting.LICENSE_KEY, null)
      return
    }

    setLicense(response.data)
  }

  const isFree = (): boolean => {
    if (!license) {
      return true
    }
    return license.license_key.status === 'expired'
  }

  const isPro = () => {
    if (!license) {
      return false
    }
    return license.license_key.status === 'active'
  }

  const isExpired = () => {
    if (!license) return true
    return isPast(license.license_key.expires_at)
  }

  const getLicense = () => {
    return license
  }

  const activate = async (licenseKey: string) => {
    const response = await lemonSqueezy.activateLicense(licenseKey, pkg.name)
    if (!response.error) {
      setLicense(response.data)
      await storage.set(Setting.LICENSE_KEY, licenseKey)
      await storage.set(Setting.LICENSE_INSTANCE_ID, response.data.instance.id)
    }
    return response
  }

  const deactivate = async () => {
    const licenseKey = await storage.get(Setting.LICENSE_KEY)
    const instanceId = await storage.get(Setting.LICENSE_INSTANCE_ID)
    const response = await lemonSqueezy.deactivateLicense(
      licenseKey,
      instanceId,
    )
    if (response.data.deactivated) {
      await storage.set(Setting.LICENSE_KEY, null)
      await storage.set(Setting.LICENSE_INSTANCE_ID, null)
      setLicense(null)
    }
  }

  const goToMyOrders = async () => {
    const customerId = license.meta.customer_id
    const response = await lemonSqueezy.getCustomer(customerId)

    if (response.error) {
      // -- MODIFIED: Replaced alert with a toast notification.
      toast.error('Something went wrong')
      return
    }
    window.open(
      response.data.data.attributes.urls.customer_portal,
      '_blank',
      'noopener,noreferrer',
    )
  }

  return {
    init,
    isFree,
    isPro,
    isExpired,
    activate,
    getLicense,
    goToMyOrders,
    deactivate,
  }
}

export default useLicense
