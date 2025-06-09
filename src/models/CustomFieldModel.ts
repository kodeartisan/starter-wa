// src/models/CustomFieldModel.ts
import db from '@/libs/db'

// Adds a new custom field to the database and creates corresponding entries for all existing contacts
const add = async (
  name: string,
  type: string,
  config?: any, // Accept a generic config object for field settings
) => {
  const customFieldData: { name: string; type: string; config?: any } = {
    name,
    type,
    config: config || {}, // Store the passed config object
  }

  const customFieldId = await db.customFields.add(customFieldData)
  const contacts = await db.contacts.toArray()

  // Set default values for the new field for all existing contacts
  const contactCustomFields = contacts.map((contact) => ({
    contactId: contact.id,
    customFieldId,
    // Currency fields will default to null, just like other text/date fields
    value: type === 'toggle' ? false : type === 'rating' ? 0 : null,
  }))

  await db.contactCustomFields.bulkAdd(contactCustomFields)
  return customFieldId
}

// Retrieves all custom fields and their values for a specific contact
const getByContactId = async (contactId: number) => {
  const customFields = await db.customFields.toArray()
  const contactCustomFields = await db.contactCustomFields
    .where({ contactId })
    .toArray()

  return customFields.map((field) => ({
    ...field,
    value:
      contactCustomFields.find((c) => c.customFieldId === field.id)?.value ??
      (field.type === 'toggle' ? false : field.type === 'rating' ? 0 : null), // Default fallback value
  }))
}

// Updates the value of a specific custom field for a specific contact
const updateValue = async (
  contactId: number,
  customFieldId: number,
  value: string | boolean | Date | number | null,
) => {
  const existing = await db.contactCustomFields
    .where({ contactId, customFieldId })
    .first()
  let valueToStore: string | boolean | Date | number | null = value

  // Ensure Date and DateTime objects are stored as ISO strings for consistency
  if (value instanceof Date) {
    valueToStore = value.toISOString()
  }

  if (existing) {
    // @ts-ignore Dexie handles mixed types for 'value' if table schema allows 'any' or specific types
    await db.contactCustomFields.update(existing.id!, { value: valueToStore })
  } else {
    // @ts-ignore
    await db.contactCustomFields.add({
      contactId,
      customFieldId,
      value: valueToStore,
    })
  }
}

// Deletes a custom field by its ID and removes all associated data from contacts
const deleteById = async (customFieldId: number): Promise<void> => {
  try {
    await db.transaction(
      'rw',
      db.customFields,
      db.contactCustomFields,
      async () => {
        await db.contactCustomFields.where({ customFieldId }).delete()
        await db.customFields.delete(customFieldId)
      },
    )
    console.log(
      `Custom field with ID ${customFieldId} and its associated data deleted successfully.`,
    )
  } catch (error) {
    console.error(
      `Failed to delete custom field with ID ${customFieldId}:`,
      error,
    )
    throw error
  }
}

export default { add, getByContactId, updateValue, deleteById }
