import type { IconId, Rate, Service, Site, Slot, Tri } from "./types.ts";
import { emptySite } from "./rules.ts";

// Made-up clinics for test copies. No real doctor, address or number is used.
const T = (en: string, mr: string, hi: string): Tri => ({ en, mr, hi });
const S = (id: string, icon: IconId, title: Tri, line: Tri): Service => ({ id, icon, title, line });
const R = (id: string, name: Tri, price: number, from = false): Rate => ({ id, name, price, ...(from ? { from } : {}) });
const week = (slots: Slot[], sunday: Slot[] = []): Slot[][] => [sunday, slots, slots, slots, slots, slots, slots];

const sunrise: Site = {
  ...emptySite(), world: "barsaat", tone: 0, good: ["ground", "wheelchair", "waiting", "water"], pays: ["cash", "upi", "card"], spoken: ["mr", "hi", "en", "gu"],
  faq: [{ id: "bring", q: T("What should I bring to a first visit?", "पहिल्या भेटीला काय आणावे?", "पहली बार क्या साथ लाएँ?"), a: T("Your old papers and the names of any medicines you take now.", "जुनी कागदपत्रे आणि सध्या घेत असलेल्या औषधांची नावे.", "पुराने काग़ज़ और अभी चल रही दवाओं के नाम।") }, { id: "book", q: T("Do I have to book?", "वेळ आधी घ्यावी लागते का?", "क्या पहले समय लेना ज़रूरी है?"), a: T("No. You can walk in during the timings. Asking for a time shortens the wait.", "नाही. वेळेत थेट येऊ शकता. वेळ मागितल्यास कमी थांबावे लागते.", "नहीं। समय के भीतर सीधे आ सकते हैं। समय माँगने पर इंतज़ार कम होता है।") }],
  photos: [{ id: "wait", file: "5a11d0aa0000000000000001", caption: T("Where you wait (a drawn sample)", "थांबण्याची जागा (नमुना चित्र)", "इंतज़ार की जगह (नमूना चित्र)") }, { id: "desk", file: "5a11d0aa0000000000000002", caption: T("The front desk (a drawn sample)", "रिसेप्शन (नमुना चित्र)", "रिसेप्शन (नमूना चित्र)") }, { id: "room", file: "5a11d0aa0000000000000003", caption: T("The examination room (a drawn sample)", "तपासणी खोली (नमुना चित्र)", "जाँच का कमरा (नमूना चित्र)") }],
  phone: "+910000000001", whatsapp: "+910000000001", ratesOn: "2026-12-20", clinicReg: "SAMPLE-CLINIC-01",
  name: T("Sunrise Family Clinic", "सनराइज फॅमिली क्लिनिक", "सनराइज़ फ़ैमिली क्लिनिक"), kind: T("Family doctor", "फॅमिली डॉक्टर", "फ़ैमिली डॉक्टर"),
  tagline: T("One doctor for the whole family, close to home", "घराजवळ, संपूर्ण कुटुंबासाठी एकच डॉक्टर", "घर के पास, पूरे परिवार के लिए एक डॉक्टर"),
  intro: T("We see children, adults and grandparents for everyday illness, sugar, blood pressure and vaccines. Walk in, or ask for a time.", "मुले, मोठे आणि आजी-आजोबा, सर्वांना आम्ही रोजचे आजार, साखर, रक्तदाब आणि लसीकरणासाठी तपासतो. थेट या किंवा वेळ मागा.", "बच्चे, बड़े और बुज़ुर्ग, सबको हम रोज़ की बीमारी, शुगर, ब्लड प्रेशर और टीकों के लिए देखते हैं। सीधे आएँ या समय माँगें।"),
  hours: week([["09:30", "13:00"], ["17:30", "21:00"]], [["10:00", "12:30"]]),
  services: [
    S("fever", "stethoscope", T("Fever, cough and infections", "ताप, खोकला, संसर्ग", "बुख़ार, खाँसी, संक्रमण"), T("Check-up, medicines and tests when they are needed.", "तपासणी, औषधे आणि गरज असल्यास चाचण्या.", "जाँच, दवा और ज़रूरत हो तो टेस्ट।")),
    S("sugar", "drop", T("Sugar and blood pressure", "साखर आणि रक्तदाब", "शुगर और ब्लड प्रेशर"), T("Regular visits, with your readings kept in one file.", "नियमित तपासणी, नोंदी एकाच फाइलमध्ये.", "नियमित जाँच, रीडिंग एक ही फ़ाइल में।")),
    S("vaccine", "syringe", T("Vaccines", "लसीकरण", "टीकाकरण"), T("For children and adults, on Tuesday and Saturday mornings.", "मुले आणि मोठ्यांसाठी, मंगळवार व शनिवार सकाळी.", "बच्चों और बड़ों के लिए, मंगलवार और शनिवार सुबह।")),
    S("dress", "bandage", T("Wounds and dressing", "जखम आणि ड्रेसिंग", "घाव और ड्रेसिंग"), T("Cleaning, dressing and removing stitches.", "जखम स्वच्छ करणे, ड्रेसिंग आणि टाके काढणे.", "घाव की सफ़ाई, ड्रेसिंग और टाँके निकालना।")),
    S("ecg", "heart", T("ECG", "ईसीजी", "ईसीजी"), T("Done in the clinic, with the report on the same visit.", "क्लिनिकमध्येच, अहवाल त्याच भेटीत.", "क्लिनिक में ही, रिपोर्ट उसी विज़िट में।")),
    S("home", "bed", T("Home visits", "घरी भेट", "घर पर विज़िट"), T("For older patients nearby, after a phone call.", "जवळच्या वयस्कर रुग्णांसाठी, फोन केल्यावर.", "पास के बुज़ुर्ग मरीज़ों के लिए, फ़ोन करने पर।")),
  ],
  doctors: [{ id: "asha", name: T("Dr. Asha Namuna", "डॉ. आशा नमुना", "डॉ. आशा नमूना"), role: T("Family doctor", "फॅमिली डॉक्टर", "फ़ैमिली डॉक्टर"), quals: "MBBS, DNB (Family Medicine)", reg: "SAMPLE-0001", council: "Example council", photo: "" }],
  rates: [
    R("first", T("First consultation", "पहिली तपासणी", "पहली जाँच"), 400), R("again", T("Follow-up within 7 days", "7 दिवसांत पुन्हा तपासणी", "7 दिन में दोबारा जाँच"), 200),
    R("home", T("Home visit", "घरी भेट", "घर पर विज़िट"), 900, true), R("ecg", T("ECG", "ईसीजी", "ईसीजी"), 350), R("sugar", T("Sugar test by finger prick", "बोटातून साखर चाचणी", "उँगली से शुगर टेस्ट"), 60),
    R("inj", T("Injection charge", "इंजेक्शन शुल्क", "इंजेक्शन शुल्क"), 80), R("dsmall", T("Dressing, small", "ड्रेसिंग, लहान", "ड्रेसिंग, छोटी"), 150), R("dbig", T("Dressing, large", "ड्रेसिंग, मोठी", "ड्रेसिंग, बड़ी"), 300, true),
    R("neb", T("Nebuliser, one session", "नेब्युलायझर, एक वेळ", "नेब्युलाइज़र, एक बार"), 120), R("cert", T("Medical certificate", "वैद्यकीय प्रमाणपत्र", "मेडिकल सर्टिफ़िकेट"), 200),
  ],
  notice: T("The clinic is closed on 26 January.", "26 जानेवारी रोजी क्लिनिक बंद राहील.", "26 जनवरी को क्लिनिक बंद रहेगा।"),
  address: T("Shop 4, Sample Chambers, Example Road, Nerul, Navi Mumbai", "दुकान 4, सॅम्पल चेंबर्स, एक्झाम्पल रोड, नेरुळ, नवी मुंबई", "दुकान 4, सैंपल चेंबर्स, एग्ज़ाम्पल रोड, नेरुल, नवी मुंबई"), landmark: T("Next to the vegetable market", "भाजी मार्केटच्या बाजूला", "सब्ज़ी मार्केट के बगल में"),
};
const patang: Site = {
  ...emptySite(), world: "mela", tone: 0, good: ["lift", "waiting", "babyroom"], pays: ["cash", "upi"], spoken: ["mr", "hi", "en"], phone: "+910000000002", whatsapp: "+910000000002", ratesOn: "2026-12-22",
  name: T("Patang Children's Clinic", "पतंग बाल क्लिनिक", "पतंग बाल क्लिनिक"), kind: T("Children's clinic", "मुलांचे क्लिनिक", "बच्चों का क्लिनिक"),
  tagline: T("Newborns to teenagers, in one small friendly place", "नवजात ते किशोर, एका छोट्या आपुलकीच्या जागी", "नवजात से किशोर तक, एक छोटी अपनी सी जगह"),
  intro: T("Check-ups, vaccines and growth follow-up for children up to 16. Please bring the vaccine card.", "16 वर्षांपर्यंतच्या मुलांची तपासणी, लसीकरण आणि वाढीची नोंद. कृपया लसीकरण कार्ड आणा.", "16 साल तक के बच्चों की जाँच, टीके और बढ़त की निगरानी। टीके का कार्ड साथ लाएँ।"),
  hours: week([["10:00", "13:30"], ["18:00", "20:30"]]),
  services: [
    S("vac", "syringe", T("Vaccines", "लसीकरण", "टीकाकरण"), T("From birth to 16 years, by the national schedule.", "जन्मापासून 16 वर्षांपर्यंत, राष्ट्रीय वेळापत्रकानुसार.", "जन्म से 16 साल तक, राष्ट्रीय सारणी के अनुसार।")),
    S("newborn", "child", T("Newborn check-up", "नवजात तपासणी", "नवजात की जाँच"), T("Feeding, weight and jaundice in the first weeks.", "पहिल्या आठवड्यांत दूध, वजन आणि कावीळ.", "पहले हफ़्तों में दूध, वज़न और पीलिया।")),
    S("grow", "heart", T("Growth and food", "वाढ आणि आहार", "बढ़त और खानपान"), T("Height, weight and what your child eats.", "उंची, वजन आणि मुलाचा आहार.", "क़द, वज़न और बच्चे का खाना।")),
    S("asthma", "lungs", T("Cough and wheeze", "खोकला आणि दम", "खाँसी और साँस"), T("Check-up, nebuliser and inhaler teaching.", "तपासणी, नेब्युलायझर आणि इनहेलर कसे घ्यावे.", "जाँच, नेब्युलाइज़र और इनहेलर सिखाना।")),
  ],
  doctors: [{ id: "ravi", name: T("Dr. Ravi Udaharan", "डॉ. रवी उदाहरण", "डॉ. रवि उदाहरण"), role: T("Children's doctor", "बालरोगतज्ज्ञ", "बाल रोग विशेषज्ञ"), quals: "MBBS, MD (Paediatrics)", reg: "SAMPLE-0002", council: "Example council", photo: "" }],
  rates: [R("c", T("Consultation", "तपासणी", "जाँच"), 600), R("f", T("Follow-up within 5 days", "5 दिवसांत पुन्हा तपासणी", "5 दिन में दोबारा जाँच"), 300), R("v", T("Vaccine giving charge", "लस देण्याचे शुल्क", "टीका लगाने का शुल्क"), 150), R("n", T("Nebuliser, one session", "नेब्युलायझर, एक वेळ", "नेब्युलाइज़र, एक बार"), 150)],
  address: T("1st floor, Demo Plaza, Placeholder Lane, Vashi, Navi Mumbai", "पहिला मजला, डेमो प्लाझा, प्लेसहोल्डर लेन, वाशी, नवी मुंबई", "पहली मंज़िल, डेमो प्लाज़ा, प्लेसहोल्डर लेन, वाशी, नवी मुंबई"), landmark: T("", "", ""),
};
const setu: Site = {
  ...emptySite(), world: "sealink", tone: 1, phone: "+910000000003", whatsapp: "", ratesOn: "2026-11-28",
  name: T("Setu Physiotherapy", "सेतू फिजिओथेरपी", "सेतु फ़िज़ियोथेरेपी"), kind: T("Physiotherapy clinic", "फिजिओथेरपी क्लिनिक", "फ़िज़ियोथेरेपी क्लिनिक"),
  tagline: T("Exercise and care after injury or surgery", "दुखापत किंवा शस्त्रक्रियेनंतर व्यायाम आणि काळजी", "चोट या सर्जरी के बाद व्यायाम और देखभाल"),
  intro: T("One-to-one sessions for back, knee, neck and shoulder. Please bring your reports.", "पाठ, गुडघा, मान आणि खांद्यासाठी वैयक्तिक सत्रे. कृपया अहवाल आणा.", "पीठ, घुटने, गर्दन और कंधे के लिए अलग-अलग सेशन। रिपोर्ट साथ लाएँ।"),
  hours: week([["08:00", "12:00"], ["16:00", "20:00"]]),
  services: [S("back", "bone", T("Back and neck", "पाठ आणि मान", "पीठ और गर्दन"), T("Assessment and a home exercise plan.", "तपासणी आणि घरच्या व्यायामाची योजना.", "जाँच और घर के व्यायाम की योजना।")), S("surg", "bandage", T("After surgery", "शस्त्रक्रियेनंतर", "सर्जरी के बाद"), T("Knee, hip and shoulder, step by step.", "गुडघा, खुबा आणि खांदा, टप्प्याटप्प्याने.", "घुटना, कूल्हा और कंधा, क़दम दर क़दम।"))],
  doctors: [{ id: "meera", name: T("Meera Drishtant (PT)", "मीरा दृष्टांत (PT)", "मीरा दृष्टांत (PT)"), role: T("Physiotherapist", "फिजिओथेरपिस्ट", "फ़िज़ियोथेरेपिस्ट"), quals: "BPT, MPT", reg: "SAMPLE-0003", council: "Example council", photo: "" }],
  rates: [R("a", T("First assessment", "पहिली तपासणी", "पहली जाँच"), 700), R("s", T("One session", "एक सत्र", "एक सेशन"), 500)],
  address: T("Ground floor, Mock Tower, Test Avenue, Belapur, Navi Mumbai", "तळमजला, मॉक टॉवर, टेस्ट अव्हेन्यू, बेलापूर, नवी मुंबई", "भूतल, मॉक टावर, टेस्ट एवेन्यू, बेलापुर, नवी मुंबई"), landmark: T("", "", ""),
};
export const SAMPLES = { sunrise, patang, setu };
