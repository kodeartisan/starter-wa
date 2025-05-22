import db from '@/libs/db'

const labelsSeeder = async () => {
  const data = [
    {
      label: 'All',
      value: 'all',
      show: true,
      custom: false,
    },
    {
      label: 'Unread',
      value: 'unread',
      show: true,
      custom: false,
    },
    {
      label: 'Non Contact',
      value: 'non_contact',
      show: true,
      custom: false,
    },
    {
      label: 'Contact',
      value: 'contact',
      show: true,
      custom: false,
    },
    {
      label: 'Group',
      value: 'group',
      show: true,
      custom: false,
    },
  ]
  await db.labels.bulkAdd(data)
}
const run = async () => {
  await labelsSeeder()
}

export default { run }
