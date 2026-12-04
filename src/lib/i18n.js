// Amharic / English strings for the woman's app.
// Inclusion: many users are more comfortable in Amharic.
export const STRINGS = {
  en: {
    goodMorning: 'Good day', available: 'Available balance', send: 'Send money', bills: 'Pay bills',
    airtime: 'Airtime', goals: 'Savings goals', recent: 'Recent activity', enterPin: 'Enter your PIN',
    wrongPin: 'Incorrect PIN. Try again.', personal: 'Personal', addMoney: 'Add money', goal: 'Goal',
    needHelp: 'I need help', myPath: 'My path', quickQ: 'A few quick questions', yes: 'Yes', no: 'No',
    safeTime: 'Best time for a call', morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening',
    sendSecret: 'Send privately', updates: 'Updates', back: 'Back', exit: 'Exit', logout: 'Log out',
    stepRequested: 'Request received', stepSupported: 'Emergency support', stepSheltered: 'Safe place',
    stepTraining: 'Training', stepIndependent: 'Job or business', amount: 'Amount (ETB)', save: 'Save',
    privacyNote: 'Your answers are encrypted on this phone. Only your helper can read them.',
    otherGoals: 'Your goals', noUpdates: 'No updates yet.', lang: 'አማርኛ',
    showBal: 'Show balance', hideBal: 'Hide balance', safetyPlan: 'Your safety plan', understood: 'I understand',
    planIntro: 'Read this once, when you are alone. You only need to remember one thing: your PIN backwards.',
    plan: [
      ['If someone forces you to open the phone', 'Type your PIN backwards (1234 → 4321). The app looks completely normal, and your helper is alerted silently.'],
      ['If you are too scared to remember any PIN', 'On the PIN screen, press and hold the bank logo for 3 seconds. Nothing changes on screen, but help is alerted.'],
      ['To leave this page fast', 'Tap empty space 3 times, shake the phone, or press Exit.'],
      ['We never call without your choice', 'Your helper calls only at the time you pick. An alert never makes your phone ring.'],
      ['In immediate danger', 'Call the police on 991.'],
    ],
  },
  am: {
    goodMorning: 'እንደምን ዋልሽ', available: 'ያለ ቀሪ ሂሳብ', send: 'ገንዘብ ላክ', bills: 'ክፍያዎች',
    airtime: 'የአየር ሰዓት', goals: 'የቁጠባ ግቦች', recent: 'የቅርብ ጊዜ እንቅስቃሴ', enterPin: 'ፒንዎን ያስገቡ',
    wrongPin: 'የተሳሳተ ፒን። እንደገና ይሞክሩ።', personal: 'የግል', addMoney: 'ገንዘብ ጨምሪ', goal: 'ግብ',
    needHelp: 'እርዳታ እፈልጋለሁ', myPath: 'የኔ መንገድ', quickQ: 'ጥቂት አጭር ጥያቄዎች', yes: 'አዎ', no: 'አይ',
    safeTime: 'ለመደወል አመቺ ሰዓት', morning: 'ጠዋት', afternoon: 'ከሰዓት', evening: 'ማታ',
    sendSecret: 'በሚስጥር ላኪ', updates: 'መልእክቶች', back: 'ተመለስ', exit: 'ውጣ', logout: 'ውጣ',
    stepRequested: 'ጥያቄ ደርሷል', stepSupported: 'አስቸኳይ ድጋፍ', stepSheltered: 'አስተማማኝ ማረፊያ',
    stepTraining: 'ስልጠና', stepIndependent: 'ሥራ ወይም ንግድ', amount: 'መጠን (ብር)', save: 'አስቀምጪ',
    privacyNote: 'መልሶችሽ በዚህ ስልክ ላይ ተመስጥረዋል። ማንበብ የሚችለው ረዳትሽ ብቻ ነው።',
    otherGoals: 'ግቦችሽ', noUpdates: 'እስካሁን መልእክት የለም።', lang: 'English',
    showBal: 'ሂሳብ አሳይ', hideBal: 'ሂሳብ ደብቅ', safetyPlan: 'የደህንነት እቅድሽ', understood: 'ገባኝ',
    planIntro: 'ብቻሽን ስትሆኚ አንድ ጊዜ አንብቢው። ማስታወስ ያለብሽ አንድ ነገር ብቻ ነው፦ ፒንሽን ከኋላ ወደ ፊት።',
    plan: [
      ['ስልኩን እንድትከፍቺ ከተገደድሽ', 'ፒንሽን ከኋላ ወደ ፊት አስገቢ (1234 → 4321)። መተግበሪያው መደበኛ ይመስላል፣ ረዳትሽ ግን በድብቅ ይነገረዋል።'],
      ['ፒን ለማስታወስ በጣም ከፈራሽ', 'በፒን ገጹ ላይ የባንኩን ምልክት ለ3 ሰከንድ ተጭነሽ ያዢ። በስክሪኑ ላይ ምንም አይቀየርም፣ ነገር ግን ለእርዳታ ማንቂያ ይላካል።'],
      ['ከዚህ ገጽ በፍጥነት ለመውጣት', 'ባዶ ቦታ ላይ 3 ጊዜ መታ አድርጊ፣ ስልኩን አነቃንቂ ወይም "ውጣ" የሚለውን ተጫኚ።'],
      ['ያለ ፈቃድሽ አንደውልም', 'ረዳትሽ የሚደውለው በመረጥሽው ሰዓት ብቻ ነው። ማንቂያ ስልክሽን አያስጮኽም።'],
      ['አፋጣኝ አደጋ ላይ ከሆንሽ', 'ለፖሊስ 991 ደውዪ።'],
    ],
  },
}

export const etb = (n) => `${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`
export const etb0 = (n) => `${Number(n).toLocaleString('en-US')} ETB`

export function timeAgo(ts) {
  const s = Math.max(1, Math.round((Date.now() - ts) / 1000))
  if (s < 60) return `${s}s ago`
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} h ago`
  return `${Math.round(h / 24)} d ago`
}

export const clock = (ts) => new Date(ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
