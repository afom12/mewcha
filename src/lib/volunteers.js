// Labels shared by the volunteer application page and the admin review screen.
export const CATEGORY_LABEL = {
  translator: 'Language translator',
  digital_literacy: 'Digital literacy trainer',
  career_mentor: 'Career mentor',
  skills_trainer: 'Skills-development trainer',
  job_readiness: 'Employment-readiness mentor',
  awareness: 'Fundraising and awareness',
  admin_support: 'Admin support for partner organisations',
}
export const LANGUAGE_LABEL = { am: 'Amharic', om: 'Afaan Oromoo', ti: 'Tigrinya', en: 'English', so: 'Somali' }
export const AVAILABILITY_LABEL = { weekday_day: 'Weekdays, daytime', weekday_evening: 'Weekday evenings', weekend: 'Weekends', flexible: 'Flexible' }
export const STATUS_LABEL = {
  applied: 'New application', under_review: 'Under review', verified: 'Verified', trained: 'Trained',
  approved: 'Approved', rejected: 'Not accepted', suspended: 'Suspended',
}
export const STATUS_TONE = {
  applied: 'bg-gold-100 text-gold-600', under_review: 'bg-sand-200 text-ink', verified: 'bg-forest-100 text-forest-700',
  trained: 'bg-forest-100 text-forest-700', approved: 'bg-forest-700 text-white', rejected: 'bg-sand-200 text-muted', suspended: 'bg-danger-100 text-danger-700',
}
export const CONTACT_LABEL = { no_contact: 'No contact with survivors (remote)', supervised_group: 'Group session at the organisation, staff present' }
