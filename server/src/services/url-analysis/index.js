import { config } from '../../config/env.js'
import {
  createGoogleSafeBrowsingProvider,
  createUrlReputationService,
  createVirusTotalProvider,
} from './url-reputation.service.js'

const providers = []
if (config.urlReputation.googleSafeBrowsingApiKey) {
  providers.push(
    createGoogleSafeBrowsingProvider({
      apiKey: config.urlReputation.googleSafeBrowsingApiKey,
      timeoutMs: config.urlReputation.timeoutMs,
    }),
  )
}
if (config.urlReputation.virusTotalApiKey) {
  providers.push(
    createVirusTotalProvider({
      apiKey: config.urlReputation.virusTotalApiKey,
      timeoutMs: config.urlReputation.timeoutMs,
    }),
  )
}

export const urlReputationService = createUrlReputationService({
  enabled: config.urlReputation.enabled,
  providers,
})

export {
  addReputationAssessment,
  analyzeUrlStructure,
  buildUrlRecommendations,
  urlAnalysisLimitations,
  URL_RULES_VERSION,
} from './url-analysis.service.js'
