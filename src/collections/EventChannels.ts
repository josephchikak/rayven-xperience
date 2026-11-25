import type { CollectionConfig } from 'payload'
import { isPublisher, isStaff } from './access'

export const EventChannels: CollectionConfig = {
  slug: 'event-channels',
  access: { create: isPublisher, read: isStaff, update: isPublisher, delete: isPublisher },
  fields: [
    { name: 'event', type: 'relationship', relationTo: 'events', required: true },
    { name: 'channel', type: 'relationship', relationTo: 'channels', required: true },
    { name: 'purpose', type: 'text' }
  ]
}
