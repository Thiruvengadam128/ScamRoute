import { aiService } from '../services/ai/ai.service.js'

export async function getAiStatus(req, res) {
  res.status(200).json(await aiService.getStatus())
}
