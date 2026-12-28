import {
  createIncidentForOwner,
  findIncidentForOwner,
  findIncidentsForOwner,
  updateIncidentStatusForOwner,
} from '../repositories/incident.repository.js'
import { getIncidentGuidance } from '../services/incidents/incident-guidance.service.js'
import { ApiError } from '../utils/ApiError.js'

function serializeIncident(incident) {
  const analysis = incident.analysisId
  const analysisIsPopulated = analysis && typeof analysis === 'object' && analysis._id
  const analysisId = analysisIsPopulated
    ? analysis._id.toString()
    : String(incident.analysisId)
  const selectedGuidance = getIncidentGuidance(
    incident.exposureState,
    incident.language,
  )

  return {
    id: incident._id.toString(),
    analysisId,
    analysis: analysisIsPopulated
      ? {
          id: analysisId,
          inputType: analysis.inputType,
          category: analysis.category,
          riskLevel: analysis.riskLevel,
          riskScore: analysis.riskScore,
          assessment: analysis.assessment,
          createdAt: analysis.createdAt,
        }
      : null,
    exposureState: incident.exposureState,
    language: incident.language,
    status: incident.status,
    guidance: {
      title: selectedGuidance.title,
      steps: incident.responseChecklist.length
        ? incident.responseChecklist
        : selectedGuidance.steps,
    },
    createdAt: incident.createdAt,
    updatedAt: incident.updatedAt,
  }
}

export async function createIncident(req, res) {
  const guidance = getIncidentGuidance(
    req.body.exposureState,
    req.body.language,
  )
  const incident = await createIncidentForOwner(req.user._id, {
    ...req.body,
    responseChecklist: guidance.steps,
  })
  const populatedIncident = await findIncidentForOwner(
    incident._id,
    req.user._id,
  )
  res.status(201).json({ incident: serializeIncident(populatedIncident) })
}

export async function listIncidents(req, res) {
  const incidents = await findIncidentsForOwner(req.user._id)
  res.status(200).json({ incidents: incidents.map(serializeIncident) })
}

export async function getIncident(req, res) {
  const incident = await findIncidentForOwner(req.params.id, req.user._id)
  if (!incident) {
    throw new ApiError(404, 'NOT_FOUND', 'The requested incident was not found.')
  }
  res.status(200).json({ incident: serializeIncident(incident) })
}

export async function updateIncident(req, res) {
  const incident = await updateIncidentStatusForOwner(
    req.params.id,
    req.user._id,
    req.body.status,
  )
  if (!incident) {
    throw new ApiError(404, 'NOT_FOUND', 'The requested incident was not found.')
  }
  res.status(200).json({ incident: serializeIncident(incident) })
}
