import { india, minutes, type OpenState } from "./rules.ts";
import { BUSINESS, BY_TRADE } from "./say-trades.ts";
import type { Lang, Slot, TradeId } from "./types.ts";

/** Every fixed word on a site, in its three languages. Written for clinics; say-trades.ts holds what other kinds say instead. */
export const SAY = {
  timings: ["Timings", "वेळा", "समय"], services: ["What we help with", "आम्ही कशासाठी मदत करतो", "हम किन बातों में मदद करते हैं"], rates: ["Rate list", "दरपत्रक", "दर सूची"], doctors: ["Doctors", "डॉक्टर", "डॉक्टर"], doctor: ["Your doctor", "तुमचे डॉक्टर", "आपके डॉक्टर"], find: ["Find us", "पत्ता", "पता"],
  call: ["Call", "कॉल करा", "कॉल करें"], whatsapp: ["WhatsApp", "WhatsApp", "WhatsApp"], ask: ["Ask for a time", "वेळ मागा", "समय माँगें"], map: ["Open in Google Maps", "Google Maps मध्ये उघडा", "Google Maps में खोलें"],
  closed: ["Closed", "बंद", "बंद"], today: ["Today", "आज", "आज"], askLead: ["Pick a day and a time. The clinic will call you to confirm.", "दिवस आणि वेळ निवडा. क्लिनिक तुम्हाला फोन करून निश्चित करेल.", "दिन और समय चुनें। क्लिनिक आपको फ़ोन करके पक्का करेगा।"],
  day: ["Day", "दिवस", "दिन"], time: ["Time", "वेळ", "समय"], yourName: ["Patient's name", "रुग्णाचे नाव", "मरीज़ का नाम"], yourPhone: ["Mobile number", "मोबाइल नंबर", "मोबाइल नंबर"], send: ["Send request", "विनंती पाठवा", "अनुरोध भेजें"], sending: ["Sending", "पाठवत आहे", "भेज रहे हैं"],
  sentTitle: ["Your request has reached the clinic", "तुमची विनंती क्लिनिकपर्यंत पोहोचली", "आपका अनुरोध क्लिनिक तक पहुँच गया"], sentText: ["They will call you to confirm. This isn't a confirmed booking yet.", "ते फोन करून निश्चित करतील. ही अजून पक्की वेळ नाही.", "वे फ़ोन करके पक्का करेंगे। यह अभी पक्की बुकिंग नहीं है।"], another: ["Ask for another time", "दुसरी वेळ मागा", "दूसरा समय माँगें"],
  noHealth: ["Your name and number are for this clinic only. Please tell the doctor about your health in person or on the phone, not here.", "तुमचे नाव आणि नंबर फक्त या क्लिनिकला मिळतात. आजाराबद्दल येथे लिहू नका, डॉक्टरांशी प्रत्यक्ष किंवा फोनवर बोला.", "आपका नाम और नंबर सिर्फ़ इस क्लिनिक को मिलते हैं। बीमारी के बारे में यहाँ न लिखें, डॉक्टर से मिलकर या फ़ोन पर बताएँ।"],
  fix: ["Please enter the name and a 10-digit mobile number.", "कृपया नाव आणि 10 अंकी मोबाइल नंबर लिहा.", "कृपया नाम और 10 अंकों का मोबाइल नंबर लिखें।"], failed: ["This didn't go through. Please call the clinic instead.", "विनंती पोहोचली नाही. कृपया क्लिनिकला फोन करा.", "अनुरोध नहीं पहुँचा। कृपया क्लिनिक को फ़ोन करें।"], draftAsk: ["This is a preview, so nothing was sent.", "हे पूर्वदृश्य आहे, काहीही पाठवले नाही.", "यह पूर्वावलोकन है, कुछ भेजा नहीं गया।"],
  bill: ["You can ask for an itemised bill.", "तुम्ही तपशीलवार बिल मागू शकता.", "आप मदवार बिल माँग सकते हैं।"], asOn: ["Rates as on", "दर दिनांक", "दरें दिनांक"], from: ["from", "पासून", "से शुरू"], free: ["Free", "मोफत", "मुफ़्त"], search: ["Find a rate", "दर शोधा", "दर खोजें"], none: ["Nothing by that name. Please call and ask.", "या नावाने काही सापडले नाही. कृपया फोन करून विचारा.", "इस नाम से कुछ नहीं मिला। कृपया फ़ोन करके पूछें।"], print: ["Print this list", "ही यादी छापा", "यह सूची छापें"], onAsk: ["Ask us", "विचारा", "पूछें"],
  reg: ["Reg. no.", "नोंदणी क्र.", "पंजीकरण सं."], clinicReg: ["Clinic registration", "क्लिनिक नोंदणी", "क्लिनिक पंजीकरण"], emergency: ["In an emergency, call 108 or go to the nearest hospital.", "आपत्कालीन स्थितीत 108 वर फोन करा किंवा जवळच्या रुग्णालयात जा.", "इमरजेंसी में 108 पर कॉल करें या नज़दीकी अस्पताल जाएँ।"],
  privacy: ["Privacy", "गोपनीयता", "गोपनीयता"], privacyText: ["When you ask for a time, this clinic receives your name, mobile number, day and time, and uses them only to answer you. If you choose WhatsApp, Proveo sends the clinic's answer to you through WhatsApp, which is run by Meta. Your request is deleted after 90 days. You can ask the clinic to show, correct or delete them sooner. This site has no ads and doesn't track you.", "वेळ मागताना तुमचे नाव, मोबाइल नंबर, दिवस आणि वेळ या क्लिनिकला मिळते. त्यांचा उपयोग फक्त तुम्हाला उत्तर देण्यासाठी होतो. तुम्ही WhatsApp निवडल्यास Proveo क्लिनिकचे उत्तर Meta च्या WhatsApp द्वारे पाठवते. 90 दिवसांनी ती माहिती काढून टाकली जाते. ती पाहण्यास, दुरुस्त करण्यास किंवा लवकर काढून टाकण्यास तुम्ही क्लिनिकला सांगू शकता. या साइटवर जाहिराती नाहीत आणि तुमचा माग ठेवला जात नाही.", "समय माँगते समय आपका नाम, मोबाइल नंबर, दिन और समय इस क्लिनिक को मिलते हैं। इनका इस्तेमाल सिर्फ़ आपको जवाब देने के लिए होता है। WhatsApp चुनने पर Proveo क्लिनिक का जवाब Meta के WhatsApp से भेजता है। 90 दिन बाद इन्हें हटा दिया जाता है। आप क्लिनिक से इन्हें देखने, सुधारने या जल्दी हटाने के लिए कह सकते हैं। इस साइट पर विज्ञापन नहीं हैं और आपको ट्रैक नहीं किया जाता।"],
  ai: ["The words here were prepared with the help of AI and checked by the clinic. They are for information and don't replace a doctor's advice.", "येथील मजकूर AI च्या मदतीने तयार केला असून क्लिनिकने तपासला आहे. तो माहितीसाठी आहे, डॉक्टरांच्या सल्ल्याला पर्याय नाही.", "यहाँ का मज़मून AI की मदद से तैयार हुआ है और क्लिनिक ने जाँचा है। यह जानकारी के लिए है, डॉक्टर की सलाह की जगह नहीं।"], report: ["Report a problem with this page", "या पानाबद्दल तक्रार करा", "इस पेज की शिकायत करें"], made: ["Made with Proveo", "Proveo वर तयार", "Proveo पर तैयार"],
  resting: ["This clinic's website is closed for now", "या क्लिनिकची वेबसाइट सध्या बंद आहे", "इस क्लिनिक की वेबसाइट अभी बंद है"], restingText: ["The clinic itself may be open. Please call to check.", "क्लिनिक उघडे असू शकते. कृपया फोन करून विचारा.", "क्लिनिक खुला हो सकता है। कृपया फ़ोन करके पूछें।"],
  photos: ["Inside the clinic", "क्लिनिक आतून", "क्लिनिक अंदर से"], good: ["Good to know before you come", "येण्यापूर्वी जाणून घ्या", "आने से पहले जान लें"], faq: ["Questions people ask", "नेहमीचे प्रश्न", "अक्सर पूछे जाने वाले सवाल"], pays: ["How you can pay", "पैसे कसे देता येतील", "भुगतान कैसे करें"], atclinic: ["At the clinic", "क्लिनिकमध्ये", "क्लिनिक में"], spoken: ["We speak", "आम्ही बोलतो", "हम बोलते हैं"],
  reviews: ["Read the reviews on Google", "Google वरील अभिप्राय वाचा", "Google पर समीक्षाएँ पढ़ें"], more: ["Sections", "विभाग", "भाग"], close: ["Close", "बंद करा", "बंद करें"], bigger: ["See this photo larger", "फोटो मोठा पहा", "फ़ोटो बड़ा देखें"],
  how: ["How should the clinic answer?", "क्लिनिकने उत्तर कसे द्यावे?", "क्लिनिक जवाब कैसे दे?"], byWa: ["On WhatsApp", "WhatsApp वर", "WhatsApp पर"], byCall: ["By phone call", "फोन करून", "फ़ोन करके"],
  waNote: ["The clinic's answer comes from Proveo's WhatsApp number, about this visit only. Please don't write about your health there.", "क्लिनिकचे उत्तर Proveo च्या WhatsApp नंबरवरून येते, फक्त या भेटीबद्दल. तेथे आजाराबद्दल लिहू नका.", "क्लिनिक का जवाब Proveo के WhatsApp नंबर से आता है, सिर्फ़ इस मुलाक़ात के बारे में। वहाँ बीमारी के बारे में न लिखें।"],
  pickHow: ["Please choose how the clinic should answer.", "क्लिनिकने उत्तर कसे द्यावे ते निवडा.", "चुनें कि क्लिनिक जवाब कैसे दे।"], sentWa: ["The clinic answers you on WhatsApp. This isn't a confirmed booking yet.", "क्लिनिक तुम्हाला WhatsApp वर उत्तर देईल. ही अजून पक्की वेळ नाही.", "क्लिनिक आपको WhatsApp पर जवाब देगा। यह अभी पक्की बुकिंग नहीं है।"], askLead2: ["Pick a day and a time. The clinic answers to confirm it.", "दिवस आणि वेळ निवडा. क्लिनिक उत्तर देऊन निश्चित करेल.", "दिन और समय चुनें। क्लिनिक जवाब देकर पक्का करेगा।"],
  near: ["Landmark", "खूण", "पहचान"], menu: ["Sections", "विभाग", "भाग"], lang: ["Language", "भाषा", "भाषा"], photo: ["The clinic", "क्लिनिक", "क्लिनिक"],
  // Parts that clinics don't have.
  offers: ["Going on now", "सध्याच्या ऑफर", "अभी के ऑफ़र"], till: ["Until", "पर्यंत", "तक"], batches: ["This week", "या आठवड्यात", "इस हफ़्ते"], batch: ["Batch", "बॅच", "बैच"], pickBatch: ["Sit in once", "एकदा बसून पाहा", "एक बार बैठकर देखें"], fullNow: ["Full now", "जागा भरली", "अभी जगह नहीं"], noBatch: ["Nothing on this day.", "या दिवशी काही नाही.", "इस दिन कुछ नहीं।"], allWeek: ["All", "सर्व", "सभी"],
  areas: ["Where we go", "आम्ही कुठे येतो", "हम कहाँ आते हैं"], area: ["Your area", "तुमचा भाग", "आपका इलाक़ा"], elsewhere: ["Somewhere else? Call and ask.", "दुसरीकडे? फोन करून विचारा.", "कहीं और? फ़ोन करके पूछें।"], praise: ["What customers told us", "ग्राहक काय म्हणाले", "ग्राहकों ने क्या कहा"], praiseNote: ["Shared here with their permission. We chose which ones to show.", "त्यांच्या परवानगीने येथे दिले आहे. कोणते दाखवायचे ते आम्ही निवडले.", "उनकी इजाज़त से यहाँ दिया है। कौन से दिखाने हैं, हमने चुने।"],
  add: ["Add", "जोडा", "जोड़ें"], added: ["Added", "जोडले", "जोड़ा"], more1: ["One more", "एक आणखी", "एक और"], less1: ["One less", "एक कमी", "एक कम"], pickHint: ["Tick what you want.", "हवे ते निवडा.", "जो चाहिए चुनें।"], total: ["Total", "एकूण", "कुल"], about: ["about", "अंदाजे", "क़रीब"], fromTotal: ["from", "पासून", "से शुरू"], mins: ["min", "मिनिटे", "मिनट"], hrs: ["h", "तास", "घंटे"], clear: ["Clear", "काढून टाका", "हटाएँ"],
  basket: ["Your list", "तुमची यादी", "आपकी सूची"], sendOrder: ["Send this on WhatsApp", "WhatsApp वर पाठवा", "WhatsApp पर भेजें"], orderNote: ["It opens WhatsApp with your list written out. We answer with the total and when it is ready. Nothing is paid here.", "तुमची यादी लिहिलेले WhatsApp उघडते. एकूण रक्कम आणि कधी तयार होईल ते आम्ही कळवू. येथे पैसे भरायचे नाहीत.", "आपकी सूची लिखा हुआ WhatsApp खुलता है। कुल दाम और कब तैयार होगा, हम बताएँगे। यहाँ कोई भुगतान नहीं होता।"], orderHello: ["Hello, I would like:", "नमस्कार, मला हवे आहे:", "नमस्ते, मुझे चाहिए:"], out: ["Not today", "आज नाही", "आज नहीं"], people: ["How many people", "किती जण", "कितने लोग"], forWhat: ["What for", "कशासाठी", "किसलिए"],
  veg: ["Veg", "शाकाहारी", "शाकाहारी"], nonveg: ["Non-veg", "मांसाहारी", "मांसाहारी"], egg: ["Has egg", "अंडे आहे", "अंडा है"], onlyVeg: ["Only veg", "फक्त शाकाहारी", "सिर्फ़ शाकाहारी"], fssai: ["FSSAI no.", "FSSAI क्र.", "FSSAI सं."], everything: ["Everything", "सर्व काही", "सब कुछ"],
  perMonth: ["a month", "दरमहा", "हर महीने"], perCourse: ["for the course", "संपूर्ण कोर्ससाठी", "पूरे कोर्स के लिए"], perClass: ["a class", "प्रति क्लास", "हर क्लास"], perYear: ["a year", "दरवर्षी", "हर साल"],
} as const;
export type Word = keyof typeof SAY;
const I = { en: 0, mr: 1, hi: 2 } as const;
export const say = (k: Word, l: Lang, trade: TradeId = "clinic") => (trade === "clinic" ? SAY[k] : BY_TRADE[trade][k] ?? BUSINESS[k] ?? SAY[k])[I[l]];

const DAYS = [["Sunday", "रविवार", "रविवार"], ["Monday", "सोमवार", "सोमवार"], ["Tuesday", "मंगळवार", "मंगलवार"], ["Wednesday", "बुधवार", "बुधवार"], ["Thursday", "गुरुवार", "गुरुवार"], ["Friday", "शुक्रवार", "शुक्रवार"], ["Saturday", "शनिवार", "शनिवार"]];
const SHORT = [["Sun", "रवि", "रवि"], ["Mon", "सोम", "सोम"], ["Tue", "मंगळ", "मंगल"], ["Wed", "बुध", "बुध"], ["Thu", "गुरु", "गुरु"], ["Fri", "शुक्र", "शुक्र"], ["Sat", "शनि", "शनि"]];
export const dayName = (d: number, l: Lang, short = false) => (short ? SHORT : DAYS)[d][I[l]];

/** "5:30 pm", "सायं. 5:30", "शाम 5:30". */
export function clockText(t: string, l: Lang) {
  const m = minutes(t), h = Math.floor(m / 60), n = `${h % 12 || 12}${m % 60 ? `:${String(m % 60).padStart(2, "0")}` : ""}`;
  if (l === "en") return m === 720 ? "12 noon" : `${n} ${h < 12 ? "am" : "pm"}`;
  const part = h < 4 ? 3 : h < 12 ? 0 : h < 16 ? 1 : h < 20 ? 2 : 3;
  return `${(l === "mr" ? ["सकाळी", "दुपारी", "सायं.", "रात्री"] : ["सुबह", "दोपहर", "शाम", "रात"])[part]} ${n}`;
}
export const slotText = ([a, b]: Slot, l: Lang) => `${clockText(a, l)} ${{ en: "to", mr: "ते", hi: "से" }[l]} ${clockText(b, l)}`;
export function openText(s: OpenState, l: Lang): string {
  if (s.open) { const t = clockText(s.until, l); return { en: `Open now, until ${t}`, mr: `आता उघडे, ${t} पर्यंत`, hi: `अभी खुला है, ${t} तक` }[l]; }
  if (s.day === null) return { en: "Please call for timings", mr: "वेळेसाठी फोन करा", hi: "समय के लिए फ़ोन करें" }[l];
  const t = clockText(s.at, l), d = s.inDays === 0 ? { en: "today", mr: "आज", hi: "आज" }[l] : s.inDays === 1 ? { en: "tomorrow", mr: "उद्या", hi: "कल" }[l] : dayName(s.day, l);
  return { en: `Opens ${d === "today" || d === "tomorrow" ? d : `on ${d}`} at ${t}`, mr: `${d} ${t} वाजता उघडेल`, hi: `${d} ${t} बजे खुलेगा` }[l];
}
export function dateText(iso: string, l: Lang, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) {
  const d = new Date(`${iso}T06:30:00Z`);
  return Number.isNaN(+d) ? "" : new Intl.DateTimeFormat({ en: "en-IN", mr: "mr-IN-u-nu-latn", hi: "hi-IN-u-nu-latn" }[l], { ...o, timeZone: "Asia/Kolkata" }).format(d);
}
/** "Today" up to four weeks on: the next days on which a batch meets. */
export function meets(b: { days: number[]; from: string }, now: number, count = 5) {
  const { min } = india(now), out: { iso: string; day: number; times: string[] }[] = [];
  for (let i = 0; i < 28 && out.length < count; i++) { const t = india(now + i * 86_400_000); if (b.days.includes(t.day) && (i > 0 || minutes(b.from) > min + 20)) out.push({ iso: t.iso, day: t.day, times: [b.from] }); }
  return out;
}
/** "1 h 15 min" */
export const lasts = (m: number, l: Lang) => [m >= 60 && `${Math.floor(m / 60)} ${say("hrs", l)}`, m % 60 && `${m % 60} ${say("mins", l)}`].filter(Boolean).join(" ");
/** The next open days, with a start time every hour inside each sitting. */
export function choices(hours: Slot[][], now: number, count = 6) {
  const { min } = india(now), out: { iso: string; day: number; times: string[] }[] = [];
  for (let i = 0; i < 14 && out.length < count; i++) {
    const t = india(now + i * 86_400_000), times: string[] = [];
    for (const [a, b] of hours[t.day] || []) for (let m = minutes(a); m < minutes(b) - 14; m += 60) if (i > 0 || m > min + 20) times.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
    if (times.length) out.push({ iso: t.iso, day: t.day, times });
  }
  return out;
}
