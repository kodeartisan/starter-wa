import db from '@/libs/db'

const labelsSeeder = async () => {
  const hasSeeded = (await db.labels.toArray()).length
  if (hasSeeded) {
    return
  }
  const data = [
    {
      label: 'All',
      value: 'all',
      show: 1,
      custom: 0,
    },
    {
      label: 'Unread',
      value: 'unread',
      show: 1,
      custom: 0,
    },
    {
      label: 'Non Contact',
      value: 'non_contact',
      show: 1,
      custom: 0,
    },
    {
      label: 'Contact',
      value: 'contact',
      show: 1,
      custom: 0,
    },
    {
      label: 'Group',
      value: 'group',
      show: 1,
      custom: 0,
    },
  ]
  await db.labels.bulkAdd(data)
}
const run = async () => {
  await labelsSeeder()
}

export default { run }
