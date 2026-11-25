import type { CollectionConfig } from 'payload'
import { isPublisher, isStaff } from './access'

export const Organisations: CollectionConfig = {
  slug: 'organisations',
  admin: { useAsTitle: 'name' },
  access: { create: isStaff, read: isStaff, update: isPublisher, delete: isPublisher },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'legacyId', type: 'number', unique: true, admin: { readOnly: true } }
  ]
}
