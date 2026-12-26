import { emptySite } from "./rules.ts";
import type { Batch, Faq, IconId, Rate, Service, Site, Slot, TradeId, Tri } from "./types.ts";

// Made-up businesses for test copies, for the examples on the front page and for the full-size designs.
// No real person, address or number is used, and nobody's words are quoted as if they were real.
const T = (en: string, mr: string, hi: string): Tri => ({ en, mr, hi });
type G = Tri | undefined;
const R = (id: string, group: G, name: Tri, price: number | null, more: Partial<Rate> = {}): Rate => ({ id, name, price, ...(group ? { group } : {}), ...more });
const B = (id: string, name: Tri, who: Tri, days: number[], from: string, to: string, fee: number, more: Partial<Batch> = {}): Batch => ({ id, name, who, days, from, to, fee, per: "month", ...more });
const S = (id: string, icon: IconId, title: Tri, line: Tri): Service => ({ id, icon, title, line });
const Q = (id: string, q: Tri, a: Tri): Faq => ({ id, q, a });
const days = (open: number[], s: Slot[]): Slot[][] => [0, 1, 2, 3, 4, 5, 6].map((d) => (open.includes(d) ? s : []));
const person = (id: string, name: Tri, role: Tri, quals = "") => ({ id, name, role, quals, reg: "", council: "", photo: "" });
const none = T("", "", "");

const hair = T("Hair", "केस", "बाल"), skin = T("Skin", "त्वचा", "त्वचा"), hands = T("Hands and feet", "हात आणि पाय", "हाथ और पैर");
const salon: Site = {
  ...emptySite("salon"), world: "aaina", phone: "+910000000021", whatsapp: "+910000000021", ratesOn: "2026-12-20",
  name: T("Aarsa Salon", "आरसा सलून", "आरसा सैलून"), kind: T("Unisex salon", "युनिसेक्स सलून", "यूनिसेक्स सैलून"),
  tagline: T("Sit down, look up, like what you see", "बसा, आरशात पाहा, स्वतःवर खूश व्हा", "बैठिए, आईना देखिए, ख़ुद पर ख़ुश होइए"),
  intro: T("Six chairs in Nerul for women and men. Tick what you want, see the time and the price, and ask for a chair.", "नेरूळमध्ये सहा खुर्च्या, महिला आणि पुरुषांसाठी. हवे ते निवडा, वेळ आणि दर पाहा, आणि खुर्ची मागा.", "नेरुल में छह कुर्सियाँ, महिलाओं और पुरुषों के लिए। जो चाहिए चुनें, समय और दाम देखें, और कुर्सी माँगें।"),
  hours: days([0, 2, 3, 4, 5, 6], [["10:00", "21:00"]]),
  rates: [
    R("wcut", hair, T("Women's haircut", "महिलांचा हेअरकट", "महिलाओं का हेयरकट"), 600, { mins: 45, line: T("With a wash and blow-dry", "वॉश आणि ब्लो-ड्रायसह", "वॉश और ब्लो-ड्राई के साथ") }), R("mcut", hair, T("Men's haircut", "पुरुषांचा हेअरकट", "पुरुषों का हेयरकट"), 250, { mins: 30 }),
    R("col", hair, T("Hair colour", "हेअर कलर", "हेयर कलर"), 1800, { mins: 120, from: true, line: T("The price depends on length", "दर लांबीनुसार", "दाम लंबाई के हिसाब से") }), R("spa", hair, T("Hair spa", "हेअर स्पा", "हेयर स्पा"), 900, { mins: 50 }), R("beard", hair, T("Beard trim and shape", "दाढी ट्रिम आणि शेप", "दाढ़ी ट्रिम और शेप"), 150, { mins: 20 }),
    R("thr", skin, T("Threading, eyebrows", "थ्रेडिंग, भुवया", "थ्रेडिंग, आइब्रो"), 50, { mins: 10 }), R("fac", skin, T("Classic facial", "क्लासिक फेशियल", "क्लासिक फ़ेशियल"), 900, { mins: 60 }), R("clean", skin, T("Clean-up", "क्लीन-अप", "क्लीन-अप"), 500, { mins: 35 }),
    R("mani", hands, T("Manicure", "मॅनिक्युअर", "मैनिक्योर"), 500, { mins: 40 }), R("pedi", hands, T("Pedicure", "पेडिक्युअर", "पेडिक्योर"), 650, { mins: 50 }), R("nail", hands, T("Nail paint", "नेल पेंट", "नेल पेंट"), 200, { mins: 20 }),
  ],
  offers: [{ id: "tue", text: T("Hair spa and haircut together for ₹1,300, Tuesday to Thursday", "हेअर स्पा आणि हेअरकट एकत्र ₹1,300, मंगळवार ते गुरुवार", "हेयर स्पा और हेयरकट साथ में ₹1,300, मंगलवार से गुरुवार"), till: "2027-02-28" }],
  doctors: [person("rhea", T("Rhea Namuna", "रिया नमुना", "रिया नमूना"), T("Cuts and colour", "कट आणि कलर", "कट और कलर")), person("imran", T("Imran Udaharan", "इम्रान उदाहरण", "इमरान उदाहरण"), T("Men's hair and beards", "पुरुषांचे केस आणि दाढी", "पुरुषों के बाल और दाढ़ी")), person("sunita", T("Sunita Sample", "सुनीता सॅम्पल", "सुनीता सैंपल"), T("Skin, hands and feet", "त्वचा, हात आणि पाय", "त्वचा, हाथ और पैर"))],
  good: ["womenstaff", "ac", "kids", "parking"], pays: ["cash", "upi", "card"], spoken: ["mr", "hi", "en"],
  faq: [Q("late", T("What if I am running late?", "मला उशीर झाला तर?", "देर हो जाए तो?"), T("Call us. We keep your chair for 10 minutes and then take the next person.", "फोन करा. आम्ही 10 मिनिटे खुर्ची ठेवतो, मग पुढच्या व्यक्तीला घेतो.", "फ़ोन कर दें। हम 10 मिनट कुर्सी रखते हैं, फिर अगले को बैठाते हैं।"))],
  address: T("Shop 4, Sample Plaza, Sector 21, Nerul, Navi Mumbai", "दुकान 4, सॅम्पल प्लाझा, सेक्टर 21, नेरूळ, नवी मुंबई", "दुकान 4, सैंपल प्लाज़ा, सेक्टर 21, नेरुल, नवी मुंबई"), landmark: T("Above the bakery", "बेकरीच्या वर", "बेकरी के ऊपर"), first: "ask",
};

const classes: Site = {
  ...emptySite("classes"), world: "phala", phone: "+910000000022", whatsapp: "+910000000022", ratesOn: "2026-12-20",
  name: T("Ganit Varga", "गणित वर्ग", "गणित वर्ग"), kind: T("Maths and science tuition", "गणित आणि विज्ञान शिकवणी", "गणित और विज्ञान ट्यूशन"),
  tagline: T("Fifteen in a batch, so every doubt gets asked", "एका बॅचमध्ये पंधरा, म्हणून प्रत्येक शंका विचारली जाते", "एक बैच में पंद्रह, ताकि हर सवाल पूछा जाए"),
  intro: T("Maths and science for class 8 to 10, SSC and CBSE, in Vashi. Sit in on one class before you decide.", "इयत्ता 8 ते 10, SSC आणि CBSE, गणित आणि विज्ञान, वाशीत. ठरवण्याआधी एका क्लासला बसा.", "कक्षा 8 से 10, SSC और CBSE, गणित और विज्ञान, वाशी में। फ़ैसले से पहले एक क्लास में बैठकर देखें।"),
  hours: days([1, 2, 3, 4, 5, 6], [["16:00", "20:30"]]),
  batches: [
    B("ten", T("Class 10 maths", "दहावी गणित", "कक्षा 10 गणित"), T("SSC and CBSE", "SSC आणि CBSE", "SSC और CBSE"), [1, 3, 5], "17:00", "18:30", 1800), B("tensci", T("Class 10 science", "दहावी विज्ञान", "कक्षा 10 विज्ञान"), T("SSC and CBSE", "SSC आणि CBSE", "SSC और CBSE"), [2, 4, 6], "17:00", "18:30", 1800),
    B("nine", T("Class 9 maths and science", "नववी गणित आणि विज्ञान", "कक्षा 9 गणित और विज्ञान"), T("CBSE", "CBSE", "CBSE"), [1, 2, 4, 5], "18:45", "20:00", 2400), B("eight", T("Class 8 basics", "आठवी पाया", "कक्षा 8 की नींव"), T("For anyone who finds maths hard", "ज्यांना गणित अवघड वाटते त्यांच्यासाठी", "जिन्हें गणित मुश्किल लगता है"), [1, 3, 5], "16:00", "17:00", 1400),
    B("sat", T("Saturday tests", "शनिवारच्या चाचण्या", "शनिवार के टेस्ट"), T("Every batch, with papers returned on Monday", "सर्व बॅच, पेपर सोमवारी परत", "सभी बैच, पेपर सोमवार को वापस"), [6], "16:00", "17:00", 300, { full: true }),
  ],
  services: [S("maths", "sums", T("Maths from the beginning", "गणित, सुरुवातीपासून", "गणित, शुरुआत से"), T("Every chapter starts with last year's gaps.", "प्रत्येक धडा मागच्या वर्षीच्या राहिलेल्या भागापासून.", "हर अध्याय पिछले साल की कमी से शुरू होता है।")), S("sci", "flask", T("Science with small experiments", "छोट्या प्रयोगांसह विज्ञान", "छोटे प्रयोगों के साथ विज्ञान"), T("Seen first, written down after.", "आधी पाहायचे, मग लिहायचे.", "पहले देखना, फिर लिखना।")), S("test", "pencil", T("A test every week", "दर आठवड्याला चाचणी", "हर हफ़्ते टेस्ट"), T("Papers come back with notes, not only marks.", "पेपरवर फक्त गुण नाही, सूचनाही असतात.", "पेपर पर सिर्फ़ नंबर नहीं, सुझाव भी।")), S("talk", "clock", T("Talk to parents once a month", "महिन्यातून एकदा पालकांशी", "महीने में एक बार माता-पिता से"), T("On the first Saturday, by phone or in person.", "पहिल्या शनिवारी, फोनवर किंवा प्रत्यक्ष.", "पहले शनिवार, फ़ोन पर या मिलकर।"))],
  rates: [R("reg", undefined, T("Joining fee, once", "प्रवेश फी, एकदाच", "दाख़िला फ़ीस, एक बार"), 500), R("notes", undefined, T("Printed notes for the year", "वर्षभराच्या छापील नोट्स", "साल भर के छपे नोट्स"), 600)],
  doctors: [person("kavita", T("Kavita Namuna", "कविता नमुना", "कविता नमूना"), T("Maths", "गणित", "गणित"), "MSc (Maths), BEd"), person("arun", T("Arun Udaharan", "अरुण उदाहरण", "अरुण उदाहरण"), T("Science", "विज्ञान", "विज्ञान"), "BSc (Physics)")],
  good: ["trial", "small", "online", "water", "toilet"], pays: ["cash", "upi", "netbank"], spoken: ["mr", "hi", "en"],
  faq: [Q("miss", T("What happens if my child misses a class?", "मुलाचा क्लास चुकला तर?", "बच्चे की क्लास छूट जाए तो?"), T("They can sit in the same lesson with another batch that week.", "त्या आठवड्यात दुसऱ्या बॅचसोबत तोच धडा करता येतो.", "उसी हफ़्ते दूसरे बैच के साथ वही पाठ कर सकते हैं।"))],
  address: T("2nd floor, Example Arcade, Sector 9, Vashi, Navi Mumbai", "दुसरा मजला, एक्झाम्पल आर्केड, सेक्टर 9, वाशी, नवी मुंबई", "दूसरी मंज़िल, एग्ज़ाम्पल आर्केड, सेक्टर 9, वाशी, नवी मुंबई"), landmark: T("Opposite the library", "ग्रंथालयासमोर", "लाइब्रेरी के सामने"),
};

const chai = T("Chai and coffee", "चहा आणि कॉफी", "चाय और कॉफ़ी"), snack = T("Something hot", "गरमागरम", "गरमागरम"), sweet = T("Something sweet", "गोड", "मीठा");
const food: Site = {
  ...emptySite("food"), world: "chai", phone: "+910000000023", whatsapp: "+910000000023", ratesOn: "2026-12-20", fssai: "00000000000000",
  name: T("Kadak Chai Room", "कडक चाय रूम", "कड़क चाय रूम"), kind: T("Cafe", "कॅफे", "कैफ़े"),
  tagline: T("Strong chai, warm bun maska, no hurry", "कडक चहा, गरम बन मस्का, घाई नाही", "कड़क चाय, गरम बन मस्का, कोई जल्दी नहीं"),
  intro: T("An old-style cafe near Belapur station, open from the first train to the last. Sit as long as you like, or send your order ahead.", "बेलापूर स्टेशनजवळ जुन्या पद्धतीचा कॅफे, पहिल्या लोकलपासून शेवटच्या लोकलपर्यंत. हवा तेवढा वेळ बसा, किंवा ऑर्डर आधी पाठवा.", "बेलापुर स्टेशन के पास पुराने अंदाज़ का कैफ़े, पहली लोकल से आख़िरी तक। जितनी देर चाहें बैठें, या ऑर्डर पहले भेज दें।"),
  hours: days([0, 1, 2, 3, 4, 5, 6], [["07:00", "23:00"]]),
  rates: [
    R("cut", chai, T("Cutting chai", "कटिंग चहा", "कटिंग चाय"), 20, { mark: "veg" }), R("irani", chai, T("Irani chai", "इराणी चहा", "ईरानी चाय"), 35, { mark: "veg", line: T("Slow-boiled, with a little khari", "मंद आचेवर, सोबत खारी", "धीमी आँच पर, साथ में खारी") }), R("filter", chai, T("Filter coffee", "फिल्टर कॉफी", "फ़िल्टर कॉफ़ी"), 40, { mark: "veg" }), R("cold", chai, T("Cold coffee", "कोल्ड कॉफी", "कोल्ड कॉफ़ी"), 120, { mark: "veg" }),
    R("bun", snack, T("Bun maska", "बन मस्का", "बन मस्का"), 45, { mark: "veg" }), R("misal", snack, T("Misal pav", "मिसळ पाव", "मिसल पाव"), 90, { mark: "veg", line: T("Medium, or tell us how hot", "मध्यम, किंवा किती तिखट ते सांगा", "मीडियम, या कितना तीखा बताएँ") }), R("akuri", snack, T("Akuri on toast", "अकुरी टोस्ट", "अकुरी टोस्ट"), 140, { mark: "egg", line: T("Soft spiced eggs", "मऊ मसालेदार अंडी", "नरम मसालेदार अंडे") }), R("keema", snack, T("Chicken keema pav", "चिकन कीमा पाव", "चिकन कीमा पाव"), 190, { mark: "nonveg" }), R("toast", snack, T("Cheese chilli toast", "चीज चिली टोस्ट", "चीज़ चिली टोस्ट"), 110, { mark: "veg" }),
    R("mawa", sweet, T("Mawa cake", "मावा केक", "मावा केक"), 60, { mark: "egg" }), R("custard", sweet, T("Caramel custard", "कॅरमल कस्टर्ड", "कैरेमल कस्टर्ड"), 90, { mark: "egg", out: true }), R("shrik", sweet, T("Shrikhand", "श्रीखंड", "श्रीखंड"), 80, { mark: "veg" }),
  ],
  offers: [{ id: "am", text: T("Before 9 in the morning, bun maska with any chai for ₹55", "सकाळी 9 च्या आधी, कोणत्याही चहासोबत बन मस्का ₹55", "सुबह 9 से पहले, किसी भी चाय के साथ बन मस्का ₹55"), till: "2027-03-31" }],
  good: ["takeaway", "delivery", "outdoor", "jain", "wifi", "toilet"], pays: ["cash", "upi", "card"], spoken: ["mr", "hi", "en", "gu"],
  faq: [Q("group", T("Can we come with ten people?", "आम्ही दहा जण येऊ शकतो का?", "क्या हम दस लोग आ सकते हैं?"), T("Yes, before 6 in the evening. Ask for a table a day ahead.", "हो, संध्याकाळी 6 च्या आधी. एक दिवस आधी टेबल मागा.", "हाँ, शाम 6 से पहले। एक दिन पहले टेबल माँग लें।"))],
  address: T("Shop 12, Sample Station Road, CBD Belapur, Navi Mumbai", "दुकान 12, सॅम्पल स्टेशन रोड, सीबीडी बेलापूर, नवी मुंबई", "दुकान 12, सैंपल स्टेशन रोड, सीबीडी बेलापुर, नवी मुंबई"), landmark: T("Two minutes from the station", "स्टेशनपासून दोन मिनिटे", "स्टेशन से दो मिनट"),
};

const gym: Site = {
  ...emptySite("gym"), world: "surya", phone: "+910000000024", whatsapp: "+910000000024", ratesOn: "2026-12-20",
  name: T("Udaya Yoga", "उदय योग", "उदय योग"), kind: T("Yoga studio", "योग स्टुडिओ", "योग स्टूडियो"),
  tagline: T("Begin before the city does", "शहर जागण्याआधी सुरुवात करा", "शहर से पहले शुरुआत करें"),
  intro: T("Small yoga classes in Seawoods, morning and evening. Come stiff, come tired, come as you are. Your first class is free.", "सीवूड्समध्ये छोटे योग वर्ग, सकाळी आणि संध्याकाळी. जसे असाल तसे या. पहिला क्लास मोफत.", "सीवुड्स में छोटी योग क्लास, सुबह और शाम। जैसे हैं वैसे आइए। पहली क्लास मुफ़्त।"),
  hours: days([1, 2, 3, 4, 5, 6], [["06:00", "10:00"], ["17:00", "20:30"]]),
  batches: [
    B("dawn", T("Sunrise flow", "सूर्योदय फ्लो", "सूर्योदय फ़्लो"), T("For people who already move a little", "थोडा सराव असलेल्यांसाठी", "जिन्हें थोड़ा अभ्यास है"), [1, 2, 3, 4, 5], "06:15", "07:15", 1800), B("first", T("First steps", "पहिली पावले", "पहले क़दम"), T("Never done yoga? Start here", "कधीच योग केला नाही? इथून सुरू करा", "कभी योग नहीं किया? यहाँ से शुरू करें"), [1, 3, 5], "07:30", "08:30", 1200),
    B("senior", T("Chair yoga", "खुर्ची योग", "कुर्सी योग"), T("For seniors, sitting and standing", "ज्येष्ठांसाठी, बसून आणि उभे राहून", "बुज़ुर्गों के लिए, बैठकर और खड़े होकर"), [2, 4], "08:45", "09:30", 800), B("desk", T("After-desk stretch", "ऑफिसनंतर स्ट्रेच", "दफ़्तर के बाद स्ट्रेच"), T("For backs that sat all day", "दिवसभर बसलेल्या पाठीसाठी", "दिन भर बैठी कमर के लिए"), [1, 2, 3, 4], "19:00", "20:00", 1500),
    B("family", T("Family Saturday", "कुटुंबाचा शनिवार", "परिवार का शनिवार"), T("Children from 6 with a grown-up", "6 वर्षांपासून मुले, मोठ्यांसोबत", "6 साल से बच्चे, किसी बड़े के साथ"), [6], "08:00", "09:00", 600),
  ],
  rates: [R("one", undefined, T("One class", "एक क्लास", "एक क्लास"), 250), R("quarter", undefined, T("Three months, any class", "तीन महिने, कोणताही क्लास", "तीन महीने, कोई भी क्लास"), 4800), R("home", undefined, T("One to one, at your home", "तुमच्या घरी, वैयक्तिक", "आपके घर, अकेले में"), 900, { from: true })],
  doctors: [person("meera", T("Meera Namuna", "मीरा नमुना", "मीरा नमूना"), T("Teaches the morning classes", "सकाळचे वर्ग घेतात", "सुबह की क्लास लेती हैं"), "Yoga teacher, 500 hours")],
  good: ["trial", "mats", "changing", "womenstaff", "kids"], pays: ["upi", "cash", "card"], spoken: ["mr", "hi", "en"],
  faq: [Q("eat", T("Should I eat before a class?", "क्लासआधी खावे का?", "क्लास से पहले खाना चाहिए?"), T("Leave two hours after a meal. A banana or tea is fine.", "जेवणानंतर दोन तास थांबा. केळे किंवा चहा चालेल.", "खाने के बाद दो घंटे रुकें। केला या चाय चलेगी।")), Q("wear", T("What do I bring?", "काय आणायचे?", "क्या लाना है?"), T("Loose clothes and water. Mats are here.", "सैल कपडे आणि पाणी. मॅट इथे आहेत.", "ढीले कपड़े और पानी। मैट यहाँ हैं।"))],
  address: T("Terrace hall, Example Heights, Sector 42, Seawoods, Navi Mumbai", "टेरेस हॉल, एक्झाम्पल हाइट्स, सेक्टर 42, सीवूड्स, नवी मुंबई", "टेरेस हॉल, एग्ज़ाम्पल हाइट्स, सेक्टर 42, सीवुड्स, नवी मुंबई"), landmark: none,
};

const sarees = T("Sarees", "साड्या", "साड़ियाँ"), kurta = T("Kurtas and sets", "कुर्ते आणि सेट", "कुर्ते और सेट"), stitch = T("Stitching", "शिलाई", "सिलाई");
const shop: Site = {
  ...emptySite("shop"), world: "saree", phone: "+910000000025", whatsapp: "+910000000025", ratesOn: "2026-12-20",
  name: T("Resham Gully", "रेशम गल्ली", "रेशम गली"), kind: T("Saree and kurta boutique", "साडी आणि कुर्ता बुटीक", "साड़ी और कुर्ता बुटीक"),
  tagline: T("Handloom for Tuesdays, silk for the big days", "रोजसाठी हातमाग, खास दिवसांसाठी रेशीम", "रोज़ के लिए हथकरघा, ख़ास दिनों के लिए रेशम"),
  intro: T("A small shop in Vashi where you can sit, unfold everything and take your time. Blouses are stitched upstairs.", "वाशीतील छोटे दुकान, इथे बसा, सगळे उलगडून पाहा, हवा तेवढा वेळ घ्या. ब्लाउज वरच्या मजल्यावर शिवले जातात.", "वाशी की छोटी सी दुकान, यहाँ बैठिए, सब खोलकर देखिए, आराम से चुनिए। ब्लाउज़ ऊपर की मंज़िल पर सिलते हैं।"),
  hours: days([0, 1, 2, 3, 4, 5, 6], [["11:00", "21:00"]]),
  rates: [
    R("cotton", sarees, T("Cotton handloom", "सुती हातमाग", "सूती हथकरघा"), 1450, { line: T("Soft from the first wash", "पहिल्या धुण्यापासून मऊ", "पहली धुलाई से नरम") }), R("linen", sarees, T("Linen, plain border", "लिनन, साधा काठ", "लिनन, सादा बॉर्डर"), 2600), R("chanderi", sarees, T("Chanderi", "चंदेरी", "चंदेरी"), 3200), R("paithani", sarees, T("Paithani", "पैठणी", "पैठणी"), 9500, { from: true, line: T("Ask to see the pallu", "पदर पाहायला मागा", "पल्लू देखने को कहें") }),
    R("kurta", kurta, T("Block print kurta", "ब्लॉक प्रिंट कुर्ता", "ब्लॉक प्रिंट कुर्ता"), 850), R("set", kurta, T("Kurta set with dupatta", "दुपट्ट्यासह कुर्ता सेट", "दुपट्टे के साथ कुर्ता सेट"), 1950), R("dup", kurta, T("Bandhani dupatta", "बांधणी दुपट्टा", "बंधनी दुपट्टा"), 700, { out: true }),
    R("blouse", stitch, T("Blouse stitching", "ब्लाउज शिलाई", "ब्लाउज़ सिलाई"), 600, { from: true }), R("fall", stitch, T("Fall and pico", "फॉल आणि पिको", "फ़ॉल और पिको"), 120),
  ],
  offers: [{ id: "fall", text: T("Fall and pico free with every saree above ₹2,000", "₹2,000 वरील प्रत्येक साडीवर फॉल आणि पिको मोफत", "₹2,000 से ऊपर की हर साड़ी पर फ़ॉल और पिको मुफ़्त"), till: "2027-03-15" }],
  good: ["alter", "exchange", "delivery", "ac", "parking"], pays: ["cash", "upi", "card"], spoken: ["mr", "hi", "en", "gu"],
  faq: [Q("time", T("How long does a blouse take?", "ब्लाउजला किती दिवस लागतात?", "ब्लाउज़ में कितने दिन लगते हैं?"), T("Five working days. Tell us if there is a wedding.", "पाच कामाचे दिवस. लग्न असेल तर सांगा.", "पाँच कामकाजी दिन। शादी हो तो बताएँ।"))],
  address: T("Shop 7, Example Market, Sector 17, Vashi, Navi Mumbai", "दुकान 7, एक्झाम्पल मार्केट, सेक्टर 17, वाशी, नवी मुंबई", "दुकान 7, एग्ज़ाम्पल मार्केट, सेक्टर 17, वाशी, नवी मुंबई"), landmark: T("Behind the flower sellers", "फुलवाल्यांच्या मागे", "फूल वालों के पीछे"),
};

const cool = T("AC", "एसी", "एसी"), wash = T("Washing machine and fridge", "वॉशिंग मशीन आणि फ्रिज", "वॉशिंग मशीन और फ़्रिज"), area = (id: string, n: Tri) => ({ id, name: n });
const home: Site = {
  ...emptySite("home"), world: "toolbox", phone: "+910000000026", whatsapp: "+910000000026", ratesOn: "2026-12-20",
  name: T("Theek Karo Repairs", "ठीक करो रिपेअर्स", "ठीक करो रिपेयर्स"), kind: T("AC and appliance repair", "एसी आणि उपकरण दुरुस्ती", "एसी और उपकरण मरम्मत"),
  tagline: T("The charge first, then the screwdriver", "आधी शुल्क सांगतो, मग स्क्रू ड्रायव्हर काढतो", "पहले दाम बताते हैं, फिर पेचकस निकालते हैं"),
  intro: T("We repair ACs, fridges and washing machines at your home, from Vashi to Kharghar. You say yes to the charge before we open anything.", "वाशी ते खारघर, तुमच्या घरी येऊन एसी, फ्रिज आणि वॉशिंग मशीन दुरुस्त करतो. काहीही उघडण्याआधी शुल्काला तुमचा होकार घेतो.", "वाशी से खारघर तक, आपके घर आकर एसी, फ़्रिज और वॉशिंग मशीन ठीक करते हैं। कुछ भी खोलने से पहले दाम पर आपकी हाँ लेते हैं।"),
  hours: days([1, 2, 3, 4, 5, 6], [["09:00", "20:00"]]),
  services: [S("ac", "snow", T("AC service and repair", "एसी सर्व्हिस आणि दुरुस्ती", "एसी सर्विस और मरम्मत"), T("Split and window, cleaned with water where you live.", "स्प्लिट आणि विंडो, तुमच्या घरीच पाण्याने स्वच्छ.", "स्प्लिट और विंडो, आपके घर पर ही पानी से साफ़।")), S("wm", "towel", T("Washing machines", "वॉशिंग मशीन", "वॉशिंग मशीन"), T("Not draining, not spinning, or walking across the floor.", "पाणी जात नाही, फिरत नाही किंवा सरकते.", "पानी न निकले, न घूमे या खिसकती जाए।")), S("fr", "clock", T("Fridges", "फ्रिज", "फ़्रिज"), T("We come the same day, so the food is saved.", "त्याच दिवशी येतो, म्हणजे अन्न वाया जात नाही.", "उसी दिन आते हैं, ताकि खाना बच जाए।"))],
  rates: [
    R("visit", undefined, T("Visit and check", "भेट आणि तपासणी", "विज़िट और जाँच"), 300, { mins: 30, line: T("Taken off the bill if we repair it", "दुरुस्ती केल्यास बिलातून वजा", "मरम्मत करवाएँ तो बिल से घट जाता है") }),
    R("svc", cool, T("AC service", "एसी सर्व्हिस", "एसी सर्विस"), 600, { mins: 60 }), R("gas", cool, T("Gas refill", "गॅस रिफिल", "गैस रीफ़िल"), 2500, { mins: 90, from: true }), R("move", cool, T("Take down and fit again", "काढणे आणि पुन्हा बसवणे", "उतारना और दोबारा लगाना"), 1800, { mins: 180, from: true }),
    R("wmr", wash, T("Washing machine repair", "वॉशिंग मशीन दुरुस्ती", "वॉशिंग मशीन मरम्मत"), 500, { mins: 60, from: true }), R("frr", wash, T("Fridge repair", "फ्रिज दुरुस्ती", "फ़्रिज मरम्मत"), 600, { mins: 60, from: true }),
  ],
  areas: [area("vashi", T("Vashi", "वाशी", "वाशी")), area("nerul", T("Nerul", "नेरूळ", "नेरुल")), area("sea", T("Seawoods", "सीवूड्स", "सीवुड्स")), area("bela", T("Belapur", "बेलापूर", "बेलापुर")), area("khar", T("Kharghar", "खारघर", "खारघर")), area("san", T("Sanpada", "सानपाडा", "सानपाड़ा"))],
  doctors: [person("dev", T("Dev Namuna", "देव नमुना", "देव नमूना"), T("Comes to your door", "तुमच्या घरी येतात", "आपके घर आते हैं"), "ITI, refrigeration and AC")],
  good: ["warranty", "sameday", "tools", "small", "gstbill"], pays: ["cash", "upi"], spoken: ["hi", "mr", "en"],
  faq: [Q("part", T("Do you bring spare parts?", "सुटे भाग आणता का?", "पुर्ज़े साथ लाते हैं?"), T("The usual ones, yes. For others we show you the price first.", "नेहमीचे हो. इतरांसाठी आधी दर दाखवतो.", "आम पुर्ज़े हाँ। बाक़ी का दाम पहले दिखाते हैं।"))],
  address: T("Sector 11, Nerul, Navi Mumbai", "सेक्टर 11, नेरूळ, नवी मुंबई", "सेक्टर 11, नेरुल, नवी मुंबई"), landmark: none,
};

const other: Site = {
  ...emptySite("other"), world: "bazaar", phone: "+910000000027", whatsapp: "+910000000027", ratesOn: "2026-12-20",
  name: T("Click Kaka Photos", "क्लिक काका फोटो", "क्लिक काका फ़ोटो"), kind: T("Family photographer", "कौटुंबिक फोटोग्राफर", "फ़ैमिली फ़ोटोग्राफ़र"),
  tagline: T("Birthdays, naming days and the good chaos between", "वाढदिवस, बारसे आणि मधला सगळा गोड गोंधळ", "जन्मदिन, नामकरण और बीच की प्यारी हलचल"),
  intro: T("One photographer, two cameras, no stage lights. We come to your home or hall anywhere in Navi Mumbai.", "एक फोटोग्राफर, दोन कॅमेरे, स्टेज लाइट नाही. नवी मुंबईत कुठेही घरी किंवा हॉलवर येतो.", "एक फ़ोटोग्राफ़र, दो कैमरे, कोई स्टेज लाइट नहीं। नवी मुंबई में कहीं भी घर या हॉल पर आते हैं।"),
  hours: days([0, 2, 3, 4, 5, 6], [["10:00", "19:00"]]),
  services: [S("bday", "gift", T("Birthdays", "वाढदिवस", "जन्मदिन"), T("Three hours, from the balloons to the last guest.", "तीन तास, फुग्यांपासून शेवटच्या पाहुण्यापर्यंत.", "तीन घंटे, ग़ुब्बारों से आख़िरी मेहमान तक।")), S("name", "heart", T("Naming days", "बारसे", "नामकरण"), T("Quiet, close and without a flash.", "शांतपणे, जवळून, फ्लॅशशिवाय.", "शांति से, पास से, बिना फ़्लैश।")), S("print", "book", T("Printed albums", "छापील अल्बम", "छपे एल्बम"), T("Thirty pages, ready in two weeks.", "तीस पाने, दोन आठवड्यांत तयार.", "तीस पन्ने, दो हफ़्ते में तैयार।"))],
  rates: [R("h3", undefined, T("Three hours, 100 photos", "तीन तास, 100 फोटो", "तीन घंटे, 100 फ़ोटो"), 6000, { mins: 180 }), R("day", undefined, T("Full day", "पूर्ण दिवस", "पूरा दिन"), 14000, { mins: 480 }), R("album", undefined, T("Album of 30 pages", "30 पानांचा अल्बम", "30 पन्नों का एल्बम"), 3500)],
  doctors: [person("kaka", T("Ramesh Namuna", "रमेश नमुना", "रमेश नमूना"), T("Behind the camera", "कॅमेऱ्यामागे", "कैमरे के पीछे"))], good: ["atyours", "kids"], pays: ["upi", "netbank"], spoken: ["mr", "hi", "en"],
  address: T("Sector 6, Sanpada, Navi Mumbai", "सेक्टर 6, सानपाडा, नवी मुंबई", "सेक्टर 6, सानपाड़ा, नवी मुंबई"), landmark: none,
};
export const TRADE_SAMPLES: Record<Exclude<TradeId, "clinic">, Site> = { salon, classes, food, gym, shop, home, other };
