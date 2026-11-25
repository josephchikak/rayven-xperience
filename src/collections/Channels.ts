import type { Access, CollectionConfig } from 'payload'
import { isPublisher, isPublisherUser, isStaff } from './access'

export const canEditPrivateChannel: Access = ({ req }) => {
  if (isPublisherUser(req.user)) return true
  return req.user ? { visibility: { equals: 'private' } } : false
}

export const Channels: CollectionConfig = {
  slug: 'channels',
  admin: { useAsTitle: 'label', defaultColumns: ['organisation', 'label', 'visibility'] },
  access: {
    create: isStaff,
    read: isStaff,
    update: canEditPrivateChannel,
    delete: isPublisher
  },
  hooks: {
    beforeChange: [({ data, originalDoc, req }) => {
      const visibility = data.visibility ?? originalDoc?.visibility ?? 'private'
      if (visibility !== 'public') return data
      if (!isPublisherUser(req.user) && req.context?.legacyImport !== true) throw new Error('Only publishers can approve public channels')
      if (!(data.business ?? originalDoc?.business) || !(data.approvedBy ?? originalDoc?.approvedBy) || !(data.approvedAt ?? originalDoc?.approvedAt)) {
        throw new Error('Public channels need business approval and an approval date')
      }
      return data
    }]
  },
  fields: [
    { name: 'organisation', type: 'relationship', relationTo: 'organisations', required: true },
    { name: 'label', type: 'text', required: true },
    { name: 'value', type: 'text', required: true },
    { name: 'business', type: 'checkbox', defaultValue: false },
    { name: 'visibility', type: 'select', required: true, defaultValue: 'private', options: ['private', 'public'] },
    { name: 'approvedBy', type: 'text' },
    { name: 'approvedAt', type: 'date' },
    { name: 'legacyId', type: 'number', unique: true, admin: { readOnly: true } }
  ]
}
