// Labels shared by the temporary host application, the admin review screen and the caseworker panel.
export const ACCOMMODATION_LABEL = { private_room: 'Private room in the home', separate_unit: 'Separate unit with its own entrance', shared_room: 'Shared room' }
export const AVAILABILITY_LABEL = { immediate: 'Immediately, including nights', within_24h: 'Within 24 hours', by_arrangement: 'By prior arrangement' }
export const STATUS_LABEL = {
  pending: 'Pending', under_review: 'Under review', verification_required: 'Verification required', training_required: 'Training required',
  approved: 'Approved', rejected: 'Not accepted', suspended: 'Suspended',
}
export const STATUS_TONE = {
  pending: 'bg-gold-100 text-gold-600', under_review: 'bg-sand-200 text-ink', verification_required: 'bg-gold-100 text-gold-600',
  training_required: 'bg-forest-100 text-forest-700', approved: 'bg-forest-700 text-white', rejected: 'bg-sand-200 text-muted', suspended: 'bg-danger-100 text-danger-700',
}
