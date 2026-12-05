// Strings for the cover app "Qen" (ቀን, "day"): an ordinary Ethiopian calendar with private notes.
// Nothing here mentions help, violence or Mewcha.
export const COVER = {
  en: {
    app: 'Qen', appSub: 'Ethiopian calendar', today: 'Today', calendar: 'Calendar', convert: 'Convert', notes: 'Notes',
    holiday: 'Holiday', fasting: 'Fasting day (Wed & Fri)', upcoming: 'Coming up', noHoliday: 'No holiday on this day.',
    inDays: (n) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`),
    gToE: 'Gregorian → Ethiopian', eToG: 'Ethiopian → Gregorian', day: 'Day', month: 'Month', year: 'Year',
    notesTitle: 'Private notes', notesLocked: 'Your notes are locked', enterPin: 'Enter your notes PIN',
    wrongPin: 'Incorrect PIN. Try again.', lock: 'Lock', addNote: 'Write a note…', add: 'Add', empty: 'No notes yet.',
    setupTitle: 'Keep your notes private', setupText: 'Your notes are locked with a PIN and backed up to your phone number.',
    phone: 'Phone number', pin: 'PIN', setup: 'Turn on private notes', lang: 'አማርኛ', del: 'Delete note',
    prev: 'Previous month', next: 'Next month',
  },
  am: {
    app: 'ቀን', appSub: 'የኢትዮጵያ ቀን መቁጠሪያ', today: 'ዛሬ', calendar: 'ቀን መቁጠሪያ', convert: 'ቀን ቀይር', notes: 'ማስታወሻ',
    holiday: 'በዓል', fasting: 'የጾም ቀን (ረቡዕ እና ዓርብ)', upcoming: 'የሚመጡ በዓላት', noHoliday: 'በዚህ ቀን በዓል የለም።',
    inDays: (n) => (n === 0 ? 'ዛሬ' : n === 1 ? 'ነገ' : `በ${n} ቀን`),
    gToE: 'ከፈረንጅ ወደ ኢትዮጵያ', eToG: 'ከኢትዮጵያ ወደ ፈረንጅ', day: 'ቀን', month: 'ወር', year: 'ዓመት',
    notesTitle: 'የግል ማስታወሻዎች', notesLocked: 'ማስታወሻዎችሽ ተቆልፈዋል', enterPin: 'የማስታወሻ ፒንሽን አስገቢ',
    wrongPin: 'የተሳሳተ ፒን። እንደገና ሞክሪ።', lock: 'ቆልፍ', addNote: 'ማስታወሻ ጻፊ…', add: 'ጨምሪ', empty: 'እስካሁን ማስታወሻ የለም።',
    setupTitle: 'ማስታወሻዎችሽን በሚስጥር ያዢ', setupText: 'ማስታወሻዎችሽ በፒን ይቆለፋሉ፣ በስልክ ቁጥርሽም ይቀመጣሉ።',
    phone: 'ስልክ ቁጥር', pin: 'ፒን', setup: 'የግል ማስታወሻ አብሪ', lang: 'English', del: 'ማስታወሻ ሰርዝ',
    prev: 'ያለፈው ወር', next: 'ቀጣዩ ወር',
  },
}
