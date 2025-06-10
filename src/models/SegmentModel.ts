// src/models/SegmentModel.ts
import { Operator } from '@/constants'
import db, { type Contact, type Segment, type SegmentRule } from '@/libs/db'
import dayjs from 'dayjs'
import _ from 'lodash'

// --- Helper Functions for Rule Evaluation (No changes here) ---

const evaluateLabelRule = async (
  contact: Contact,
  rule: SegmentRule,
  allLabels: any[],
): Promise<boolean> => {
  // Find all labels that are selected in the rule
  const selectedLabelIds = rule.sourceId as string[]
  if (!Array.isArray(selectedLabelIds) || selectedLabelIds.length === 0) {
    return false
  }

  // Check if the contact's number is a member of ANY of the selected labels
  const isMemberOfAny = allLabels.some(
    (label) =>
      selectedLabelIds.includes(label.id.toString()) &&
      label.numbers &&
      contact.number &&
      // Ensure the contact number format matches what's stored in labels
      label.numbers.includes(contact.number),
  )

  switch (rule.operator) {
    case Operator.IS:
      return isMemberOfAny
    case Operator.IS_NOT:
      return !isMemberOfAny
    default:
      return false
  }
}

const evaluateCustomFieldRule = async (
  contact: Contact,
  rule: SegmentRule,
  allCustomFields: any[],
  allContactCustomFields: any[],
): Promise<boolean> => {
  // Find the specific custom field defined in the rule
  const customField = allCustomFields.find(
    (cf) => cf.id.toString() === rule.sourceId,
  )
  if (!customField) return false

  // Find the value of this custom field for the specific contact
  const contactFieldValue = allContactCustomFields.find(
    (cfv) =>
      cfv.contactId === contact.id && cfv.customFieldId === customField.id,
  )?.value
  const ruleValue = rule.value

  // Handle cases where a contact might not have a value for a custom field
  if (contactFieldValue === null || typeof contactFieldValue === 'undefined') {
    return rule.operator === Operator.IS_NOT // Only true if the condition is "is not" null/undefined
  }

  // Evaluate based on the custom field's type (text, number, date, etc.)
  switch (customField.type) {
    case 'text':
    case 'textarea':
    case 'select':
      const textValue = String(contactFieldValue).toLowerCase()
      const ruleTextValue = String(ruleValue).toLowerCase()
      switch (rule.operator) {
        case Operator.IS:
          return textValue === ruleTextValue
        case Operator.IS_NOT:
          return textValue !== ruleTextValue
        case Operator.CONTAINS:
          return textValue.includes(ruleTextValue)
        case Operator.NOT_CONTAINS:
          return !textValue.includes(ruleTextValue)
        case Operator.STARTS_WITH:
          return textValue.startsWith(ruleTextValue)
        case Operator.ENDS_WITH:
          return textValue.endsWith(ruleTextValue)
        default:
          return false
      }
    case 'currency':
    case 'rating':
      const numValue = Number(contactFieldValue)
      const ruleNumValue = Number(ruleValue)
      if (isNaN(numValue) || isNaN(ruleNumValue)) return false
      switch (rule.operator) {
        case Operator.EQUALS:
          return numValue === ruleNumValue
        case Operator.NOT_EQUALS:
          return numValue !== ruleNumValue
        case Operator.GREATER_THAN:
          return numValue > ruleNumValue
        case Operator.LESS_THAN:
          return numValue < ruleNumValue
        case Operator.GREATER_THAN_OR_EQUAL:
          return numValue >= ruleNumValue
        case Operator.LESS_THAN_OR_EQUAL:
          return numValue <= ruleNumValue
        default:
          return false
      }
    case 'date':
    case 'datetime':
      const dateValue = dayjs(contactFieldValue as string | Date)
      const ruleDateValue = dayjs(ruleValue)
      if (!dateValue.isValid() || !ruleDateValue.isValid()) return false
      switch (rule.operator) {
        case Operator.IS_ON:
          return dateValue.isSame(ruleDateValue, 'day')
        case Operator.IS_NOT:
          return !dateValue.isSame(ruleDateValue, 'day')
        case Operator.IS_AFTER:
          return dateValue.isAfter(ruleDateValue, 'day')
        case Operator.IS_BEFORE:
          return dateValue.isBefore(ruleDateValue, 'day')
        default:
          return false
      }
    case 'toggle':
      const boolValue = !!contactFieldValue
      switch (rule.operator) {
        case Operator.IS_CHECKED:
          return boolValue === true
        case Operator.IS_UNCHECKED:
          return boolValue === false
        default:
          return false
      }
    default:
      return false
  }
}

/**
 * Evaluates a segment against all contacts and returns a list of matching contacts.
 * @param segment The segment object with its rules.
 * @returns A promise that resolves to an array of contact objects.
 */
const evaluateSegment = async (segment: Segment): Promise<Contact[]> => {
  if (!segment || segment.rules.length === 0) {
    return []
  }

  // Pre-fetch all data needed for evaluation to avoid repeated DB calls in loops
  const [allContacts, allLabels, allCustomFields, allContactCustomFields] =
    await Promise.all([
      db.contacts.toArray(),
      db.labels.toArray(),
      db.customFields.toArray(),
      db.contactCustomFields.toArray(),
    ])

  const matchingContacts: Contact[] = []
  for (const contact of allContacts) {
    let isMatch = true // Assume match until a rule fails

    // A contact must satisfy ALL rules (AND logic)
    for (const rule of segment.rules) {
      let ruleResult = false
      switch (rule.type) {
        case 'label':
          ruleResult = await evaluateLabelRule(contact, rule, allLabels)
          break
        case 'customField':
          ruleResult = await evaluateCustomFieldRule(
            contact,
            rule,
            allCustomFields,
            allContactCustomFields,
          )
          break
      }
      if (!ruleResult) {
        isMatch = false
        break // Exit early if one rule fails
      }
    }
    if (isMatch) {
      matchingContacts.push(contact)
    }
  }
  return matchingContacts
}

// --- CRUD Functions for Segments ---

const add = async (segmentData: Omit<Segment, 'id'>) => {
  return await db.segments.add(segmentData as Segment)
}

const update = async (id: number, segmentData: Partial<Segment>) => {
  return await db.segments.update(id, segmentData)
}

const remove = async (id: number) => {
  return await db.segments.delete(id)
}

const get = async (id: number) => {
  return await db.segments.get(id)
}

const getAll = async () => {
  return await db.segments.toArray()
}

// [NEW] Add the clone function
/**
 * Clones a segment by its ID, creating a new segment with "(Copy)" appended to its name.
 * @param {number} id The ID of the segment to clone.
 * @returns A promise that resolves with the ID of the new segment, or void on failure.
 */
const clone = async (id: number): Promise<number | void> => {
  try {
    const originalSegment = await db.segments.get(id)
    if (!originalSegment) {
      console.error(`Segment with ID ${id} not found.`)
      return
    }

    // Create a new object for the cloned segment, removing the id property
    // so Dexie can auto-generate a new one.
    const clonedSegmentData: Omit<Segment, 'id'> = {
      ...originalSegment,
      name: `${originalSegment.name} (Copy)`,
    }
    // @ts-ignore
    delete clonedSegmentData.id

    // Add the new segment to the database
    return await db.segments.add(clonedSegmentData as Segment)
  } catch (error) {
    console.error(`Failed to clone segment with ID ${id}:`, error)
    throw error // Re-throw the error to be handled by the caller
  }
}

export default {
  evaluateSegment,
  add,
  update,
  remove,
  get,
  getAll,
  clone, // [NEW] Export the new clone function
}
