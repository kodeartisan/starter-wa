import db from '@/libs/db'

const add = async (name: string, type: string, options?: string[]) => {
  const customFieldData: { name: string; type: string; options?: string[] } = {
    name,
    type,
  }

  if (type === 'select') {
    customFieldData.options = options && options.length > 0 ? options : []
  }

  const customFieldId = await db.customFields.add(customFieldData)
  const contacts = await db.contacts.toArray()
  const contactCustomFields = contacts.map((contact) => ({
    contactId: contact.id,
    customFieldId,
    value: type === 'toggle' ? false : null,
  }))
  await db.contactCustomFields.bulkAdd(contactCustomFields)
  return customFieldId
}

const getByContactId = async (contactId: number) => {
  const customFields = await db.customFields.toArray()
  const contactCustomFields = await db.contactCustomFields
    .where({ contactId })
    .toArray()
  return customFields.map((field) => ({
    ...field,
    value:
      contactCustomFields.find((c) => c.customFieldId === field.id)?.value ??
      (field.type === 'toggle' ? false : null), // Pastikan toggle punya default false jika null
  }))
}

const updateValue = async (
  contactId: number,
  customFieldId: number,
  value: string | boolean | Date | null,
) => {
  const existing = await db.contactCustomFields
    .where({ contactId, customFieldId })
    .first()

  let valueToStore: string | boolean | Date | null = value

  if (value instanceof Date) {
    valueToStore = value.toISOString()
  }
  // Nilai boolean akan disimpan langsung sebagai boolean
  // Nilai string dan null juga disimpan apa adanya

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

const deleteById = async (customFieldId: number): Promise<void> => {
  try {
    await db.transaction(
      'rw',
      db.customFields,
      db.contactCustomFields,
      async () => {
        // Delete all associated contact custom field values
        await db.contactCustomFields.where({ customFieldId }).delete()

        // Delete the custom field itself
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
    // Optionally, re-throw the error or handle it as needed
    throw error
  }
}

export default { add, getByContactId, updateValue, deleteById }
