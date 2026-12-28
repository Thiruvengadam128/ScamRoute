import { ApiError } from '../utils/ApiError.js'
import { Analysis, Incident } from '../models/index.js'
import { requireOwnerId } from './requireOwnerId.js'

export async function createIncidentForOwner(ownerId, incidentData) {
  requireOwnerId(ownerId)

  const ownedAnalysis = await Analysis.exists({
    _id: incidentData.analysisId,
    ownerId,
  })

  if (!ownedAnalysis) {
    throw new ApiError(
      404,
      'ANALYSIS_NOT_FOUND',
      'No saved analysis was found for this user.',
    )
  }

  return Incident.create({
    ...incidentData,
    ownerId,
  })
}

export function findIncidentForOwner(incidentId, ownerId) {
  requireOwnerId(ownerId)
  return Incident.findOne({ _id: incidentId, ownerId }).populate({
    path: 'analysisId',
    select: 'inputType category riskLevel riskScore assessment createdAt',
  })
}

export function findIncidentsForOwner(ownerId) {
  requireOwnerId(ownerId)
  return Incident.find({ ownerId })
    .sort({ createdAt: -1 })
    .populate({
      path: 'analysisId',
      select: 'inputType category riskLevel riskScore assessment createdAt',
    })
}

export function updateIncidentStatusForOwner(incidentId, ownerId, status) {
  requireOwnerId(ownerId)
  return Incident.findOneAndUpdate(
    { _id: incidentId, ownerId },
    { $set: { status } },
    { returnDocument: 'after', runValidators: true },
  ).populate({
    path: 'analysisId',
    select: 'inputType category riskLevel riskScore assessment createdAt',
  })
}
