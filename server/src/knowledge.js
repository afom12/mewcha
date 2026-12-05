// Approved information for the survivor help guide. The AI may ONLY answer from these
// entries and from the verified service directory, so it cannot invent legal or medical advice.
// Content should be reviewed by GBV service providers before any real pilot.
export const KNOWLEDGE = [
  {
    id: 'k-forms', keywords: ['violence', 'abuse', 'what is', 'normal', 'money', 'control', 'insult', 'ጥቃት', 'ማዋረድ', 'ገንዘብ', 'ዛቻ', 'ምንድን'],
    en: { title: 'What counts as violence?', text: 'Violence is not only hitting. Physical and sexual violence, threats and humiliation (emotional violence), controlling your money or stopping you from working (economic violence), FGM and child marriage, and harassment by phone or social media are all forms of violence. None of it is your fault.' },
    am: { title: 'ጥቃት ምንድን ነው?', text: 'ጥቃት መደብደብ ብቻ አይደለም። አካላዊና ጾታዊ ጥቃት፣ ዛቻና ማዋረድ (ስሜታዊ ጥቃት)፣ ገንዘብሽን መቆጣጠር ወይም ከሥራ መከልከል (ኢኮኖሚያዊ ጥቃት)፣ የሴት ልጅ ግርዛትና ያለዕድሜ ጋብቻ፣ እንዲሁም በስልክና በማኅበራዊ ሚዲያ የሚደርስ ትንኮሳ ሁሉ ጥቃት ናቸው። ያንቺ ጥፋት አይደለም።' },
  },
  {
    id: 'k-rights', keywords: ['right', 'law', 'legal', 'crime', 'illegal', 'court', 'መብት', 'ሕግ', 'ወንጀል', 'ፍርድ'],
    en: { title: 'Your rights', text: 'Under Ethiopia’s Criminal Code (2004), domestic violence, rape, abduction, early marriage and harmful traditional practices are crimes. The Constitution (Articles 34 and 35) guarantees women equal rights in marriage and family.' },
    am: { title: 'መብቶችሽ', text: 'በኢትዮጵያ የወንጀል ሕግ (2004) የቤት ውስጥ ጥቃት፣ አስገድዶ መድፈር፣ ጠለፋ፣ ያለዕድሜ ጋብቻና ጎጂ ልማዳዊ ድርጊቶች ወንጀል ናቸው። ሕገ መንግሥቱ (አንቀጽ 34 እና 35) ሴቶች በጋብቻና በቤተሰብ ውስጥ እኩል መብት እንዳላቸው ያረጋግጣል።' },
  },
  {
    id: 'k-noreport', keywords: ['police', 'report', 'must i', 'afraid', 'secret', 'confidential', 'ፖሊስ', 'ሪፖርት', 'ግዴታ', 'ሚስጥር', 'ፈራሁ'],
    en: { title: 'You can get help without going to the police', text: 'You do not have to report to the police to get medical care, counselling, a safe place or money support. Reporting is always your choice, and your helper will respect it.' },
    am: { title: 'ለፖሊስ ሳትናገሪም እርዳታ ማግኘት ትችያለሽ', text: 'የሕክምና፣ የምክር፣ የመጠለያና የገንዘብ ድጋፍ ለማግኘት ለፖሊስ ማመልከት ግዴታ አይደለም። ማመልከት ሁልጊዜ ያንቺ ምርጫ ነው፤ ረዳትሽም ምርጫሽን ያከብራል።' },
  },
  {
    id: 'k-onestop', keywords: ['one stop', 'one-stop', 'centre', 'center', 'where', 'help', 'hospital', 'ማዕከል', 'የት', 'እርዳታ'],
    en: { title: 'One-Stop Centres', text: 'A One-Stop Centre gives medical care, psychosocial support, police and legal support in one place, so you do not have to travel to many offices or repeat your story.' },
    am: { title: 'የአንድ ማዕከል አገልግሎት (One-Stop Centre)', text: 'በአንድ ቦታ የሕክምና፣ የሥነ-ልቦና ድጋፍ፣ የፖሊስና የሕግ አገልግሎት ይሰጣል። ብዙ ቦታ መሄድና ታሪክሽን ደጋግመሽ መናገር አያስፈልግሽም።' },
  },
  {
    id: 'k-legal', keywords: ['lawyer', 'divorce', 'custody', 'children', 'protection', 'free', 'ጠበቃ', 'ፍቺ', 'ልጆች', 'አሳዳጊ', 'ነፃ'],
    en: { title: 'Free legal aid', text: 'Free legal aid providers can advise you on protection, divorce, custody of your children and how to bring a case, if you choose to.' },
    am: { title: 'ነፃ የሕግ ድጋፍ', text: 'ነፃ የሕግ ድጋፍ ሰጪዎች ስለ ጥበቃ፣ ፍቺ፣ የልጆች አሳዳጊነትና ክስ ስለማቅረብ (ከፈለግሽ) ምክር ይሰጣሉ።' },
  },
  {
    id: 'k-health', keywords: ['rape', 'sexual', 'pregnant', 'hiv', 'doctor', 'injury', 'hurt', 'medical', 'clinic', 'ተደፈርኩ', 'ጾታዊ', 'እርግዝና', 'ኤችአይቪ', 'ሐኪም', 'ቁስል', 'ሕክምና'],
    en: { title: 'Medical care after sexual violence', text: 'Go to a health facility as soon as you can. Emergency contraception and HIV prevention medicine work best when taken as early as possible, ideally within 72 hours. Health staff can also treat injuries and record them if you later want to take legal action.' },
    am: { title: 'ከጾታዊ ጥቃት በኋላ ሕክምና', text: 'በተቻለ ፍጥነት ወደ ጤና ተቋም ሂጂ። የድንገተኛ ጊዜ የእርግዝና መከላከያና የኤችአይቪ መከላከያ መድኃኒት በተቻለ ፍጥነት፣ በተለይም በ72 ሰዓት ውስጥ ሲወሰዱ ውጤታማ ናቸው። ጉዳትሽንም ያክማሉ፤ ወደፊት ክስ ለማቅረብ ከፈለግሽ ይመዘግባሉ።' },
  },
  {
    id: 'k-money', keywords: ['money', 'cash', 'account', 'no account', 'pay', 'rent', 'food', 'school', 'business', 'wallet', 'recovery', 'ገንዘብ', 'ሂሳብ', 'ኪራይ', 'ምግብ', 'ብር', 'ንግድ', 'ቦርሳ'],
    en: { title: 'Emergency and recovery support', text: 'Your helper can approve emergency support, and later recovery support for things like rent, school costs or a small business. It appears in your assistance wallet. Without a phone or account, you can collect it at a partner service point with a one-time 6-digit code.' },
    am: { title: 'የአስቸኳይና የማገገሚያ ድጋፍ', text: 'ረዳትሽ የአስቸኳይ ድጋፍ፣ በኋላም ለቤት ኪራይ፣ ለትምህርት ቤት ወጪ ወይም ለአነስተኛ ንግድ የማገገሚያ ድጋፍ ማፅደቅ ይችላል። ድጋፉ በድጋፍ ቦርሳሽ ውስጥ ይታያል። ስልክ ወይም ሂሳብ ከሌለሽ በአንድ ጊዜ በሚያገለግል ባለ 6 አሃዝ ኮድ በአጋር አገልግሎት መስጫ ቦታ መውሰድ ትችያለሽ።' },
  },
  {
    id: 'k-danger', keywords: ['danger', 'now', 'kill', 'emergency', 'urgent', 'scared', 'tonight', 'አደጋ', 'አሁን', 'ሊገድለኝ', 'አስቸኳይ', 'ፈራሁ'],
    en: { title: 'If you are in danger now', text: 'Call the police on 991, or the free national GBV helpline 7711. If you are forced to open your phone, type your PIN backwards: your helper is alerted silently. If you cannot remember any PIN, hold the app icon at the top for 3 seconds.' },
    am: { title: 'አሁን አደጋ ላይ ከሆንሽ', text: 'ለፖሊስ 991 ወይም ለነጻው ብሔራዊ የጾታዊ ጥቃት የእርዳታ መስመር 7711 ደውዪ። ስልኩን እንድትከፍቺ ከተገደድሽ ፒንሽን ከኋላ ወደ ፊት አስገቢ፤ ረዳትሽ በድብቅ ይነገረዋል። ምንም ፒን ማስታወስ ካልቻልሽ በፒን ገጹ ላይ ምልክቱን ለ3 ሰከንድ ተጭነሽ ያዢ።' },
  },
  {
    id: 'k-online', keywords: ['online', 'photo', 'picture', 'facebook', 'telegram', 'tiktok', 'blackmail', 'harass', 'message', 'ፎቶ', 'ምስል', 'ቴሌግራም', 'ፌስቡክ', 'ማስፈራራት', 'መልእክት'],
    en: { title: 'Online abuse', text: 'Do not delete the messages. Take screenshots that show the date and time, report the account to the platform, and ask legal aid for advice. Sharing intimate images without consent is abuse, and it is never your fault.' },
    am: { title: 'በኢንተርኔት የሚደርስ ጥቃት', text: 'መልእክቶቹን አታጥፊ። ቀንና ሰዓቱ የሚታይበት ስክሪንሾት አንሺ፣ አካውንቱን ለመተግበሪያው ሪፖርት አድርጊ፣ የሕግ ድጋፍ ሰጪዎችን አማክሪ። የግል ፎቶን ያለፈቃድ ማሰራጨት ጥቃት ነው፤ ያንቺ ጥፋት አይደለም።' },
  },
]

const SERVICE_WORDS = {
  one_stop: ['one stop', 'centre', 'center', 'hospital', 'ማዕከል'],
  legal: ['lawyer', 'legal', 'law', 'divorce', 'custody', 'court', 'ጠበቃ', 'ሕግ', 'ፍቺ'],
  psychosocial: ['counsel', 'talk', 'sad', 'stress', 'mental', 'feel', 'ምክር', 'ጭንቀት', 'ስሜት'],
  health: ['doctor', 'injury', 'hurt', 'medical', 'clinic', 'pregnant', 'hiv', 'ሐኪም', 'ሕክምና', 'ቁስል'],
  livelihood: ['job', 'work', 'training', 'skill', 'income', 'ሥራ', 'ስልጠና', 'ገቢ'],
}

const norm = (s) => s.toLowerCase().normalize('NFC')

export function retrieve(question, services, k = 3) {
  const q = norm(question)
  const scored = KNOWLEDGE.map((item) => ({ item, score: item.keywords.reduce((s, w) => s + (q.includes(norm(w)) ? 1 : 0), 0) }))
    .filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, k).map((x) => x.item)
  const svc = services
    .filter((s) => s.verified && s.type !== 'shelter' && (SERVICE_WORDS[s.type] ?? []).some((w) => q.includes(norm(w))))
    .slice(0, 2)
  return { items: scored.length ? scored : [KNOWLEDGE.find((x) => x.id === 'k-onestop'), KNOWLEDGE.find((x) => x.id === 'k-noreport')], services: svc }
}
