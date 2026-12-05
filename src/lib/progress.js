// Plain words for the survivor's case view, English and Amharic. Keys match server/src/progress.js.
// The Amharic needs review by a native speaker before real use.
export const TEXT = {
  en: {
    title: 'My case', updated: 'Last updated', nextTitle: 'What happens next', history: 'What has happened',
    stage: { received: 'Request received. Not reviewed yet.', review: 'A helper is working on your case.', arranging: 'Support is being arranged.', closed: 'This case is closed.' },
    next: {
      closed: 'You can ask for help again at any time.', your_decision: 'Your decision: a support service is suggested below.', info_needed: 'Your helper needs some information from you.',
      follow_up: 'Your helper needs to follow up with you about the next step.', stay_to_start: 'Your helper will confirm when the temporary stay starts.',
      confirm_next: 'Your helper is working on your next placement.', move: 'Your helper will arrange your move.', provider_reply: 'Waiting for the service to answer.',
      service: 'The service has accepted. Your helper will arrange the next step.', first_call: 'A helper will review it. No call is recorded yet.', unknown: 'No next step is recorded yet.',
    },
    shelterRef: { accepted: 'The shelter has agreed to receive you. Your arrival is not recorded yet.', completed: 'Your helper has recorded your arrival.' },
    infoNeeded: 'Information needed from you. Your helper will ask you in a safe call.',
    referrals: 'Support services', shared: 'This is what would be shared:', sharedNow: 'Shared with them:',
    consent: 'I agree: send it', decline: 'No, do not send', withdraw: 'Withdraw my consent', withdrawAsk: 'Press again to withdraw',
    ref: { proposed: 'Waiting for your decision', consent_declined: 'You said no. Nothing was shared.', sent: 'Sent. Not accepted yet.', accepted: 'Accepted by the service', completed: 'Service received', declined: 'The service could not take this', withdrawn: 'You withdrew your consent', cancelled: 'No longer suggested' },
    stayTitle: 'Temporary accommodation',
    stay: { arranging: 'Temporary accommodation is being arranged.', active: 'Your temporary accommodation is active.', transitioned: 'Your transition has been completed.', ended: 'Your temporary accommodation has ended.' },
    confirmed: 'Your next placement has been confirmed.', notConfirmed: 'Your next placement is not confirmed yet.', followUp: 'Your helper needs to follow up.',
    safePlace: 'Your helper has recorded a safe house for you.',
    money: 'Assistance', emergency: 'Emergency support approved', voucher: { waiting: 'Code not collected yet', collected: 'Collected', expired: 'Code expired. Ask your helper.' },
    recovery: { pending: 'Recovery request waiting for review', approved: 'Recovery request approved', rejected: 'Recovery request not approved' },
    askUpdate: 'Ask for an update', askSooner: 'I need help sooner',
    sent: { update: 'Your request for an update was sent. Not seen yet.', sooner: 'Your request for help sooner was sent. Not seen yet.' },
    seen: { update: 'Your helper has seen your request for an update.', sooner: 'Your helper has seen your request for help sooner.' },
    method: { wallet: 'Added to your assistance wallet', cash: 'Voucher code', mobile: 'Sent by mobile money' },
    notEmergency: 'This is not an emergency service. It may not be answered at once. If you are in danger now, go to a safe place or call emergency services if you can.',
    event: {
      request_received: 'Request received', contacted: 'A helper spoke with you', info_requested: 'Information requested from you', info_received: 'Your information was received',
      referral_proposed: 'Service suggested', referral_consented: 'You agreed; referral sent', referral_declined_by_you: 'You said no to a suggestion', referral_sent: 'Referral sent with your agreement',
      referral_accepted: 'Service accepted', referral_declined: 'Service could not take the referral', referral_completed: 'Service received', referral_withdrawn: 'You withdrew your consent', referral_cancelled: 'Suggestion cancelled', arrival_recorded: 'Arrival recorded',
      accommodation_arranging: 'Temporary accommodation being arranged', accommodation_active: 'Temporary accommodation active', accommodation_ended: 'Temporary accommodation ended', accommodation_transitioned: 'Transition completed',
      safe_place_recorded: 'Safe house recorded by your helper', emergency_approved: 'Emergency support approved', voucher_collected: 'Voucher collected',
      recovery_requested: 'You asked for recovery support', recovery_approved: 'Recovery support approved', recovery_rejected: 'Recovery support not approved',
      update_requested: 'You asked for an update', help_sooner: 'You asked for help sooner', request_seen: 'Your helper saw your request', training: 'Skills training', closed: 'Case closed',
    },
  },
  am: {
    title: 'የእኔ ጉዳይ', updated: 'መጨረሻ የተሻሻለው', nextTitle: 'ቀጥሎ ምን ይሆናል', history: 'እስካሁን የሆነው',
    stage: { received: 'ጥያቄሽ ደርሷል። ገና አልተገመገመም።', review: 'ረዳት ጉዳይሽን እየሠራበት ነው።', arranging: 'ድጋፍ እየተዘጋጀ ነው።', closed: 'ይህ ጉዳይ ተዘግቷል።' },
    next: {
      closed: 'በማንኛውም ጊዜ እንደገና እርዳታ መጠየቅ ትችያለሽ።', your_decision: 'የአንቺ ውሳኔ፦ ከታች የድጋፍ አገልግሎት ቀርቧል።', info_needed: 'ረዳትሽ ከአንቺ መረጃ ያስፈልገዋል።',
      follow_up: 'ረዳትሽ ስለ ቀጣዩ ደረጃ ሊያነጋግርሽ ይገባል።', stay_to_start: 'ጊዜያዊ ማረፊያው ሲጀምር ረዳትሽ ያረጋግጣል።',
      confirm_next: 'ረዳትሽ ቀጣዩን ማረፊያሽን እየሠራበት ነው።', move: 'ረዳትሽ ዝውውርሽን ያዘጋጃል።', provider_reply: 'የአገልግሎቱ መልስ እየተጠበቀ ነው።',
      service: 'አገልግሎቱ ተቀብሏል። ረዳትሽ ቀጣዩን ደረጃ ያዘጋጃል።', first_call: 'ረዳት ይገመግመዋል። እስካሁን የተመዘገበ ጥሪ የለም።', unknown: 'ቀጣይ ደረጃ ገና አልተመዘገበም።',
    },
    shelterRef: { accepted: 'መጠለያው ሊቀበልሽ ተስማምቷል። መድረስሽ ገና አልተመዘገበም።', completed: 'ረዳትሽ መድረስሽን መዝግቧል።' },
    infoNeeded: 'ከአንቺ መረጃ ያስፈልጋል። ረዳትሽ ደህንነቱ በተጠበቀ ጥሪ ይጠይቅሻል።',
    referrals: 'የድጋፍ አገልግሎቶች', shared: 'የሚጋራው ይህ ነው፦', sharedNow: 'የተጋራላቸው፦',
    consent: 'እስማማለሁ፤ ላኩት', decline: 'አይ፤ አትላኩ', withdraw: 'ስምምነቴን አነሳለሁ', withdrawAsk: 'ለማንሳት እንደገና ይጫኑ',
    ref: { proposed: 'ውሳኔሽን እየጠበቀ ነው', consent_declined: 'አልተስማማሽም። ምንም አልተጋራም።', sent: 'ተልኳል። ገና አልተቀበሉም።', accepted: 'አገልግሎቱ ተቀብሏል', completed: 'አገልግሎቱ ተሰጥቷል', declined: 'አገልግሎቱ መቀበል አልቻለም', withdrawn: 'ስምምነትሽን አንስተሻል', cancelled: 'ሐሳቡ ተሰርዟል' },
    stayTitle: 'ጊዜያዊ ማረፊያ',
    stay: { arranging: 'ጊዜያዊ ማረፊያ እየተዘጋጀ ነው።', active: 'ጊዜያዊ ማረፊያሽ ንቁ ነው።', transitioned: 'ዝውውርሽ ተጠናቋል።', ended: 'ጊዜያዊ ማረፊያሽ አብቅቷል።' },
    confirmed: 'ቀጣዩ ማረፊያሽ ተረጋግጧል።', notConfirmed: 'ቀጣዩ ማረፊያሽ ገና አልተረጋገጠም።', followUp: 'ረዳትሽ ሊከታተል ይገባል።',
    safePlace: 'ረዳትሽ ለአንቺ ደህንነቱ የተጠበቀ ቤት መዝግቧል።',
    money: 'ድጋፍ', emergency: 'የአስቸኳይ ድጋፍ ጸድቋል', voucher: { waiting: 'ኮዱ ገና አልተወሰደም', collected: 'ተወስዷል', expired: 'የኮዱ ጊዜ አልፏል። ረዳትሽን ጠይቂ።' },
    recovery: { pending: 'የማገገሚያ ጥያቄ ግምገማ እየጠበቀ ነው', approved: 'የማገገሚያ ጥያቄ ጸድቋል', rejected: 'የማገገሚያ ጥያቄ አልጸደቀም' },
    askUpdate: 'አዲስ መረጃ ጠይቂ', askSooner: 'ቶሎ እርዳታ እፈልጋለሁ',
    sent: { update: 'አዲስ መረጃ ጥያቄሽ ተልኳል። ገና አልታየም።', sooner: 'ቶሎ እርዳታ ጥያቄሽ ተልኳል። ገና አልታየም።' },
    seen: { update: 'ረዳትሽ የአዲስ መረጃ ጥያቄሽን አይቷል።', sooner: 'ረዳትሽ የቶሎ እርዳታ ጥያቄሽን አይቷል።' },
    method: { wallet: 'ወደ ድጋፍ ቦርሳሽ ገብቷል', cash: 'የቫውቸር ኮድ', mobile: 'በሞባይል ገንዘብ ተልኳል' },
    notEmergency: 'ይህ የአደጋ ጊዜ አገልግሎት አይደለም። ወዲያውኑ ላይመለስ ይችላል። አሁን አደጋ ላይ ከሆንሽ ከቻልሽ ወደ ደህና ቦታ ሂጂ ወይም የአደጋ ጊዜ አገልግሎት ደውዪ።',
    event: {
      request_received: 'ጥያቄ ደርሷል', contacted: 'ረዳት አነጋግሮሻል', info_requested: 'ከአንቺ መረጃ ተጠይቋል', info_received: 'መረጃሽ ደርሷል',
      referral_proposed: 'አገልግሎት ቀርቧል', referral_consented: 'ተስማምተሻል፤ ተልኳል', referral_declined_by_you: 'ሐሳቡን አልተቀበልሽም', referral_sent: 'በስምምነትሽ ተልኳል',
      referral_accepted: 'አገልግሎቱ ተቀብሏል', referral_declined: 'አገልግሎቱ መቀበል አልቻለም', referral_completed: 'አገልግሎቱ ተሰጥቷል', referral_withdrawn: 'ስምምነትሽን አንስተሻል', referral_cancelled: 'ሐሳቡ ተሰርዟል', arrival_recorded: 'መድረስ ተመዝግቧል',
      accommodation_arranging: 'ጊዜያዊ ማረፊያ እየተዘጋጀ ነው', accommodation_active: 'ጊዜያዊ ማረፊያ ንቁ ነው', accommodation_ended: 'ጊዜያዊ ማረፊያ አብቅቷል', accommodation_transitioned: 'ዝውውር ተጠናቋል',
      safe_place_recorded: 'ረዳትሽ ደህንነቱ የተጠበቀ ቤት መዝግቧል', emergency_approved: 'የአስቸኳይ ድጋፍ ጸድቋል', voucher_collected: 'ቫውቸሩ ተወስዷል',
      recovery_requested: 'የማገገሚያ ድጋፍ ጠይቀሻል', recovery_approved: 'የማገገሚያ ድጋፍ ጸድቋል', recovery_rejected: 'የማገገሚያ ድጋፍ አልጸደቀም',
      update_requested: 'አዲስ መረጃ ጠይቀሻል', help_sooner: 'ቶሎ እርዳታ ጠይቀሻል', request_seen: 'ረዳትሽ ጥያቄሽን አይቷል', training: 'የክህሎት ስልጠና', closed: 'ጉዳዩ ተዘግቷል',
    },
  },
}

// The temporary-accommodation sentences, in order. Pure, so it can be tested.
export function stayLines(accommodation, lang = 'en') {
  const t = TEXT[lang] ?? TEXT.en
  if (!accommodation) return []
  const { state, nextConfirmed } = accommodation
  const lines = [t.stay[state]]
  if (state !== 'transitioned') lines.push(nextConfirmed ? t.confirmed : t.notConfirmed)
  if (state === 'ended' && !nextConfirmed) lines.push(t.followUp)
  return lines
}

// Stored messages mostly repeat what the status, history and assistance sections already say (and one old
// one carries demo wording). Only these hold something found nowhere else. Newest first, as the API sends them.
export function helperMessages(messages) {
  const find = (pattern) => messages.find((m) => pattern.test(m.text.en))
  return {
    voucher: find(/\bcode \d{6}\b/),
    safePlace: find(/^A safe place is ready/),
    training: find(/^Next step: you are enrolled/),
  }
}

// History is worth showing only once something has happened after the request itself.
export const hasHistory = (timeline) => timeline.some((e) => e.kind !== 'request_received')
