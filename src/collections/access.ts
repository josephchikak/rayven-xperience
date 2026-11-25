import type { Access } from 'payload'

export const isPublisherUser = (user: unknown) =>
  typeof user === 'object' && user !== null && 'role' in user && user.role === 'publisher'

export const isStaff: Access = ({ req }) => Boolean(req.user)

export const isPublisher: Access = ({ req }) => isPublisherUser(req.user)
