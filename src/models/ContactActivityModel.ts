import db, { type ContactActivity } from '@/libs/db'

const ICONS = {
  Broadcast: 'tabler:broadcast',
  'Quick Reply': 'tabler:message-circle-bolt',
  Label: 'tabler:tag',
  Note: 'tabler:note',
  Task: 'tabler:checkbox',
}

const add = async (
  contactId: number,
  type: ContactActivity['type'],
  description: string,
): Promise<void> => {
  if (!contactId) return

  try {
    await db.contactActivities.add({
      contactId,
      type,
      description,
      icon: ICONS[type] || 'tabler:activity',
      createdAt: new Date(),
    })
  } catch (error) {
    console.error('Failed to add activity:', error)
  }
}

const getByContactId = async (contactId: number) => {
  return await db.contactActivities.where({ contactId }).reverse().toArray()
}

export default { add, getByContactId }
