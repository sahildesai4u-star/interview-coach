import type { GoodId, LetterId, PaintId, PayId, SpokenId, Tri } from "./types.ts";

/** Lettering for headings. Every one of them can write English, Marathi and Hindi. */
export const LETTER: Record<Exclude<LetterId, "">, { name: string; css: string; weight: number }> = {
  eczar: { name: "Eczar", css: '"Eczar Variable", "Hind", serif', weight: 650 }, baloo: { name: "Baloo", css: '"Baloo 2 Variable", "Hind", sans-serif', weight: 700 },
  rozha: { name: "Rozha", css: '"Rozha One", "Hind", serif', weight: 400 }, gotu: { name: "Gotu", css: '"Gotu", "Hind", serif', weight: 400 },
  khand: { name: "Khand", css: '"Khand", "Hind", sans-serif', weight: 600 }, palanquin: { name: "Palanquin", css: '"Palanquin Dark", "Hind", sans-serif', weight: 600 },
  kalam: { name: "Kalam", css: '"Kalam", "Hind", cursive', weight: 700 }, modak: { name: "Modak", css: '"Modak", "Hind", sans-serif', weight: 400 },
  tillana: { name: "Tillana", css: '"Tillana", "Hind", cursive', weight: 700 }, yatra: { name: "Yatra", css: '"Yatra One", "Hind", serif', weight: 400 },
};

/** Colours for buttons, boards and links. The drawing keeps its own colours. */
export const PAINT: Record<Exclude<PaintId, "">, { name: string; band: string; bandink: string; btn: string; btnink: string; pop: string; tint: string; line: string }> = {
  peepal: { name: "Peepal green", band: "#14503a", bandink: "#f0faf3", btn: "#14503a", btnink: "#ffffff", pop: "#a03c12", tint: "#e8f4ec", line: "#cfe2d6" },
  indigo: { name: "Indigo", band: "#26327f", bandink: "#f4f5ff", btn: "#26327f", btnink: "#ffffff", pop: "#b3275a", tint: "#eceefb", line: "#d6daf0" },
  jamun: { name: "Jamun purple", band: "#4c1d5f", bandink: "#fbf4ff", btn: "#5b2472", btnink: "#ffffff", pop: "#a72a4e", tint: "#f5ecf8", line: "#e3d3ea" },
  sindoor: { name: "Sindoor red", band: "#8e1f1f", bandink: "#fff6f3", btn: "#a02323", btnink: "#ffffff", pop: "#a02323", tint: "#fbecea", line: "#ecd3cf" },
  sea: { name: "Sea green", band: "#0b5560", bandink: "#effbfc", btn: "#0b5560", btnink: "#ffffff", pop: "#a63d18", tint: "#e2f3f4", line: "#c9e1e4" },
  coffee: { name: "Coffee brown", band: "#4a2c1d", bandink: "#fff8f0", btn: "#5a3624", btnink: "#ffffff", pop: "#a43a12", tint: "#f7eee6", line: "#e6d6c9" },
  haldi: { name: "Haldi yellow", band: "#ffce3a", bandink: "#2b1d00", btn: "#2b1d00", btnink: "#ffd75c", pop: "#97440a", tint: "#fff4d2", line: "#ecdcab" },
  slate: { name: "Slate", band: "#26323f", bandink: "#f3f7fb", btn: "#26323f", btnink: "#ffffff", pop: "#9c3a17", tint: "#edf1f5", line: "#d5dde5" },
};

const T = (en: string, mr: string, hi: string): Tri => ({ en, mr, hi });
export const PAY_NAME: Record<PayId, Tri> = { cash: T("Cash", "रोख", "नकद"), upi: T("UPI", "UPI", "UPI"), card: T("Debit and credit cards", "डेबिट आणि क्रेडिट कार्ड", "डेबिट और क्रेडिट कार्ड"), netbank: T("Bank transfer", "बँक ट्रान्सफर", "बैंक ट्रांसफ़र"), cashless: T("Cashless insurance, please ask first", "कॅशलेस विमा, कृपया आधी विचारा", "कैशलेस बीमा, कृपया पहले पूछें") };
export const GOOD_NAME: Record<GoodId, Tri> = {
  parking: T("Parking nearby", "जवळ पार्किंग", "पास में पार्किंग"), lift: T("Lift in the building", "इमारतीत लिफ्ट", "इमारत में लिफ़्ट"), ground: T("On the ground floor", "तळमजल्यावर", "भूतल पर"), wheelchair: T("A wheelchair can come in", "व्हीलचेअर आत येते", "व्हीलचेयर अंदर आ सकती है"),
  waiting: T("Seating while you wait", "थांबण्यासाठी बसण्याची सोय", "इंतज़ार के लिए बैठने की जगह"), water: T("Drinking water", "पिण्याचे पाणी", "पीने का पानी"), toilet: T("Toilet for visitors", "येणाऱ्यांसाठी स्वच्छतागृह", "आने वालों के लिए शौचालय"), ladydoctor: T("A woman doctor is available", "महिला डॉक्टर उपलब्ध", "महिला डॉक्टर उपलब्ध"),
  medicine: T("Medicine shop inside", "आतच औषधांचे दुकान", "अंदर ही दवा की दुकान"), lab: T("Blood samples taken here", "येथेच रक्ताचे नमुने घेतात", "यहीं ख़ून के नमूने लिए जाते हैं"), xray: T("X-ray here", "येथे एक्स-रे", "यहाँ एक्स-रे"), ambulance: T("Ambulance", "रुग्णवाहिका", "एम्बुलेंस"),
  allday: T("Emergency care day and night", "रात्रंदिवस आपत्कालीन सेवा", "दिन-रात इमरजेंसी सेवा"), babyroom: T("A quiet place to feed a baby", "बाळाला दूध पाजण्यासाठी शांत जागा", "बच्चे को दूध पिलाने की शांत जगह"),
  ac: T("Air-conditioned", "वातानुकूलित", "एसी है"), wifi: T("Wi-Fi", "वाय-फाय", "वाई-फ़ाई"), womenonly: T("For women only", "फक्त महिलांसाठी", "सिर्फ़ महिलाओं के लिए"), womenstaff: T("Women on the team", "महिला कर्मचारी आहेत", "महिला स्टाफ़ है"), kids: T("Children are welcome", "मुलांचे स्वागत", "बच्चों का स्वागत है"), trial: T("The first class is free", "पहिला क्लास मोफत", "पहली क्लास मुफ़्त"), online: T("Also online", "ऑनलाइनही", "ऑनलाइन भी"), atyours: T("We also come to you", "आम्ही घरीही येतो", "हम घर भी आते हैं"),
  delivery: T("Home delivery nearby", "जवळपास घरपोच", "पास में होम डिलीवरी"), takeaway: T("Order ahead and collect", "आधी सांगा, येऊन घ्या", "पहले बताएँ, आकर ले जाएँ"), outdoor: T("Tables outside", "बाहेर बसण्याची सोय", "बाहर बैठने की जगह"), jain: T("Jain food on request", "सांगितल्यास जैन जेवण", "कहने पर जैन खाना"), eggless: T("Eggless on request", "सांगितल्यास अंड्याशिवाय", "कहने पर बिना अंडे का"), vegonly: T("The whole kitchen is vegetarian", "संपूर्ण स्वयंपाकघर शाकाहारी", "पूरी रसोई शाकाहारी है"), bulk: T("Orders for parties and offices", "समारंभ व ऑफिससाठी ऑर्डर", "पार्टी और दफ़्तर के ऑर्डर"),
  changing: T("Changing room", "कपडे बदलण्याची खोली", "कपड़े बदलने का कमरा"), shower: T("Shower", "शॉवर", "शावर"), locker: T("Lockers", "लॉकर", "लॉकर"), mats: T("Mats are here", "मॅट इथे मिळतात", "मैट यहाँ मिलते हैं"), exchange: T("Exchange with the bill", "बिल असल्यास बदलून मिळेल", "बिल के साथ बदला जाता है"), alter: T("Alterations done here", "फिटिंग इथेच", "फ़िटिंग यहीं"), gstbill: T("GST bill", "GST बिल", "GST बिल"), warranty: T("We stand by our work in writing", "कामाची लेखी हमी", "काम की लिखित वारंटी"),
  tools: T("We bring our own tools", "अवजारे आमचीच", "औज़ार हमारे अपने"), sameday: T("Often the same day", "बहुतेकदा त्याच दिवशी", "अक्सर उसी दिन"), fewer: T("Small groups", "छोटे गट", "छोटे समूह"),
  small: T("Small jobs are fine too", "छोटे कामही चालेल", "छोटा काम भी चलेगा"),
};
export const SPOKEN_NAME: Record<SpokenId, Tri> = { mr: T("Marathi", "मराठी", "मराठी"), hi: T("Hindi", "हिंदी", "हिंदी"), en: T("English", "इंग्रजी", "अंग्रेज़ी"), gu: T("Gujarati", "गुजराती", "गुजराती"), ur: T("Urdu", "उर्दू", "उर्दू"), kn: T("Kannada", "कन्नड", "कन्नड़"), ta: T("Tamil", "तमिळ", "तमिल"), te: T("Telugu", "तेलुगू", "तेलुगु"), ml: T("Malayalam", "मल्याळम", "मलयालम"), bn: T("Bengali", "बंगाली", "बांग्ला"), pa: T("Punjabi", "पंजाबी", "पंजाबी"), kok: T("Konkani", "कोकणी", "कोंकणी"), sd: T("Sindhi", "सिंधी", "सिंधी") };
