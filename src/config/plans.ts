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
