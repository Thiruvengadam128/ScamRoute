import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { access, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import bcrypt from 'bcrypt'
import express from 'express'
import { MongoMemoryServer } from 'mongodb-memory-server'
import request from 'supertest'
import { errorHandler } from '../src/middleware/errorHandler.js'
import { requestId } from '../src/middleware/requestId.js'

let app
let mongoose
let connectDatabase
let closeDatabase
let seedDatabase
let mongoServer
let Analysis
let AuditLog
let Incident
let KnowledgeChunk
let KnowledgeDocument
let OfficialResource
let Report
let ScamPattern
let User
let createSavedAnalysis
let findSavedAnalysisForOwner
let findSavedAnalysesForOwner
let findIncidentForOwner
let createIncidentForOwner
let findEnabledOfficialResources
let tessdataDir

before(async () => {
  process.env.JWT_SECRET ??= randomBytes(32).toString('hex')
  process.env.AI_ENABLED = 'false'
  process.env.RAG_ENABLED = 'false'
  process.env.URL_REPUTATION_ENABLED = 'false'
  process.env.GOOGLE_SAFE_BROWSING_API_KEY = ''
  process.env.VIRUSTOTAL_API_KEY = ''
  mongoServer = await MongoMemoryServer.create({
    binary: { version: '7.0.14' },
  })
  process.env.MONGODB_URI = mongoServer.getUri('scamroute-test')

  mongoose = (await import('mongoose')).default
  const database = await import('../src/config/database.js')
  connectDatabase = database.connectDatabase
  closeDatabase = database.closeDatabase
  await connectDatabase()

  const models = await import('../src/models/index.js')
  ;({
    Analysis,
    AuditLog,
    Incident,
    KnowledgeChunk,
    KnowledgeDocument,
    OfficialResource,
    Report,
    ScamPattern,
    User,
  } = models)

  const analysisRepository = await import(
    '../src/repositories/analysis.repository.js'
  )
  createSavedAnalysis = analysisRepository.createSavedAnalysis
  findSavedAnalysisForOwner = analysisRepository.findSavedAnalysisForOwner
  findSavedAnalysesForOwner = analysisRepository.findSavedAnalysesForOwner

  const incidentRepository = await import(
    '../src/repositories/incident.repository.js'
  )
  createIncidentForOwner = incidentRepository.createIncidentForOwner
  findIncidentForOwner = incidentRepository.findIncidentForOwner

  const resourcesRepository = await import(
    '../src/repositories/officialResource.repository.js'
  )
  findEnabledOfficialResources =
    resourcesRepository.findEnabledOfficialResources

  seedDatabase = (await import('../src/scripts/seed.js')).seedDatabase
  app = (await import('../src/app.js')).default
  tessdataDir = (await import('../src/config/env.js')).config.ocr.tessdataDir

  await Promise.all(
    [
      Analysis,
      AuditLog,
      Incident,
      KnowledgeChunk,
      KnowledgeDocument,
      OfficialResource,
      Report,
      ScamPattern,
      User,
    ].map((model) => model.init()),
  )
})

after(async () => {
  if (closeDatabase) {
    await closeDatabase()
  }
  await mongoServer?.stop()
})

function analysisData(overrides = {}) {
  return {
    inputType: 'text',
    category: 'phishing',
    riskLevel: 'needs_verification',
    indicators: [
      {
        code: 'UNVERIFIED_LINK',
        label: 'Unverified link',
        reason: 'The destination has not been independently verified.',
      },
    ],
    evidence: [],
    explanation: 'Fictional test content requires independent verification.',
    uncertainty: ['The sender identity has not been verified.'],
    recommendedActions: ['Verify using an official channel.'],
    language: 'en',
    ...overrides,
  }
}

async function createTestUser(email) {
  return User.create({
    displayName: 'Fictional Test User',
    email,
  })
}

async function registerAndGetToken(email, name = 'Fictional Auth User') {
  const response = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'fictional-test-password',
  })

  assert.equal(response.status, 201)
  return { token: response.body.token, user: response.body.user }
}

test('connects to the isolated MongoDB test database', () => {
  assert.equal(mongoose.connection.readyState, 1)
  assert.equal(mongoose.connection.name, 'scamroute-test')
})

test('reports database connection failures without exposing the URI', async () => {
  const isolatedMongoose = new mongoose.Mongoose()

  try {
    await assert.rejects(
      connectDatabase(
        'mongodb://127.0.0.1:1/scamroute-test',
        isolatedMongoose,
        { serverSelectionTimeoutMS: 200 },
      ),
    )
    assert.equal(isolatedMongoose.connection.readyState, 0)
  } finally {
    await closeDatabase(isolatedMongoose)
  }
})

test('validates models and rejects plaintext passwords and credential-like content', async () => {
  const invalidUser = new User({
    displayName: 'Invalid User',
    email: 'not-an-email',
  })
  await assert.rejects(invalidUser.validate())

  assert.throws(
    () =>
      new User({
        displayName: 'Fictional User',
        email: 'user@example.invalid',
        password: 'plaintext-is-not-accepted',
      }),
  )

  const plaintextHash = new User({
    displayName: 'Fictional User',
    email: 'user@example.invalid',
    passwordHash: 'plaintext-is-not-a-hash',
  })
  await assert.rejects(plaintextHash.validate())

  const missingConsent = new Analysis(
    analysisData({ originalContent: 'A fictional message.' }),
  )
  await assert.rejects(missingConsent.validate())

  const optedInContent = new Analysis(
    analysisData({
      saveConsent: true,
      originalContent: 'A fictional request to verify account details.',
    }),
  )
  await optedInContent.validate()
  assert.equal(optedInContent.toJSON().originalContent, undefined)

  const containsOtp = new Analysis(
    analysisData({
      saveConsent: true,
      originalContent: 'Your OTP is 123456.',
    }),
  )
  await assert.rejects(containsOtp.validate())

  const containsPin = new Incident({
    ownerId: new mongoose.Types.ObjectId(),
    analysisId: new mongoose.Types.ObjectId(),
    exposureState: 'shared_otp_pin',
    userNotesRedacted: 'The fictional PIN is 1234.',
  })
  await assert.rejects(containsPin.validate())
})

test('validates official source URLs, chunk vectors, reports, patterns, and audit records', async () => {
  const invalidDocument = new KnowledgeDocument({
    title: 'Fictional test source',
    publisher: 'Fictional publisher',
    sourceUrl: 'javascript:alert(1)',
    jurisdiction: 'IN',
    language: 'en',
  })
  await assert.rejects(invalidDocument.validate())

  const invalidResource = new OfficialResource({
    title: 'Fictional resource',
    publisher: 'Fictional publisher',
    url: 'file:///private-data',
    jurisdiction: 'IN',
    resourceType: 'test',
  })
  await assert.rejects(invalidResource.validate())

  const invalidChunk = new KnowledgeChunk({
    documentId: new mongoose.Types.ObjectId(),
    chunkIndex: 0,
    text: 'Fictional public guidance.',
    embedding: [0.1, 0.2],
    embeddingModel: 'fictional-model',
    embeddingVersion: '1',
    embeddingDimensions: 1,
  })
  await assert.rejects(invalidChunk.validate())

  const invalidPattern = new ScamPattern({
    ruleId: 'INVALID_TEST_RULE',
    category: 'test',
    language: 'en',
    description: 'Fictional test rule.',
    matchConfig: [],
    severityBand: 'low',
    version: '1',
  })
  await assert.rejects(invalidPattern.validate())

  const sensitiveReport = new Report({
    rating: 'not_helpful',
    commentRedacted: 'Fictional OTP: 123456',
  })
  await assert.rejects(sensitiveReport.validate())

  const invalidAuditLog = new AuditLog({ targetType: 'analysis' })
  await assert.rejects(invalidAuditLog.validate())
})

test('analysis create and retrieval are scoped to the owning user', async () => {
  const owner = await createTestUser('analysis.owner@example.invalid')
  const otherUser = await createTestUser('analysis.other@example.invalid')
  const analysis = await createSavedAnalysis(owner._id, analysisData())

  const ownerResult = await findSavedAnalysisForOwner(analysis._id, owner._id)
  const otherUserResult = await findSavedAnalysisForOwner(
    analysis._id,
    otherUser._id,
  )

  assert.equal(ownerResult._id.toString(), analysis._id.toString())
  assert.equal(otherUserResult, null)
  assert.equal(analysis.ownerId.toString(), owner._id.toString())
  assert.throws(() => findSavedAnalysesForOwner(undefined), {
    code: 'INVALID_OWNER_ID',
  })
})

test('incident create and retrieval require the owner of its analysis', async () => {
  const owner = await createTestUser('incident.owner@example.invalid')
  const otherUser = await createTestUser('incident.other@example.invalid')
  const analysis = await createSavedAnalysis(owner._id, analysisData())
  const incident = await createIncidentForOwner(owner._id, {
    analysisId: analysis._id,
    exposureState: 'received_only',
    userNotesRedacted: 'Fictional test incident.',
  })

  assert.equal(
    (await findIncidentForOwner(incident._id, owner._id))._id.toString(),
    incident._id.toString(),
  )
  assert.equal(await findIncidentForOwner(incident._id, otherUser._id), null)
  await assert.rejects(
    createIncidentForOwner(otherUser._id, {
      analysisId: analysis._id,
      exposureState: 'received_only',
    }),
    { statusCode: 404 },
  )
})

test('duplicate email values are rejected by the unique index', async () => {
  await createTestUser('duplicate.user@example.invalid')

  await assert.rejects(
    createTestUser('DUPLICATE.USER@example.invalid'),
    (error) => error.code === 11000,
  )
})

test('registration hashes passwords and returns only the public user profile', async () => {
  const response = await request(app).post('/api/auth/register').send({
    name: 'Fictional Account User',
    email: 'Auth.User@Example.Invalid',
    password: 'fictional-test-password',
  })

  assert.equal(response.status, 201)
  assert.equal(response.body.user.name, 'Fictional Account User')
  assert.equal(response.body.user.email, 'auth.user@example.invalid')
  assert.equal(typeof response.body.token, 'string')
  assert.equal(response.body.user.passwordHash, undefined)
  assert.equal(response.body.user.tokenVersion, undefined)

  const savedUser = await User.findOne({
    email: 'auth.user@example.invalid',
  }).select('+passwordHash')
  assert.ok(savedUser.passwordHash)
  assert.notEqual(savedUser.passwordHash, 'fictional-test-password')
  assert.equal(
    await bcrypt.compare('fictional-test-password', savedUser.passwordHash),
    true,
  )
  assert.equal(JSON.stringify(response.body).includes(savedUser.passwordHash), false)
})

test('registration rejects duplicate emails and malformed input without leaking data', async () => {
  await registerAndGetToken('duplicate.auth@example.invalid')

  const duplicate = await request(app).post('/api/auth/register').send({
    name: 'Another Fictional User',
    email: 'DUPLICATE.AUTH@example.invalid',
    password: 'fictional-test-password',
  })
  assert.equal(duplicate.status, 409)
  assert.equal(duplicate.body.error.code, 'EMAIL_ALREADY_REGISTERED')
  assert.equal(JSON.stringify(duplicate.body).includes('fictional-test-password'), false)
  assert.equal(duplicate.body.token, undefined)

  for (const body of [
    { name: ' ', email: 'valid@example.invalid', password: 'fictional-test-password' },
    { name: 'User', email: 'invalid-email', password: 'fictional-test-password' },
    { name: 'User', email: 'valid@example.invalid', password: 'short' },
    { name: 'User', email: 'valid@example.invalid', password: 'é'.repeat(37) },
    { name: 'User', email: 'valid@example.invalid', password: 'fictional-test-password', role: 'platform_admin' },
  ]) {
    const invalid = await request(app).post('/api/auth/register').send(body)
    assert.equal(invalid.status, 400)
    assert.equal(invalid.body.error.code, 'VALIDATION_ERROR')
    assert.equal(JSON.stringify(invalid.body).includes(body.password), false)
  }
})

test('login accepts correct credentials and gives the same safe error for bad credentials', async () => {
  const credentials = {
    email: 'login.auth@example.invalid',
    password: 'fictional-test-password',
  }
  await registerAndGetToken(credentials.email)

  const validLogin = await request(app).post('/api/auth/login').send(credentials)
  assert.equal(validLogin.status, 200)
  assert.equal(typeof validLogin.body.token, 'string')
  assert.equal(validLogin.body.user.email, credentials.email)
  assert.equal(validLogin.body.user.passwordHash, undefined)

  const invalidPassword = await request(app)
    .post('/api/auth/login')
    .send({ ...credentials, password: 'incorrect-fictional-password' })
  const unknownEmail = await request(app)
    .post('/api/auth/login')
    .send({ ...credentials, email: 'unknown.auth@example.invalid' })

  assert.equal(invalidPassword.status, 401)
  assert.equal(unknownEmail.status, 401)
  assert.deepEqual(
    {
      code: invalidPassword.body.error.code,
      message: invalidPassword.body.error.message,
    },
    {
      code: unknownEmail.body.error.code,
      message: unknownEmail.body.error.message,
    },
  )
  assert.equal(JSON.stringify(invalidPassword.body).includes(credentials.password), false)
  assert.equal(invalidPassword.body.token, undefined)

  for (const body of [
    { email: 'not-an-email', password: 'fictional-test-password' },
    { email: credentials.email, password: 'é'.repeat(37) },
    { email: credentials.email, password: 'fictional-test-password', role: 'admin' },
  ]) {
    const invalidRequest = await request(app).post('/api/auth/login').send(body)
    assert.equal(invalidRequest.status, 400)
    assert.equal(invalidRequest.body.error.code, 'VALIDATION_ERROR')
    assert.equal(JSON.stringify(invalidRequest.body).includes(body.password), false)
  }
})

test('profile and private routes require a valid bearer token', async () => {
  const { token, user } = await registerAndGetToken('profile.auth@example.invalid')
  const unauthorizedResponses = await Promise.all([
    request(app).get('/api/auth/me'),
    request(app).get('/api/auth/me').set('Authorization', 'Bearer invalid-token'),
    request(app).get('/api/analyses'),
    request(app).post('/api/incidents'),
  ])
  assert.ok(unauthorizedResponses.every((response) => response.status === 401))
  assert.ok(
    unauthorizedResponses.every(
      (response) =>
        response.body.token === undefined &&
        !JSON.stringify(response.body).includes('password'),
    ),
  )

  const profile = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${token}`)
  assert.equal(profile.status, 200)
  assert.equal(profile.body.user.id, user.id)
  assert.equal(profile.body.user.email, 'profile.auth@example.invalid')
  assert.equal(profile.body.user.passwordHash, undefined)
  assert.equal(profile.body.user.tokenVersion, undefined)

  const privateHistory = await request(app)
    .get('/api/analyses')
    .set('Authorization', `Bearer ${token}`)
  assert.equal(privateHistory.status, 200)
  assert.deepEqual(privateHistory.body.analyses, [])
})

test('incident endpoints create localized guidance and enforce owner-scoped access', async () => {
  const { createAccessToken } = await import('../src/services/auth.service.js')
  const { default: incidentsRoutes } = await import(
    '../src/routes/incidents.routes.js'
  )
  const incidentApp = express()
  incidentApp.use(express.json({ limit: '16kb' }))
  incidentApp.use('/api/incidents', incidentsRoutes)
  incidentApp.use(errorHandler)
  const owner = await createTestUser('incident.api.owner@example.invalid')
  const otherAccount = await createTestUser('incident.api.other@example.invalid')
  const token = createAccessToken(owner)
  const otherToken = createAccessToken(otherAccount)
  const analysis = await createSavedAnalysis(owner._id, analysisData())
  const authorization = { Authorization: `Bearer ${token}` }

  const created = await request(incidentApp)
    .post('/api/incidents')
    .set(authorization)
    .send({
      analysisId: analysis._id.toString(),
      exposureState: 'transferred_money',
      language: 'ta',
    })
  assert.equal(created.status, 201)
  assert.equal(created.body.incident.analysisId, analysis._id.toString())
  assert.equal(created.body.incident.analysis.category, 'phishing')
  assert.equal(created.body.incident.status, 'open')
  assert.equal(created.body.incident.language, 'ta')
  assert.match(created.body.incident.guidance.title, /பணம்/u)
  assert.equal(created.body.incident.password, undefined)
  assert.equal(created.body.incident.userNotesRedacted, undefined)

  const listed = await request(incidentApp)
    .get('/api/incidents')
    .set(authorization)
  assert.equal(listed.status, 200)
  assert.deepEqual(
    listed.body.incidents.map(({ id }) => id),
    [created.body.incident.id],
  )

  const detail = await request(incidentApp)
    .get(`/api/incidents/${created.body.incident.id}`)
    .set(authorization)
  assert.equal(detail.status, 200)
  assert.equal(detail.body.incident.guidance.steps.length > 0, true)

  const updated = await request(incidentApp)
    .patch(`/api/incidents/${created.body.incident.id}`)
    .set(authorization)
    .send({ status: 'in_progress' })
  assert.equal(updated.status, 200)
  assert.equal(updated.body.incident.status, 'in_progress')
  assert.ok(updated.body.incident.updatedAt)

  const invalid = await request(incidentApp)
    .post('/api/incidents')
    .set(authorization)
    .send({
      analysisId: analysis._id.toString(),
      exposureState: 'shared_password',
      password: 'fictional-test-value',
    })
  assert.equal(invalid.status, 400)
  assert.equal(JSON.stringify(invalid.body).includes('fictional-test-value'), false)

  const otherAuthorization = {
    Authorization: `Bearer ${otherToken}`,
  }
  const hidden = await request(incidentApp)
    .get(`/api/incidents/${created.body.incident.id}`)
    .set(otherAuthorization)
  const deniedUpdate = await request(incidentApp)
    .patch(`/api/incidents/${created.body.incident.id}`)
    .set(otherAuthorization)
    .send({ status: 'resolved' })
  assert.equal(hidden.status, 404)
  assert.equal(deniedUpdate.status, 404)
  const otherHistory = await request(incidentApp)
    .get('/api/incidents')
    .set(otherAuthorization)
  assert.deepEqual(otherHistory.body.incidents, [])
})

test('logout revokes issued tokens and curator/admin endpoints enforce roles', async () => {
  const { token } = await registerAndGetToken('logout.auth@example.invalid')
  const authorization = { Authorization: `Bearer ${token}` }

  const logout = await request(app).post('/api/auth/logout').set(authorization)
  assert.equal(logout.status, 200)
  assert.equal(logout.body.message, 'Logged out successfully.')

  const revokedProfile = await request(app)
    .get('/api/auth/me')
    .set(authorization)
  assert.equal(revokedProfile.status, 401)

  const { token: userToken } = await registerAndGetToken(
    'role.auth@example.invalid',
  )
  const forbidden = await request(app)
    .get('/api/admin/overview')
    .set('Authorization', `Bearer ${userToken}`)
  assert.equal(forbidden.status, 403)

  const { token: curatorToken, user: curator } = await registerAndGetToken(
    'curator.auth@example.invalid',
  )
  await User.updateOne({ _id: curator.id }, { role: 'knowledge_curator' })
  const deniedOverview = await request(app)
    .get('/api/admin/overview')
    .set('Authorization', `Bearer ${curatorToken}`)
  assert.equal(deniedOverview.status, 403)
  const allowedKnowledgeRoute = await request(app)
    .post('/api/admin/knowledge')
    .set('Authorization', `Bearer ${curatorToken}`)
  assert.equal(allowedKnowledgeRoute.status, 400)
})

test('knowledge administration lists documents, validates imports, and restricts verification', async () => {
  const { token: userToken } = await registerAndGetToken(
    'knowledge.user@example.invalid',
  )
  const denied = await request(app)
    .get('/api/admin/knowledge')
    .set('Authorization', `Bearer ${userToken}`)
  assert.equal(denied.status, 403)

  const { token: curatorToken, user: curator } = await registerAndGetToken(
    'knowledge.curator@example.invalid',
  )
  await User.updateOne({ _id: curator.id }, { role: 'knowledge_curator' })
  const authorization = { Authorization: `Bearer ${curatorToken}` }

  const listed = await request(app)
    .get('/api/admin/knowledge')
    .set(authorization)
  assert.equal(listed.status, 200)
  assert.ok(Array.isArray(listed.body.documents))

  const unsafeSource = await request(app)
    .post('/api/admin/knowledge')
    .set(authorization)
    .field('title', 'Fictional source')
    .field('sourceUrl', 'http://127.0.0.1/private')
    .field('language', 'en')
    .attach('document', Buffer.from('Fictional public guidance.'), {
      filename: 'guide.txt',
      contentType: 'text/plain',
    })
  assert.equal(unsafeSource.status, 400)
  assert.equal(unsafeSource.body.error.code, 'VALIDATION_ERROR')

  const document = await KnowledgeDocument.create({
    title: 'Fictional curator test document',
    publisher: 'CERT-In',
    sourceUrl: 'https://www.cert-in.org.in/curator-test',
    jurisdiction: 'IN',
    language: 'en',
    status: 'processed',
    verificationStatus: 'unverified',
    fileType: 'txt',
    checksum: 'b'.repeat(64),
    curatorId: curator.id,
  })
  const verified = await request(app)
    .patch(`/api/admin/knowledge/${document.id}/verification`)
    .set(authorization)
    .send({ verificationStatus: 'verified' })
  assert.equal(verified.status, 200)
  assert.equal(verified.body.document.verificationStatus, 'verified')
  assert.ok(verified.body.document.lastVerifiedAt)

  const reindexWithoutChunks = await request(app)
    .post(`/api/admin/knowledge/${document.id}/reindex`)
    .set(authorization)
  assert.equal(reindexWithoutChunks.status, 422)
  assert.equal(reindexWithoutChunks.body.error.code, 'NO_KNOWLEDGE_CHUNKS')
})

test('local vector retrieval returns only verified document references from MongoDB', async () => {
  const verified = await KnowledgeDocument.create({
    title: 'Fictional verified retrieval guide',
    publisher: 'CERT-In',
    sourceUrl: 'https://www.cert-in.org.in/retrieval-test',
    jurisdiction: 'IN',
    language: 'en',
    status: 'processed',
    verificationStatus: 'verified',
    checksum: 'c'.repeat(64),
  })
  const unverified = await KnowledgeDocument.create({
    title: 'Fictional unverified retrieval guide',
    publisher: 'CERT-In',
    sourceUrl: 'https://www.cert-in.org.in/unverified-test',
    jurisdiction: 'IN',
    language: 'en',
    status: 'processed',
    verificationStatus: 'unverified',
    checksum: 'd'.repeat(64),
  })
  await KnowledgeChunk.create([
    {
      documentId: verified._id,
      chunkId: 'e'.repeat(64),
      chunkIndex: 0,
      text: 'Use verified official channels for guidance.',
      embedding: [1, 0],
      embeddingModel: 'bge-m3',
      embeddingVersion: 'ollama-api-embed-v1',
      embeddingDimensions: 2,
    },
    {
      documentId: unverified._id,
      chunkId: 'f'.repeat(64),
      chunkIndex: 0,
      text: 'Unreviewed source text.',
      embedding: [1, 0],
      embeddingModel: 'bge-m3',
      embeddingVersion: 'ollama-api-embed-v1',
      embeddingDimensions: 2,
    },
  ])
  const { createLocalVectorStore } = await import(
    '../src/services/rag/local-vector-store.js'
  )
  const store = createLocalVectorStore({ KnowledgeChunk })
  const matches = await store.search({
    queryEmbedding: [1, 0],
    model: 'bge-m3',
    topK: 4,
    threshold: 0.45,
  })

  assert.deepEqual(matches.map(({ documentId }) => documentId), [
    verified._id.toString(),
  ])
  assert.equal(matches[0].title, 'Fictional verified retrieval guide')
  assert.equal(matches[0].similarity, 1)
})

test('seed data is fictional, official-source-only, and idempotent', async () => {
  await seedDatabase()
  await seedDatabase()

  assert.equal(await ScamPattern.countDocuments(), 2)
  assert.equal(await OfficialResource.countDocuments(), 5)
  assert.equal(
    await User.countDocuments({ email: 'demo.user@example.invalid' }),
    1,
  )

  const resources = await findEnabledOfficialResources()
  const officialHosts = new Set([
    'www.cybercrime.gov.in',
    'www.cert-in.org.in',
    'www.rbi.org.in',
    'www.npci.org.in',
    'sancharsaathi.gov.in',
  ])
  assert.equal(resources.length, 5)
  assert.ok(resources.every((resource) => officialHosts.has(new URL(resource.url).hostname)))

  const demoAnalysis = await Analysis.findOne({
    redactedInputPreview: /^FICTIONAL DEMONSTRATION ONLY:/,
  })
  assert.ok(demoAnalysis)
  assert.equal(demoAnalysis.saveConsent, false)
  assert.equal(demoAnalysis.originalContent, undefined)
  assert.match(demoAnalysis.explanation, /fictional seed data/i)
})

test('GET /api/health reports the live database dependency', async () => {
  const response = await request(app).get('/api/health')

  assert.equal(response.status, 200)
  assert.deepEqual(Object.keys(response.body).sort(), [
    'apiVersion',
    'application',
    'dependencies',
    'status',
    'timestamp',
  ])
  assert.equal(response.body.status, 'ok')
  assert.equal(response.body.application, 'ScamRoute')
  assert.equal(response.body.apiVersion, 'v1')
  assert.equal(response.body.dependencies.mongodb, 'connected')
  assert.equal(Number.isNaN(Date.parse(response.body.timestamp)), false)
  assert.match(response.headers['x-request-id'], /^[0-9a-f-]{36}$/i)
})

test('AI status is safe to expose and disabled AI preserves rule-based analysis', async () => {
  const status = await request(app).get('/api/ai/status')
  assert.equal(status.status, 200)
  assert.deepEqual(status.body, {
    enabled: false,
    available: false,
    status: 'disabled',
  })
  assert.equal(JSON.stringify(status.body).includes('127.0.0.1'), false)
  assert.equal(JSON.stringify(status.body).includes('qwen2.5'), false)

  const response = await request(app).post('/api/analyze/text').send({
    text: 'Your bank account will be blocked unless KYC is updated today.',
    aiConsent: true,
  })
  assert.equal(response.status, 200)
  assert.equal(response.body.aiInterpretation.status, 'disabled')
  assert.equal(response.body.aiInterpretation.explanation, null)
  assert.equal(response.body.knowledgeBase.status, 'disabled')
  assert.deepEqual(response.body.knowledgeBase.sources, [])
  assert.ok(response.body.riskScore > 0)
  assert.ok(response.body.indicators.length > 0)
  assert.equal(
    response.body.combinedExplanation.ruleBased,
    response.body.summary,
  )
  assert.equal(response.body.combinedExplanation.aiGenerated, null)
})

test('unknown API routes return the standard 404 error shape', async () => {
  const response = await request(app).get('/api/not-a-real-route')

  assert.equal(response.status, 404)
  assert.equal(response.body.error.code, 'NOT_FOUND')
  assert.equal(response.body.error.requestId, response.headers['x-request-id'])
})

test('text analysis rejects missing, invalid, oversized, and unexpected data', async () => {
  const cases = [
    {},
    { text: 123 },
    { text: '   ' },
    { text: 'a'.repeat(6001) },
    { text: 'hello', password: 'not-accepted' },
  ]

  for (const body of cases) {
    const response = await request(app).post('/api/analyze/text').send(body)

    assert.equal(response.status, 400)
    assert.equal(response.body.error.code, 'VALIDATION_ERROR')
  }

  const malformed = await request(app)
    .post('/api/analyze/text')
    .set('Content-Type', 'application/json')
    .send('{"text":')
  assert.equal(malformed.status, 400)
  assert.equal(malformed.body.error.code, 'INVALID_JSON')
})

test('URL validation permits only valid HTTP and HTTPS URL strings', async () => {
  for (const url of [
    'javascript:alert(1)',
    'file:///etc/passwd',
    'not a URL',
    '',
    'ftp://example.com/file',
    `https://example.com/${'x'.repeat(2048)}`,
  ]) {
    const response = await request(app).post('/api/analyze/url').send({ url })

    assert.equal(response.status, 400)
    assert.equal(response.body.error.code, 'VALIDATION_ERROR')
  }

  const validResponse = await request(app)
    .post('/api/analyze/url')
    .send({
      url: 'https://example.com/account/login?token=fictional-private-token',
      language: 'en',
    })

  assert.equal(validResponse.status, 200)
  assert.equal(validResponse.body.analysisType, 'url')
  assert.equal(validResponse.body.verdict, 'suspicious_indicators_detected')
  assert.ok(validResponse.body.riskScore > 0)
  assert.ok(validResponse.body.indicators.some((item) => item.code === 'TERMS'))
  assert.equal(validResponse.body.reputation.status, 'not_requested')
  assert.equal(validResponse.body.knowledgeBase.status, 'disabled')
  assert.equal(validResponse.body.aiInterpretation.status, 'disabled')
  assert.equal(JSON.stringify(validResponse.body).includes('fictional-private-token'), false)

  for (const url of [
    'http://localhost:5000/api/health',
    'http://127.0.0.1/',
    'http://10.1.2.3/',
    'http://169.254.169.254/latest/meta-data/',
  ]) {
    const response = await request(app).post('/api/analyze/url').send({ url })
    assert.equal(response.status, 400)
    assert.equal(response.body.error.code, 'NON_PUBLIC_URL')
  }
})

test('URL analysis saving requires authentication and saved records remain owner-scoped', async () => {
  const body = {
    url: 'https://user:fictional-secret@example.com/reset/token/fictional-secret-value-123456?token=fictional-token',
    saveConsent: true,
  }
  const unauthenticated = await request(app)
    .post('/api/analyze/url')
    .send(body)
  assert.equal(unauthenticated.status, 401)

  const owner = await registerAndGetToken('url-analysis.owner@example.invalid')
  const saved = await request(app)
    .post('/api/analyze/url')
    .set('Authorization', `Bearer ${owner.token}`)
    .send(body)
  assert.equal(saved.status, 200)
  assert.equal(saved.body.saved, true)
  assert.equal(JSON.stringify(saved.body).includes('fictional-secret'), false)
  assert.equal(JSON.stringify(saved.body).includes('fictional-secret-value'), false)
  assert.equal(JSON.stringify(saved.body).includes('fictional-token'), false)

  const stored = await Analysis.findById(saved.body.analysisId)
  assert.equal(stored.inputType, 'url')
  assert.equal(
    stored.redactedInputPreview,
    'https://example.com/reset/token/[REDACTED]',
  )
  assert.equal(stored.originalContent, undefined)

  const ownerRead = await request(app)
    .get(`/api/analyses/${saved.body.analysisId}`)
    .set('Authorization', `Bearer ${owner.token}`)
  assert.equal(ownerRead.status, 200)
  assert.equal(ownerRead.body.analysis.inputType, 'url')

  const other = await registerAndGetToken('url-analysis.other@example.invalid')
  const otherRead = await request(app)
    .get(`/api/analyses/${saved.body.analysisId}`)
    .set('Authorization', `Bearer ${other.token}`)
  assert.equal(otherRead.status, 404)
})

test('saved-record routes require authentication before validating record IDs', async () => {
  const unauthorizedResponse = await request(app).get('/api/analyses/not-an-id')
  assert.equal(unauthorizedResponse.status, 401)

  const { token } = await registerAndGetToken('saved-record.auth@example.invalid')
  const invalidResponse = await request(app)
    .get('/api/analyses/not-an-id')
    .set('Authorization', `Bearer ${token}`)
  assert.equal(invalidResponse.status, 400)
  assert.equal(invalidResponse.body.error.code, 'VALIDATION_ERROR')

  const validResponse = await request(app).get(
    '/api/analyses/0123456789abcdef01234567',
  ).set('Authorization', `Bearer ${token}`)
  assert.equal(validResponse.status, 404)
  assert.equal(validResponse.body.error.code, 'NOT_FOUND')
})

test('text analysis returns explainable results and does not persist by default', async () => {
  const before = await Analysis.countDocuments()
  const response = await request(app).post('/api/analyze/text').send({
    text: 'Your bank account will be blocked unless KYC is updated today. Send your OTP 123456 using this shortened link https://bit.ly/example.',
    language: 'en',
  })

  assert.equal(response.status, 200)
  assert.equal(response.body.saved, false)
  assert.ok(response.body.riskScore >= 60)
  assert.equal(response.body.riskLevel, 'critical')
  assert.equal(response.body.assessment, 'high_risk')
  assert.ok(response.body.indicators.some((item) => item.code === 'CREDENTIAL_REQUEST'))
  assert.ok(
    response.body.indicators.every(
      (item) => item.reason && item.matchedEvidence.length > 0,
    ),
  )
  assert.ok(response.body.safeNextSteps.length > 0)
  assert.ok(response.body.uncertainty.length > 0)
  const serialized = JSON.stringify(response.body)
  assert.equal(serialized.includes('123456'), false)
  assert.equal(serialized.includes('https://bit.ly'), false)
  assert.equal(await Analysis.countDocuments(), before)
})

test('email input is identified in the analysis response', async () => {
  const response = await request(app).post('/api/analyze/text').send({
    text: 'Subject: Account notice. Review the message through the official app.',
    language: 'en',
    inputType: 'email',
  })

  assert.equal(response.status, 200)
  assert.equal(response.body.analysisType, 'email')
  assert.equal(response.body.saved, false)
})

test('text analysis reports harmless text as inconclusive, not genuine', async () => {
  const response = await request(app).post('/api/analyze/text').send({
    text: 'Your bank statement is available in the official mobile app.',
  })

  assert.equal(response.status, 200)
  assert.equal(response.body.riskScore, 0)
  assert.equal(response.body.riskLevel, 'low')
  assert.equal(response.body.assessment, 'inconclusive')
  assert.match(response.body.summary, /does not mean the message is genuine or safe/i)
})

test('saving analysis requires authentication and owner-scopes saved history', async () => {
  const before = await Analysis.countDocuments()
  const analysisInput = {
    text: 'Send your OTP 123456 to verify this account.',
    saveConsent: true,
  }

  const unauthorized = await request(app)
    .post('/api/analyze/text')
    .send(analysisInput)
  assert.equal(unauthorized.status, 401)
  assert.equal(await Analysis.countDocuments(), before)

  const { token: ownerToken, user: owner } = await registerAndGetToken(
    'analysis.save.owner@example.invalid',
  )
  const { token: otherToken } = await registerAndGetToken(
    'analysis.save.other@example.invalid',
  )
  const savedResponse = await request(app)
    .post('/api/analyze/text')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send(analysisInput)

  assert.equal(savedResponse.status, 200)
  assert.equal(savedResponse.body.saved, true)
  assert.ok(savedResponse.body.analysisId)
  assert.equal(savedResponse.body.originalContent, undefined)

  const savedDocument = await Analysis.findById(savedResponse.body.analysisId)
    .select('+originalContent')
  assert.equal(savedDocument.originalContent, undefined)
  assert.equal(savedDocument.saveConsent, true)
  assert.equal(savedDocument.redactedInputPreview.includes('123456'), false)
  assert.equal(savedDocument.ownerId.toString(), owner.id)

  const ownerList = await request(app)
    .get('/api/analyses')
    .set('Authorization', `Bearer ${ownerToken}`)
  assert.equal(ownerList.status, 200)
  assert.equal(ownerList.body.analyses.length, 1)
  assert.equal(ownerList.body.analyses[0].id, savedResponse.body.analysisId)

  const ownerDetail = await request(app)
    .get(`/api/analyses/${savedResponse.body.analysisId}`)
    .set('Authorization', `Bearer ${ownerToken}`)
  assert.equal(ownerDetail.status, 200)
  assert.equal(ownerDetail.body.analysis.assessment, 'high_risk')
  assert.equal(ownerDetail.body.analysis.originalContent, undefined)

  const otherDetail = await request(app)
    .get(`/api/analyses/${savedResponse.body.analysisId}`)
    .set('Authorization', `Bearer ${otherToken}`)
  assert.equal(otherDetail.status, 404)
  const otherList = await request(app)
    .get('/api/analyses')
    .set('Authorization', `Bearer ${otherToken}`)
  assert.deepEqual(otherList.body.analyses, [])
})

test('request bodies above the configured JSON limit return 413', async () => {
  const response = await request(app)
    .post('/api/analyze/text')
    .send({ text: 'x'.repeat(20_000) })

  assert.equal(response.status, 413)
  assert.equal(response.body.error.code, 'REQUEST_TOO_LARGE')
})

test('text analysis is rate limited independently', async () => {
  let successfulRequests = 0
  let limitedResponse
  for (let attempt = 0; attempt < 31; attempt += 1) {
    const response = await request(app)
      .post('/api/analyze/text')
      .send({ text: 'A routine message with no specific warning signs.' })
    if (response.status === 429) {
      limitedResponse = response
      break
    }
    assert.equal(response.status, 200)
    successfulRequests += 1
  }

  assert.ok(successfulRequests > 0)
  assert.equal(limitedResponse?.status, 429)
  const subsequentResponse = await request(app)
    .post('/api/analyze/text')
    .send({ text: 'A routine message with no specific warning signs.' })
  assert.equal(subsequentResponse.status, 429)
  assert.equal(subsequentResponse.body.error.code, 'RATE_LIMITED')
})

test('CORS allows the configured origin and rejects other browser origins', async () => {
  const allowedResponse = await request(app)
    .get('/api/health')
    .set('Origin', 'http://localhost:5173')
  assert.equal(allowedResponse.status, 200)
  assert.equal(
    allowedResponse.headers['access-control-allow-origin'],
    'http://localhost:5173',
  )

  const loopbackAliasResponse = await request(app)
    .options('/api/health')
    .set('Origin', 'http://127.0.0.1:5173')
    .set('Access-Control-Request-Method', 'GET')
  assert.equal(loopbackAliasResponse.status, 204)
  assert.equal(
    loopbackAliasResponse.headers['access-control-allow-origin'],
    'http://127.0.0.1:5173',
  )

  const deniedResponse = await request(app)
    .get('/api/health')
    .set('Origin', 'https://untrusted.example')
  assert.equal(deniedResponse.status, 403)
  assert.equal(deniedResponse.body.error.code, 'CORS_ORIGIN_DENIED')
})

test('central error handling hides unexpected error details', async () => {
  const errorTestApp = express()
  errorTestApp.use(requestId)
  errorTestApp.get('/failure', () => {
    throw new Error('private database credential')
  })
  errorTestApp.use(errorHandler)

  const response = await request(errorTestApp).get('/failure')

  assert.equal(response.status, 500)
  assert.equal(response.body.error.code, 'INTERNAL_SERVER_ERROR')
  assert.equal(response.body.error.message, 'An unexpected error occurred.')
  assert.equal(JSON.stringify(response.body).includes('private database credential'), false)
  assert.equal(JSON.stringify(response.body).includes('stack'), false)
})

test('health reports a degraded state when MongoDB is disconnected', async () => {
  await closeDatabase()

  const response = await request(app).get('/api/health')

  assert.equal(response.status, 503)
  assert.equal(response.body.status, 'degraded')
  assert.equal(response.body.dependencies.mongodb, 'disconnected')

  await connectDatabase()
})

function ndjsonParser(response, callback) {
  response.setEncoding('utf8')
  let body = ''
  response.on('data', (chunk) => {
    body += chunk
  })
  response.on('end', () => callback(null, body))
}

test('image OCR rejects invalid, oversized, unreadable and unsupported uploads', async () => {
  const invalidType = await request(app)
    .post('/api/analyze/image')
    .field('language', 'en')
    .attach('image', Buffer.from('MZ executable content'), {
      filename: 'image.png',
      contentType: 'image/png',
    })
  assert.equal(invalidType.status, 400)
  assert.equal(invalidType.body.error.code, 'INVALID_IMAGE_TYPE')

  const oversized = await request(app)
    .post('/api/analyze/image')
    .attach('image', Buffer.alloc(5 * 1024 * 1024 + 1), {
      filename: 'oversized.png',
      contentType: 'image/png',
    })
  assert.equal(oversized.status, 413)
  assert.equal(oversized.body.error.code, 'IMAGE_TOO_LARGE')

  const unsupportedLanguage = await request(app)
    .post('/api/analyze/image')
    .field('language', 'fr')
    .attach(
      'image',
      await readFile(new URL('./fixtures/ocr-english.png', import.meta.url)),
      { filename: 'english.png', contentType: 'image/png' },
    )
  assert.equal(unsupportedLanguage.status, 400)
  assert.equal(unsupportedLanguage.body.error.code, 'VALIDATION_ERROR')

  const unreadable = await request(app)
    .post('/api/analyze/image')
    .field('language', 'en')
    .attach(
      'image',
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      { filename: 'truncated.png', contentType: 'image/png' },
    )
    .buffer(true)
    .parse(ndjsonParser)
  assert.equal(unreadable.status, 400)
  assert.equal(JSON.parse(unreadable.body).error.code, 'UNREADABLE_IMAGE')
})

test('English and Tamil OCR uploads return editable extraction without saving images', async (t) => {
  try {
    await Promise.all(
      ['eng', 'tam'].map((language) =>
        access(join(tessdataDir, `${language}.traineddata`)),
      ),
    )
  } catch {
    t.skip('Run npm run download:ocr-data to enable live API OCR tests.')
    return
  }

  const before = await Analysis.countDocuments()
  for (const [language, filename, expected] of [
    ['en', 'ocr-english.png', /Your bank account needs review/u],
    ['ta', 'ocr-tamil.png', /வணக்கம்/u],
  ]) {
    const response = await request(app)
      .post('/api/analyze/image')
      .field('language', language)
      .attach('image', await readFile(new URL(`./fixtures/${filename}`, import.meta.url)), {
        filename,
        contentType: 'image/png',
      })
      .buffer(true)
      .parse(ndjsonParser)

    assert.equal(response.status, 200)
    assert.match(
      response.headers['content-type'],
      /application\/x-ndjson/u,
    )
    const events = response.body
      .split(/\r?\n/u)
      .filter(Boolean)
      .map((line) => JSON.parse(line))
    assert.ok(events.some((event) => event.type === 'progress'))
    const result = events.find((event) => event.type === 'result')?.data
    assert.ok(result)
    assert.match(result.extractedText, expected)
    assert.ok(result.confidence >= 50)
    assert.equal(result.image, undefined)
    assert.equal(JSON.stringify(result).includes('traineddata'), false)
  }
  assert.equal(await Analysis.countDocuments(), before)
})

test('OCR uploads have a stricter independent rate limit', async () => {
  let limitedResponse
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const response = await request(app).post('/api/analyze/image')
    if (response.status === 429) {
      limitedResponse = response
      break
    }
    assert.equal(response.status, 400)
  }

  assert.equal(limitedResponse?.status, 429)
  assert.equal(limitedResponse.body.error.code, 'RATE_LIMITED')
})
