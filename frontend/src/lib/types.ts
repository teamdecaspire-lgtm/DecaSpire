export type InquiryStatus = 'new' | 'contacted' | 'closed'

export interface SiteRequest {
  id: string
  name: string
  email: string
  phone: string | null
  projectName: string | null
  budget: string | null
  referenceUrl: string | null
  message: string
  referenceImages: string[]
  referrer: string | null
  fromPage: string | null
  source?: { key: string; name: string }
  status: InquiryStatus
  createdAt: string
}
