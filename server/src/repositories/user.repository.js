import { User } from '../models/index.js'

export function findUserById(userId) {
  return User.findById(userId)
}
