import type { CollectionConfig } from 'payload'
import { isPublisherUser } from './access'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: { useAPIKey: true },
  admin: { useAsTitle: 'email' },
  access: {
    create: async ({ req }) => {
      if (isPublisherUser(req.user)) return true
      const result = await req.payload.count({ collection: 'users', overrideAccess: true })
      return result.totalDocs === 0
    },
    read: ({ req }) => {
      if (isPublisherUser(req.user)) return true
      return req.user ? { id: { equals: req.user.id } } : false
    },
    update: ({ req }) => {
      if (isPublisherUser(req.user)) return true
      return req.user ? { id: { equals: req.user.id } } : false
    },
    delete: ({ req }) => isPublisherUser(req.user)
  },
  hooks: {
    beforeChange: [async ({ data, operation, req }) => {
      if (operation !== 'create' || req.user) return data
      const result = await req.payload.count({ collection: 'users', overrideAccess: true })
      return result.totalDocs === 0 ? { ...data, role: 'publisher' } : data
    }]
  },
  fields: [
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'editor',
      options: ['editor', 'publisher'],
      access: { update: ({ req }) => isPublisherUser(req.user) }
    }
  ]
}
