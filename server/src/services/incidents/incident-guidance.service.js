const guidance = {
  en: {
    received_only: {
      title: 'You only received the message',
      steps: [
        'Do not reply, open links, or share codes or payment details.',
        'Verify the claim using the organisation’s official app or contact details found independently.',
        'Block or report the sender if the message is unsolicited.',
      ],
    },
    clicked_link: {
      title: 'You opened a link',
      steps: [
        'Close the page. Do not download files, approve prompts, or enter more information.',
        'If you entered account details or made a payment, contact the provider or bank using its official app or number.',
        'Check the account from a trusted device and report any unexpected activity.',
      ],
    },
    entered_details: {
      title: 'You entered personal details',
      steps: [
        'Contact the affected organisation using its official app or a number found independently.',
        'Change affected passwords from a trusted device and review recent account activity.',
        'Do not share any verification codes or additional financial details.',
      ],
    },
    shared_otp_pin: {
      title: 'You shared a code or PIN',
      steps: [
        'Contact your bank or service provider immediately using its official app or number.',
        'Ask the provider to secure the account and review or block unauthorised activity.',
        'Never send another code or PIN to someone who contacts you.',
      ],
    },
    transferred_money: {
      title: 'You transferred money',
      steps: [
        'Contact your bank immediately using its official app or number and ask about stopping or disputing the transfer.',
        'In India, call cyber-fraud helpline 1930 promptly and report through cybercrime.gov.in.',
        'Keep transaction references and messages for the bank or authorities; do not pay anyone promising recovery.',
      ],
    },
    installed_app: {
      title: 'You installed an unfamiliar app',
      steps: [
        'Stop using the app and disconnect the affected device from the internet if remote access may be active.',
        'From a different trusted device, contact your bank or service provider if account or payment access may be exposed.',
        'Do not approve further access requests; get trusted technical help to remove the app and review the device.',
      ],
    },
    unsure: {
      title: 'You are not sure what happened',
      steps: [
        'Pause and do not share more information, codes, or money.',
        'Check accounts using official apps or contact details found independently.',
        'Contact your bank or provider promptly if a payment or account access may be involved.',
      ],
    },
  },
  ta: {
    received_only: {
      title: 'செய்தியை மட்டும் பெற்றுள்ளீர்கள்',
      steps: [
        'பதிலளிக்காதீர்கள்; இணைப்புகளைத் திறக்கவோ குறியீடுகள் அல்லது பண விவரங்களைப் பகிரவோ வேண்டாம்.',
        'நிறுவனத்தின் அதிகாரப்பூர்வ செயலி அல்லது நீங்களே தனியாகக் கண்ட தொடர்பு விவரம் மூலம் சரிபார்க்கவும்.',
        'தேவையற்ற செய்தி என்றால் அனுப்புநரைத் தடுக்கவும் அல்லது புகாரளிக்கவும்.',
      ],
    },
    clicked_link: {
      title: 'இணைப்பைத் திறந்துள்ளீர்கள்',
      steps: [
        'பக்கத்தை மூடவும். கோப்புகளைப் பதிவிறக்கவோ தகவல் உள்ளிடவோ அனுமதி வழங்கவோ வேண்டாம்.',
        'கணக்கு விவரங்களை உள்ளிட்டிருந்தால் அல்லது பணம் அனுப்பியிருந்தால், அதிகாரப்பூர்வ செயலி அல்லது எண்ணில் நிறுவனத்தையோ வங்கியையோ தொடர்புகொள்ளவும்.',
        'நம்பகமான சாதனத்தில் கணக்கைச் சரிபார்த்து, எதிர்பாராத செயல்பாட்டைப் புகாரளிக்கவும்.',
      ],
    },
    entered_details: {
      title: 'தனிப்பட்ட விவரங்களை உள்ளிட்டுள்ளீர்கள்',
      steps: [
        'அதிகாரப்பூர்வ செயலி அல்லது நீங்களே தனியாகக் கண்ட எண்ணைப் பயன்படுத்தி சம்பந்தப்பட்ட நிறுவனத்தைத் தொடர்புகொள்ளவும்.',
        'நம்பகமான சாதனத்தில் பாதிக்கப்பட்ட கடவுச்சொற்களை மாற்றி, சமீபத்திய கணக்கு செயல்பாட்டைச் சரிபார்க்கவும்.',
        'சரிபார்ப்புக் குறியீடுகள் அல்லது கூடுதல் நிதி விவரங்களைப் பகிராதீர்கள்.',
      ],
    },
    shared_otp_pin: {
      title: 'குறியீடு அல்லது PIN-ஐப் பகிர்ந்துள்ளீர்கள்',
      steps: [
        'அதிகாரப்பூர்வ செயலி அல்லது எண்ணைப் பயன்படுத்தி உடனடியாக வங்கியையோ சேவை வழங்குநரையோ தொடர்புகொள்ளவும்.',
        'கணக்கைப் பாதுகாக்கவும், அனுமதியற்ற செயல்பாட்டைச் சரிபார்க்கவும் அல்லது தடுக்கவும் கோரவும்.',
        'உங்களைத் தொடர்புகொள்பவருக்கு மேலும் குறியீடு அல்லது PIN அனுப்பாதீர்கள்.',
      ],
    },
    transferred_money: {
      title: 'பணம் அனுப்பியுள்ளீர்கள்',
      steps: [
        'பரிவர்த்தனையை நிறுத்த அல்லது மறுக்க முடியுமா என அதிகாரப்பூர்வ செயலி அல்லது எண்ணில் உடனடியாக வங்கியைத் தொடர்புகொள்ளவும்.',
        'இந்தியாவில், விரைவாக 1930 சைபர் மோசடி உதவி எண்ணை அழைத்து cybercrime.gov.in வழியாகப் புகாரளிக்கவும்.',
        'வங்கி அல்லது அதிகாரிகளுக்காக பரிவர்த்தனை விவரங்களையும் செய்திகளையும் வைத்திருங்கள்; பணத்தை மீட்டுத் தருவதாகக் கூறுபவர்களுக்கு பணம் செலுத்தாதீர்கள்.',
      ],
    },
    installed_app: {
      title: 'அறியாத செயலியை நிறுவியுள்ளீர்கள்',
      steps: [
        'செயலியைப் பயன்படுத்துவதை நிறுத்தவும்; தொலைநிலை அணுகல் செயலில் இருக்கலாம் என்றால் சாதனத்தை இணையத்திலிருந்து துண்டிக்கவும்.',
        'கணக்கு அல்லது பண அணுகல் பாதிக்கப்பட்டிருக்கலாம் என்றால் வேறு நம்பகமான சாதனத்தில் வங்கியையோ சேவை வழங்குநரையோ தொடர்புகொள்ளவும்.',
        'மேலும் அணுகல் கோரிக்கைகளை ஏற்காதீர்கள்; செயலியை நீக்கவும் சாதனத்தைச் சரிபார்க்கவும் நம்பகமான தொழில்நுட்ப உதவியைப் பெறவும்.',
      ],
    },
    unsure: {
      title: 'என்ன நடந்தது என்பது உறுதியாகத் தெரியவில்லை',
      steps: [
        'நிறுத்தி, மேலும் தகவல், குறியீடுகள் அல்லது பணத்தைப் பகிராதீர்கள்.',
        'அதிகாரப்பூர்வ செயலிகள் அல்லது நீங்களே தனியாகக் கண்ட தொடர்பு விவரங்கள் மூலம் கணக்குகளைச் சரிபார்க்கவும்.',
        'பணம் அல்லது கணக்கு அணுகல் பாதிக்கப்பட்டிருக்கலாம் என்றால் வங்கியையோ சேவை வழங்குநரையோ உடனடியாகத் தொடர்புகொள்ளவும்.',
      ],
    },
  },
}

export function getIncidentGuidance(exposureState, language = 'en') {
  const selectedLanguage = language === 'ta' ? 'ta' : 'en'
  return guidance[selectedLanguage][exposureState] ?? guidance[selectedLanguage].unsure
}
