import type { CollectionConfig } from 'payload'
import { isStaff, isPublisher } from './access'

export const Events: CollectionConfig = {
  slug: 'events',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'slug', 'updatedAt'] },
  access: {
    create: isStaff,
    read: isStaff,
    update: isStaff,
    delete: isPublisher
  },
  fields: [
    { name: 'slug', type: 'text', required: true, unique: true, index: true },
    { name: 'name', type: 'text', required: true },
    { name: 'legacyId', type: 'number', unique: true, admin: { readOnly: true } }
  ]
}
