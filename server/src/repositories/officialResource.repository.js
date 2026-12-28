import { OfficialResource } from '../models/index.js'

export function findEnabledOfficialResources(resourceType) {
  const filter = { enabled: true }

  if (resourceType) {
    filter.resourceType = resourceType
  }

  return OfficialResource.find(filter).sort({ resourceType: 1, title: 1 })
}
