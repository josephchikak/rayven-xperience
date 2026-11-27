import type { CollectionConfig } from 'payload'
import { isDate, safeHttpsUrl } from '../lib/dates'
import { isPublisher, isStaff } from './access'

export const isDay = isDate

export const Occurrences: CollectionConfig = {
  slug: 'occurrences',
  admin: { useAsTitle: 'description', defaultColumns: ['event', 'city', 'startDay', 'endDay'] },
  access: {
    create: isStaff,
    read: isStaff,
    update: isStaff,
    delete: isPublisher
  },
  hooks: {
    beforeValidate: [({ data, originalDoc }) => {
      if (!data) return data
      const startDay = data.startDay ?? originalDoc?.startDay
      const endDay = data.endDay ?? originalDoc?.endDay
      if (startDay && endDay && endDay < startDay) throw new Error('End day must be on or after start day')
      return data
    }]
  },
  fields: [
    { name: 'event', type: 'relationship', relationTo: 'events', required: true, index: true },
    {
      name: 'city',
      type: 'select',
      required: true,
      defaultValue: 'abuja',
      options: [
        { label: 'Abuja', value: 'abuja' },
        { label: 'Lagos', value: 'lagos' }
      ],
      index: true
    },
    {
      name: 'evidence',
      type: 'select',
      options: [
        { label: 'Organiser / tickets', value: 'organiser' },
        { label: 'Reported listing', value: 'reported' },
        { label: 'Unverified', value: 'unverified' },
        { label: 'Date corrected', value: 'corrected' },
        { label: 'Status conflict', value: 'conflict' }
      ]
    },
    { name: 'seedKey', type: 'text', unique: true, admin: { readOnly: true } },
    { name: 'legacyId', type: 'number', unique: true, admin: { readOnly: true } },
    { name: 'startDay', type: 'text', required: true, validate: (value: unknown) => typeof value === 'string' && isDay(value) || 'Use YYYY-MM-DD' },
    { name: 'endDay', type: 'text', required: true, validate: (value: unknown) => typeof value === 'string' && isDay(value) || 'Use YYYY-MM-DD' },
    { name: 'description', type: 'textarea', required: true },
    { name: 'details', type: 'textarea', required: true },
    { name: 'category', type: 'text', required: true },
    { name: 'source', type: 'text' },
    { name: 'flyerUrl', type: 'text', validate: (value: unknown) => !value || typeof value === 'string' && !!safeHttpsUrl(value) || 'Use a valid HTTPS URL' },
  ]
}
