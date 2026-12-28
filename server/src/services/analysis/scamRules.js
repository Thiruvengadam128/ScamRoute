export const categoryLabels = Object.freeze({
  phishing_link: 'Phishing and suspicious links',
  credential_request: 'OTP, PIN, or password request',
  bank_kyc_impersonation: 'Banking and KYC impersonation',
  urgent_payment: 'Urgent payment request',
  prize_scam: 'Lottery or prize claim',
  fake_job: 'Job or recruitment offer',
  government_impersonation: 'Government-service impersonation',
  threatening_language: 'Threatening or urgent language',
  remote_access_request: 'Remote-access application request',
})

export const scamRules = Object.freeze([
  {
    id: 'SUSPICIOUS_LINK_ACTION',
    category: 'phishing_link',
    label: 'Prompts action through a link',
    points: 20,
    reason:
      'The message pairs a link with a request to click, verify, update, sign in, or claim. The destination is not opened or verified.',
    patterns: [
      /\b(?:click|open|visit|follow|tap)\b[^.!?\n]{0,45}\b(?:link|url|https?:\/\/|www\.)[^\s]*/giu,
      /(?:https?:\/\/|www\.)[^\s]+[^.!?\n]{0,30}\b(?:verify|update|login|sign in|claim|confirm)\b/giu,
      /(?:இணைப்பு|லிங்க்|URL)[^.!?\n]{0,35}(?:கிளிக்|திற|சரிபார்|புதுப்பி)/gu,
    ],
  },
  {
    id: 'SHORTENED_LINK',
    category: 'phishing_link',
    label: 'Uses a shortened link',
    points: 22,
    reason:
      'The link uses a URL-shortening service, which hides the final destination until independently checked.',
    patterns: [
      /https?:\/\/(?:www\.)?(?:bit\.ly|tinyurl\.com|t\.co|is\.gd|cutt\.ly|rb\.gy|rebrand\.ly)\/[^\s]*/giu,
    ],
  },
  {
    id: 'CREDENTIAL_REQUEST',
    category: 'credential_request',
    label: 'Requests a private authentication code or password',
    points: 60,
    reason:
      'The wording asks someone to share an OTP, PIN, password, or verification code. These secrets should not be shared in response to unsolicited messages.',
    patterns: [
      /\b(?:share|send|tell|give|provide|forward|asks? for|request(?:s)?|reply with)\b[^.!?\n]{0,35}\b(?:otp|one[- ]time (?:password|code)|pin|password|passcode|verification code|security code)\b/giu,
      /\b(?:otp|one[- ]time (?:password|code)|pin|password|passcode|verification code|security code)\b[^.!?\n]{0,35}\b(?:share|send|tell|give|provide|forward|asks? for|request(?:s)?|reply with)\b/giu,
      /(?:OTP|PIN|ஒருமுறை கடவுச்சொல்|ரகசிய குறியீடு|கடவுச்சொல்)[^.!?\n]{0,30}(?:பகிர|அனுப்ப|சொல்ல|கொடுக்|தெரிவி|கேட்க)/giu,
      /(?:பகிர|அனுப்ப|சொல்ல|கொடுக்|தெரிவி|கேட்க)[^.!?\n]{0,30}(?:OTP|PIN|ஒருமுறை கடவுச்சொல்|ரகசிய குறியீடு|கடவுச்சொல்)/giu,
    ],
  },
  {
    id: 'BANK_KYC_THREAT',
    category: 'bank_kyc_impersonation',
    label: 'Threatens a bank or KYC restriction',
    points: 28,
    reason:
      'The message connects a bank, account, or KYC issue with a threat to block, freeze, suspend, or close it.',
    patterns: [
      /\b(?:bank|bank account|account|KYC|debit card)\b[^.!?\n]{0,60}\b(?:block(?:ed)?|freeze|frozen|suspend(?:ed)?|disable(?:d)?|close(?:d)?|restrict(?:ed)?|expire(?:d)?)\b/giu,
      /\b(?:block(?:ed)?|freeze|frozen|suspend(?:ed)?|disable(?:d)?|close(?:d)?|restrict(?:ed)?|expire(?:d)?)\b[^.!?\n]{0,60}\b(?:bank|bank account|account|KYC|debit card)\b/giu,
      /(?:வங்கி|வங்கிக் கணக்கு|கணக்கு|KYC)[^.!?\n]{0,55}(?:முடக்க|தடை|நிறுத்த|ரத்து|செயலிழக்க)/giu,
      /(?:முடக்க|தடை|நிறுத்த|ரத்து|செயலிழக்க)[^.!?\n]{0,55}(?:வங்கி|வங்கிக் கணக்கு|கணக்கு|KYC)/giu,
    ],
  },
  {
    id: 'URGENT_PAYMENT',
    category: 'urgent_payment',
    label: 'Pressures the recipient to make a payment',
    points: 24,
    reason:
      'The message combines a payment, transfer, or fee with urgency, a penalty, or a promised release.',
    patterns: [
      /\b(?:pay|transfer|send money|make a payment|UPI|processing fee|registration fee)\b[^.!?\n]{0,55}\b(?:now|immediately|urgent(?:ly)?|today|within \d+ (?:minutes?|hours?|days?)|fee|release|penalty)\b/giu,
      /\b(?:now|immediately|urgent(?:ly)?|today|within \d+ (?:minutes?|hours?|days?)|release|penalty)\b[^.!?\n]{0,55}\b(?:pay|transfer|send money|make a payment|UPI|fee)\b/giu,
      /(?:பணம்|கட்டணம்|செலுத்த|பரிமாற்றம்|UPI)[^.!?\n]{0,50}(?:உடனே|இன்றே|அவசரம்|விடுவிக்க|அபராதம்|தாமதம்)/gu,
      /(?:உடனே|இன்றே|அவசரம்|விடுவிக்க|அபராதம்|தாமதம்)[^.!?\n]{0,50}(?:பணம்|கட்டணம்|செலுத்த|பரிமாற்றம்|UPI)/gu,
    ],
  },
  {
    id: 'PRIZE_CLAIM_FEE',
    category: 'prize_scam',
    label: 'Pairs a prize claim with payment or a fee',
    points: 28,
    reason:
      'The message links a claimed lottery, prize, or reward with a fee, tax, or payment to release it.',
    patterns: [
      /\b(?:won|winner|lottery|prize|jackpot|reward)\b[^.!?\n]{0,60}\b(?:claim|fee|tax|pay|send|processing)\b/giu,
      /\b(?:claim|fee|tax|pay|send|processing)\b[^.!?\n]{0,60}\b(?:won|winner|lottery|prize|jackpot|reward)\b/giu,
      /(?:பரிச|லாட்டரி|வெற்றி|வெகுமதி)[^.!?\n]{0,55}(?:பெற|கட்டணம்|வரி|செலுத்த|அனுப்ப)/gu,
      /(?:பெற|கட்டணம்|வரி|செலுத்த|அனுப்ப)[^.!?\n]{0,55}(?:பரிச|லாட்டரி|வெற்றி|வெகுமதி)/gu,
    ],
  },
  {
    id: 'JOB_UPFRONT_FEE',
    category: 'fake_job',
    label: 'Asks for money to obtain a job',
    points: 28,
    reason:
      'The job or recruitment offer asks for an upfront, registration, or training payment.',
    patterns: [
      /\b(?:job|work from home|part[- ]time|recruitment|employment|vacancy)\b[^.!?\n]{0,60}\b(?:registration fee|training fee|deposit|upfront|pay|payment)\b/giu,
      /\b(?:registration fee|training fee|deposit|upfront|pay|payment)\b[^.!?\n]{0,60}\b(?:job|work from home|part[- ]time|recruitment|employment|vacancy)\b/giu,
      /(?:வேலை|வேலைவாய்ப்பு|பணி|ஆட்சேர்ப்பு)[^.!?\n]{0,55}(?:முன்பணம்|பதிவு கட்டணம்|பயிற்சி கட்டணம்|கட்டணம்|செலுத்த)/gu,
      /(?:முன்பணம்|பதிவு கட்டணம்|பயிற்சி கட்டணம்|கட்டணம்|செலுத்த)[^.!?\n]{0,55}(?:வேலை|வேலைவாய்ப்பு|பணி|ஆட்சேர்ப்பு)/gu,
    ],
  },
  {
    id: 'GOVERNMENT_THREAT',
    category: 'government_impersonation',
    label: 'Uses a government-service threat or demand',
    points: 28,
    reason:
      'The message invokes a government service or identity document alongside a threat, penalty, or urgent demand.',
    patterns: [
      /\b(?:government|tax department|income tax|aadhaar|Aadhaar|PAN card|EPFO|police|court|ration card|electricity board)\b[^.!?\n]{0,65}\b(?:suspend(?:ed)?|block(?:ed)?|arrest|fine|legal action|pay now|verify immediately|disconnect)\b/giu,
      /\b(?:suspend(?:ed)?|block(?:ed)?|arrest|fine|legal action|pay now|verify immediately|disconnect)\b[^.!?\n]{0,65}\b(?:government|tax department|income tax|aadhaar|PAN card|EPFO|police|court|ration card|electricity board)\b/giu,
      /(?:அரசு|ஆதார்|பான் அட்டை|வரித்துறை|காவல்துறை|ரேஷன் அட்டை)[^.!?\n]{0,60}(?:முடக்க|கைது|அபராதம்|வழக்கு|உடனே செலுத்த|துண்டிக்க)/gu,
      /(?:முடக்க|கைது|அபராதம்|வழக்கு|உடனே செலுத்த|துண்டிக்க)[^.!?\n]{0,60}(?:அரசு|ஆதார்|பான் அட்டை|வரித்துறை|காவல்துறை|ரேஷன் அட்டை)/gu,
    ],
  },
  {
    id: 'URGENT_DEADLINE',
    category: 'threatening_language',
    label: 'Creates an urgent deadline',
    points: 12,
    reason:
      'The wording pushes the recipient to act immediately or within a short deadline, leaving less time to verify independently.',
    patterns: [
      /\b(?:act|respond|verify|pay|reply)\s+(?:now|immediately|today)\b/giu,
      /\bwithin\s+\d+\s+(?:minutes?|hours?|days?)\b/giu,
      /\b(?:last chance|final warning|urgent action required)\b/giu,
      /(?:உடனே|இன்றே|அவசரம்|கடைசி எச்சரிக்கை|இன்று கடைசி)/gu,
    ],
  },
  {
    id: 'THREAT_OR_LEGAL_ACTION',
    category: 'threatening_language',
    label: 'Threatens severe consequences',
    points: 26,
    reason:
      'The message threatens arrest, legal action, account blocking, or another serious consequence.',
    patterns: [
      /\b(?:face arrest|police case|legal action|will be (?:blocked|suspended|frozen|closed|disconnected)|account.{0,20}(?:blocked|suspended|frozen)|arrest warrant)\b/giu,
      /(?:கைது|காவல் வழக்கு|சட்ட நடவடிக்கை|முடக்கப்படும்|தடை செய்யப்படும்|துண்டிக்கப்படும்|கைது வாரண்ட்)/gu,
    ],
  },
  {
    id: 'REMOTE_ACCESS_APP',
    category: 'remote_access_request',
    label: 'Requests a remote-access app or permission',
    points: 45,
    reason:
      'The message asks someone to install a remote-control app or grant access that could expose their device or accounts.',
    patterns: [
      /\b(?:install|download|open)\b[^.!?\n]{0,55}\b(?:anydesk|teamviewer|quick ?support|quickassist|rustdesk|remote access|remote control|screen.?sharing|apk)\b/giu,
      /\b(?:anydesk|teamviewer|quick ?support|quickassist|rustdesk|remote access|remote control|screen.?sharing|apk)\b[^.!?\n]{0,55}\b(?:install|download|open|grant|allow)\b/giu,
      /\b(?:grant|enable|allow)\b[^.!?\n]{0,45}\b(?:accessibility|screen sharing|remote control|remote access)\b/giu,
      /(?:நிறுவ|பதிவிறக்க|அனுமதி கொடு|அணுகல் அனுமதி|திரை பகிர்)[^.!?\n]{0,45}(?:AnyDesk|TeamViewer|APK|தொலைநிலை|திரை பகிர்வு)/giu,
      /(?:AnyDesk|TeamViewer|APK|தொலைநிலை|திரை பகிர்வு)[^.!?\n]{0,45}(?:நிறுவ|பதிவிறக்க|அனுமதி கொடு|அணுகல் அனுமதி|திரை பகிர்)/giu,
    ],
  },
])
