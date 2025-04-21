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
    name: 'Pro',
    description: 'Pay once, access forever, no monthly fees.',
    placeholderPrice: '$59',
    price: '$39',
    isFree: false,
    link: 'https://extdotninja.lemonsqueezy.com/buy/abb24e68-0241-47df-8f1c-d25d8df95999?media=0&logo=0&desc=0&discount=0',
    features: [
      '✅ Export & save unlimited contacts',
      '✅ Extract from contacts, chats, groups',
      '✅ Export to CSV/EXCEL/JSON/HTML/MD/VCard',
      '✅ No monthly fees, No subscription',
      '✅ Pay once, access forever',
    ],
    tags: ['Most popular', 'Limited offer'],
  },
]

export default plans
