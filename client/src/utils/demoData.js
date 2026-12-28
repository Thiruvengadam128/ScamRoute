export const categoryData = [
  { name: 'Bank / KYC', count: 18, color: '#2563eb' },
  { name: 'Payment', count: 14, color: '#0f766e' },
  { name: 'Delivery', count: 9, color: '#60a5fa' },
  { name: 'Job / task', count: 7, color: '#f59e0b' },
  { name: 'Other', count: 5, color: '#94a3b8' },
]

export const recentAnalyses = [
  {
    id: 'demo-01',
    title: 'Bank account verification request',
    category: 'Bank / KYC',
    risk: 'High concern',
    date: '2026-12-23',
  },
  {
    id: 'demo-02',
    title: 'Parcel delivery fee message',
    category: 'Delivery',
    risk: 'Needs verification',
    date: '2026-12-21',
  },
  {
    id: 'demo-03',
    title: 'Work-from-home offer',
    category: 'Job / task',
    risk: 'High concern',
    date: '2026-12-18',
  },
]

export const learningTopics = [
  {
    id: 'otp',
    category: 'Account safety',
    title: 'Keep one-time passwords private',
    tamilTitle: 'ஒருமுறை கடவுச்சொல்லை ரகசியமாக வைத்திருங்கள்',
    description:
      'A genuine support team should not ask you to share an OTP, PIN or password over a message or call.',
    tamilDescription:
      'OTP, PIN அல்லது கடவுச்சொல்லை செய்தி அல்லது அழைப்பில் பகிர வேண்டாம்.',
    icon: 'key',
  },
  {
    id: 'payments',
    category: 'Payments',
    title: 'Pause before approving a payment',
    tamilTitle: 'பணம் செலுத்துவதற்கு முன் சரிபார்க்கவும்',
    description:
      'Review the recipient and amount in your official payment app. A QR code or collect request can ask you to pay.',
    tamilDescription:
      'அதிகாரப்பூர்வ செயலியில் பெறுநர் மற்றும் தொகையைச் சரிபார்க்கவும்.',
    icon: 'wallet',
  },
  {
    id: 'links',
    category: 'Links',
    title: 'Check a link without opening it',
    tamilTitle: 'இணைப்பைத் திறக்காமல் சரிபார்க்கவும்',
    description:
      'Look closely at the hostname and verify the organisation through its official app or a website you type yourself.',
    tamilDescription:
      'இணைப்பைத் திறக்காமல், நிறுவனத்தின் அதிகாரப்பூர்வ செயலி அல்லது இணையதளத்தில் சரிபார்க்கவும்.',
    icon: 'link',
  },
  {
    id: 'jobs',
    category: 'Jobs and investments',
    title: 'Be cautious of guaranteed returns',
    tamilTitle: 'உறுதியான லாப வாக்குறுதிகளில் எச்சரிக்கையாக இருங்கள்',
    description:
      'Be careful when an offer promises unusually high returns, easy income or asks for an upfront fee.',
    tamilDescription:
      'அதிக லாபம் அல்லது முன்பணம் கேட்கும் சலுகைகளை கவனமாக அணுகவும்.',
    icon: 'briefcase',
  },
]

export const responseGuidance = {
  received: {
    title: 'If you only received the message',
    intro:
      'You have not said that you clicked or shared anything. Take a moment to verify before responding.',
    steps: [
      'Do not reply, click the link or use phone numbers in the message.',
      'Open the organisation’s official app or type its known website address yourself.',
      'Block or report the sender through your messaging app if appropriate.',
    ],
  },
  clicked: {
    title: 'If you opened a suspicious link',
    intro:
      'Opening a link alone does not prove that your device or account was compromised.',
    steps: [
      'Close the page and do not enter details, download files or approve permissions.',
      'Check for unexpected downloads or prompts and remove anything you did not intend to install.',
      'If you entered a password, secure the account through its official app or website.',
    ],
  },
  details: {
    title: 'If you entered personal or sign-in details',
    intro:
      'Use a trusted device and contact the affected service through an independently verified channel.',
    steps: [
      'Change the affected password from the service’s official app or website.',
      'Review active sessions and account recovery settings, and sign out unknown sessions.',
      'Contact your bank or service provider if payment or identity details may be involved.',
    ],
  },
  otp: {
    title: 'If you shared an OTP or PIN',
    intro:
      'Act promptly. Do not share another code with anyone who contacts you.',
    steps: [
      'Contact your bank or service provider immediately using its official app or verified number.',
      'Ask the provider to secure the affected account, card or payment method.',
      'Do not paste OTPs, PINs or passwords into ScamRoute or send them in chat.',
    ],
  },
  paid: {
    title: 'If you transferred money',
    intro:
      'Contact your bank or payment provider immediately. Fast reporting may help them advise you on next steps.',
    steps: [
      'Call your bank/payment provider using the number in its official app or on your card.',
      'In India, call the cyber-fraud helpline 1930 as soon as possible.',
      'Use the official National Cyber Crime Reporting Portal and preserve transaction references.',
    ],
  },
  installed: {
    title: 'If you installed an unknown app',
    intro:
      'Do not continue interacting with an app you do not trust, especially if it requested accessibility or remote-control permissions.',
    steps: [
      'Disconnect from the session and avoid entering credentials or approving transactions.',
      'Use trusted device-security help to review the app and its permissions.',
      'Contact affected account providers if you entered credentials or approved a payment.',
    ],
  },
  unsure: {
    title: 'If you are not sure what happened',
    intro:
      'It is okay to pause and take one step at a time. You do not need to share private codes to get general guidance.',
    steps: [
      'Do not share more details or approve a payment while you verify.',
      'Check with the organisation through its official app or a trusted contact method.',
      'Contact your bank or provider promptly if your account or money may be involved.',
    ],
  },
}
