import { Analysis } from '../models/index.js'
import { requireOwnerId } from './requireOwnerId.js'

export function createSavedAnalysis(ownerId, analysisData) {
  requireOwnerId(ownerId)
  return Analysis.create({
    ...analysisData,
    ownerId,
  })
}

export function findSavedAnalysisForOwner(analysisId, ownerId) {
  requireOwnerId(ownerId)
  return Analysis.findOne({ _id: analysisId, ownerId })
}

export function findSavedAnalysesForOwner(ownerId) {
  requireOwnerId(ownerId)
  return Analysis.find({ ownerId }).sort({ createdAt: -1 })
}
