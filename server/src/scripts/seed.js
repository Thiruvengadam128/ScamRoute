import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { closeDatabase, connectDatabase } from '../config/database.js'
import {
  Analysis,
  Incident,
  OfficialResource,
  ScamPattern,
  User,
} from '../models/index.js'

const scamPatterns = [
  {
    ruleId: 'OTP_REQUEST',
    category: 'credential_harvesting',
    language: 'en',
    description:
      'Fictional seed pattern for messages that request an OTP or one-time code.',
    matchConfig: {
      kind: 'keyword_any',
      terms: ['OTP', 'one-time password'],
    },
    severityBand: 'high',
    version: '1',
    enabled: true,
  },
  {
    ruleId: 'URGENT_ACCOUNT_REVIEW',
    category: 'bank_impersonation',
    language: 'en',
    description:
      'Fictional seed pattern for urgent account-review pressure.',
    matchConfig: {
      kind: 'keyword_any',
      terms: ['account will be restricted', 'verify immediately'],
    },
    severityBand: 'medium',
    version: '1',
    enabled: true,
  },
]

const officialResources = [
  {
    title: 'National Cyber Crime Reporting Portal',
    publisher: 'Government of India',
    url: 'https://www.cybercrime.gov.in/',
    jurisdiction: 'IN',
    resourceType: 'cybercrime_reporting',
    enabled: true,
  },
  {
    title: 'CERT-In',
    publisher: 'Indian Computer Emergency Response Team',
    url: 'https://www.cert-in.org.in/',
    jurisdiction: 'IN',
    resourceType: 'cybersecurity_guidance',
    enabled: true,
  },
  {
    title: 'Reserve Bank of India',
    publisher: 'Reserve Bank of India',
    url: 'https://www.rbi.org.in/',
    jurisdiction: 'IN',
    resourceType: 'banking_guidance',
    enabled: true,
  },
  {
    title: 'NPCI',
    publisher: 'National Payments Corporation of India',
    url: 'https://www.npci.org.in/',
    jurisdiction: 'IN',
    resourceType: 'payment_guidance',
    enabled: true,
  },
  {
    title: 'Sanchar Saathi',
    publisher: 'Department of Telecommunications, Government of India',
    url: 'https://sancharsaathi.gov.in/',
    jurisdiction: 'IN',
    resourceType: 'telecom_guidance',
    enabled: true,
  },
]

export async function seedDatabase() {
  for (const pattern of scamPatterns) {
    await ScamPattern.updateOne(
      { ruleId: pattern.ruleId },
      { $setOnInsert: pattern },
      { upsert: true, runValidators: true },
    )
  }

  for (const resource of officialResources) {
    await OfficialResource.updateOne(
      { url: resource.url },
      { $setOnInsert: resource },
      { upsert: true, runValidators: true },
    )
  }

  const demoUser = await User.findOneAndUpdate(
    { email: 'demo.user@example.invalid' },
    {
      $setOnInsert: {
        displayName: 'Fictional Demo User',
        email: 'demo.user@example.invalid',
        preferredLanguage: 'en',
        role: 'user',
      },
    },
    {
      returnDocument: 'after',
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  )

  const demoPreview =
    'FICTIONAL DEMONSTRATION ONLY: A message claims an account will be restricted and suggests an unverified web link.'
  const demoAnalysis = await Analysis.findOneAndUpdate(
    { ownerId: demoUser._id, redactedInputPreview: demoPreview },
    {
      $setOnInsert: {
        ownerId: demoUser._id,
        inputType: 'text',
        redactedInputPreview: demoPreview,
        saveConsent: false,
        category: 'bank_impersonation',
        riskLevel: 'needs_verification',
        indicators: [
          {
            code: 'URGENT_ACCOUNT_REVIEW',
            label: 'Urgent account pressure',
            reason: 'The fictional message uses time pressure about an account.',
          },
        ],
        evidence: [
          {
            type: 'message_text',
            description: 'FICTIONAL: "account will be restricted"',
          },
        ],
        explanation:
          'This is fictional seed data, not an analysis of a real message.',
        uncertainty: [
          'No sender or website was checked; this example is illustrative only.',
        ],
        recommendedActions: [
          'Verify through the organisation’s official app or independently located contact details.',
        ],
        language: 'en',
      },
    },
    {
      returnDocument: 'after',
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  )

  await Incident.updateOne(
    { ownerId: demoUser._id, analysisId: demoAnalysis._id },
    {
      $setOnInsert: {
        ownerId: demoUser._id,
        analysisId: demoAnalysis._id,
        exposureState: 'received_only',
        userNotesRedacted: 'Fictional demonstration record; no real incident occurred.',
        responseChecklist: [],
        status: 'open',
      },
    },
    { upsert: true, runValidators: true },
  )
}

const isMainModule =
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href

if (isMainModule) {
  if (process.env.NODE_ENV === 'production') {
    console.error('ScamRoute seed data is disabled in production.')
    process.exitCode = 1
  } else {
    try {
      await connectDatabase()
      await seedDatabase()
      console.info('ScamRoute seed data is ready.')
    } catch (error) {
      console.error(`ScamRoute seeding failed (${error.name ?? 'Error'}).`)
      process.exitCode = 1
    } finally {
      await closeDatabase()
    }
  }
}
