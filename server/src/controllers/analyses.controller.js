import {
  findSavedAnalysesForOwner,
  findSavedAnalysisForOwner,
} from '../repositories/analysis.repository.js'
import { ApiError } from '../utils/ApiError.js'

function serializeAnalysis(analysis) {
  const data = analysis.toJSON()

  return {
    id: data._id.toString(),
    inputType: data.inputType,
    category: data.category,
    categories: data.categories,
    riskLevel: data.riskLevel,
    riskScore: data.riskScore,
    assessment: data.assessment,
    summary: data.explanation,
    indicators: data.indicators,
    evidence: data.evidence,
    uncertainty: data.uncertainty,
    safeNextSteps: data.recommendedActions,
    rulesVersion: data.rulesVersion,
    language: data.language,
    createdAt: data.createdAt,
  }
}

export async function listAnalyses(req, res) {
  const analyses = await findSavedAnalysesForOwner(req.user._id)
  res.status(200).json({
    analyses: analyses.map(serializeAnalysis),
  })
}

export async function getAnalysis(req, res) {
  const analysis = await findSavedAnalysisForOwner(req.params.id, req.user._id)
  if (!analysis) {
    throw new ApiError(404, 'NOT_FOUND', 'The requested analysis was not found.')
  }

  res.status(200).json({ analysis: serializeAnalysis(analysis) })
}
