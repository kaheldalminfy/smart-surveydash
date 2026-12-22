/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'

export interface TemplateEntry {
  component: React.ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  to?: string
  displayName?: string
  previewData?: Record<string, any>
}

import { template as complaintNotification } from './complaint-notification.tsx'
import { template as facultyComplaintEvent } from './faculty-complaint-event.tsx'
import { template as systemAnnouncement } from './system-announcement.tsx'

export const TEMPLATES: Record<string, TemplateEntry> = {
  'complaint-notification': complaintNotification,
  'faculty-complaint-event': facultyComplaintEvent,
  'system-announcement': systemAnnouncement,
}
