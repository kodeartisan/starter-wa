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
      '⚫ Export to CSV',
      '⚫ Limited features',
      '⚫ Basic support',
    ],
    tags: [],
  },
  {
    name: '1 day passs',
    description: 'Ideal for testing.',
    placeholderPrice: '$5',
    price: '$3',
    isFree: false,
    link: 'https://extdotninja.lemonsqueezy.com/buy/31cc33ce-20fa-4917-bace-6b3b2c91b93f?media=0&logo=0&desc=0&discount=0',
    features: [
      '✅ Export & save unlimited contacts',
      '✅ Export to CSV/EXCEL/JSON/HTML/VCard',
      '✅ Pro features for 1 day',
      '✅ Priority support',
    ],
  },
  {
    name: 'Lifetime',
    description: 'Pay once, access forever, no monthly fees.',
    placeholderPrice: '$50',
    price: '$19',
    isFree: false,
    link: 'https://extdotninja.lemonsqueezy.com/buy/191f3297-2564-4764-9a5b-4e21cc32eb61?media=0&logo=0&desc=0&discount=0',
    features: [
      '✅ Export & save unlimited contacts',
      '✅ Export to CSV/EXCEL/JSON/HTML/VCard',
      '✅ No monthly fees, No subscription',
      '✅ Pay once, access forever',
    ],
  },
]

export default plans
