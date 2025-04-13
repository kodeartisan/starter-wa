const plans = [
  {
    name: 'Free',
    description: 'For starters and hobbyists.',
    price: 'Free',
    isFree: true,
    placeholderPrice: null,
    link: '#',
    features: [
      '⚫ Limited to 10 contacts',
      '⚫ Extract from contacts, chats, groups',
      '⚫ Export to CSV',
      '⚫ Limited features',
      '⚫ Basic support',
    ],
    tags: [],
  },
  {
    name: 'Monthly',
    description: '1 month pro features.',
    placeholderPrice: '$12',
    price: '$5',
    isFree: false,
    link: 'https://extdotninja.lemonsqueezy.com/buy/3bedf605-a953-4064-91c3-8f7340823906?media=0&logo=0&desc=0&discount=0',
    features: [
      '✅ Export & save unlimited contacts',
      '✅ Extract from contacts, chats, groups',
      '✅ Export to CSV/EXCEL/JSON/HTML/VCard',
      '✅ Pro features for 1 month',
      '✅ Priority support',
    ],
  },
  {
    name: 'Lifetime',
    description: 'Pay once, access forever, no monthly fees.',
    placeholderPrice: '$59',
    price: '$19',
    isFree: false,
    link: 'https://extdotninja.lemonsqueezy.com/buy/abb24e68-0241-47df-8f1c-d25d8df95999?media=0&logo=0&desc=0&discount=0',
    features: [
      '✅ Export & save unlimited contacts',
      '✅ Extract from contacts, chats, groups',
      '✅ Export to CSV/EXCEL/JSON/HTML/VCard',
      '✅ No monthly fees, No subscription',
      '✅ Pay once, access forever',
    ],
  },
]

export default plans
