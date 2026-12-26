import type { Head, HeadId, Plan, Rich, Site, Sizes, TradeId, Tri, Way } from "./types.ts";
// What the drawn page adds to each made-up business: its idea, its tools and its headings. Nothing here is a real business.
const T = (en: string, mr: string, hi: string): Tri => ({ en, mr, hi });
const H = (h: Tri, p: Tri = T("", "", "")): Head => ({ h, p });
const W = (id: string, text: Tri, note: Tri, picks: string[], room = ""): Way => ({ id, text, note, picks, room });
const N = (id: string, before: number, text: Tri) => ({ id, before, text });
const none = T("", "", "");
type Extra = { rich: Rich; sizes?: Sizes; at?: Record<string, (number | null)[]>; finder?: Site["finder"]; plan?: Plan; heads: Partial<Record<HeadId, Head>>; hidden?: Site["hidden"]; order?: Site["order"] };
const rich = (idea: Rich["idea"], cast: string, place: Rich["place"], light: Rich["light"], family: Rich["family"], frame: Rich["frame"], shape: Rich["shape"], dress: Rich["dress"], seed: number): Rich => ({ idea, cast, place, light, family, frame, shape, dress, seed });

export const EXTRA: Record<TradeId, Extra> = {
  clinic: {
    rich: rich("tree", "neem", "lane", "dawn", "peepal", "right", "round", "fields", 5),
    finder: { ask: T("What brings you here?", "आज काय काम आहे?", "आज किसलिए आए हैं?"), ways: [
      W("f1", T("My first visit", "माझी पहिली भेट", "मेरी पहली विज़िट"), T("Bring old prescriptions and reports, and the medicines you take now.", "जुनी प्रिस्क्रिप्शन, रिपोर्ट आणि आता घेत असलेली औषधे सोबत आणा.", "पुराने पर्चे, रिपोर्ट और अभी चल रही दवाइयाँ साथ लाएँ।"), ["first"]),
      W("f2", T("The doctor asked me to return", "डॉक्टरांनी पुन्हा बोलावले आहे", "डॉक्टर ने दोबारा बुलाया है"), T("Within 7 days of your last visit you pay the lower charge.", "मागच्या भेटीपासून 7 दिवसांत आल्यास कमी शुल्क.", "पिछली विज़िट के 7 दिन के अंदर आएँ तो शुल्क कम है।"), ["again"]),
      W("f3", T("A vaccine", "लस घ्यायची आहे", "टीका लगवाना है"), T("Tuesday and Saturday mornings.", "मंगळवार आणि शनिवार सकाळी.", "मंगलवार और शनिवार सुबह।"), ["vaccine"]),
      W("f4", T("A dressing or stitches", "ड्रेसिंग किंवा टाके", "ड्रेसिंग या टाँके"), T("Come at any time we are open.", "क्लिनिक सुरू असताना कधीही या.", "क्लिनिक खुला हो तब कभी भी आएँ।"), ["dress", "dsmall", "dbig"]),
      W("f5", T("Someone who can’t travel", "जे क्लिनिकला येऊ शकत नाहीत", "जो क्लिनिक तक नहीं आ सकते"), T("Call us first, so we can plan the round.", "आधी फोन करा, म्हणजे भेटींची वेळ ठरवता येईल.", "पहले फ़ोन करें, ताकि समय तय हो सके।"), ["home"]),
    ] },
    heads: { timings: H(T("Come in the morning, or once it cools", "सकाळी या, किंवा उन्हे उतरल्यावर", "सुबह आएँ, या धूप ढलने पर")), finder: H(T("What brings you here?", "आज काय काम आहे?", "आज किसलिए आए हैं?")), rates: H(T("Every charge, before you sit down", "बसण्याआधीच प्रत्येक शुल्क", "बैठने से पहले हर शुल्क"), T("The same list hangs on our wall, in all three languages.", "हीच यादी आमच्या भिंतीवर, तिन्ही भाषांत आहे.", "यही सूची हमारी दीवार पर, तीनों भाषाओं में है।")), services: H(T("For the whole family, on one street", "संपूर्ण कुटुंबासाठी, एकाच रस्त्यावर", "पूरे परिवार के लिए, एक ही गली में")), doctors: H(T("Who you will meet", "तुम्हाला कोण भेटेल", "आप किनसे मिलेंगे")), find: H(T("Walk in from the main road", "मुख्य रस्त्यावरून आत या", "मुख्य सड़क से अंदर आएँ")) },
  },
  salon: {
    rich: rich("mirror", "unisex", "towers", "dusk", "jamun", "left", "leaf", "fields", 12),
    sizes: { ask: T("How long is your hair?", "तुमचे केस किती लांब आहेत?", "आपके बाल कितने लंबे हैं?"), steps: [T("Above the shoulder", "खांद्याच्या वर", "कंधे से ऊपर"), T("To the shoulder", "खांद्यापर्यंत", "कंधे तक"), T("Down to the waist", "कमरेपर्यंत", "कमर तक")] },
    at: { wcut: [500, 600, 750], col: [1800, 2600, 3800], spa: [700, 900, 1300] },
    finder: { ask: T("How much time do you have?", "तुमच्याकडे किती वेळ आहे?", "आपके पास कितना समय है?"), ways: [
      W("a", T("Ten minutes before work", "कामाआधी दहा मिनिटे", "काम से पहले दस मिनट"), T("Walk in. These need no booking before noon.", "थेट या. दुपारी 12 आधी यांना बुकिंग लागत नाही.", "सीधे आ जाएँ। दोपहर 12 से पहले इनके लिए बुकिंग नहीं चाहिए।"), ["thr", "beard", "nail"]), W("b", T("A lunch break", "जेवणाची सुट्टी", "लंच ब्रेक"), T("In and out inside an hour.", "एका तासात सगळे पूर्ण.", "एक घंटे में सब पूरा।"), ["wcut", "mcut", "clean"]),
      W("c", T("A slow afternoon", "निवांत दुपार", "फ़ुर्सत की दोपहर"), T("Hands, feet and hair together, one after the other.", "हात, पाय आणि केस, एकामागून एक.", "हाथ, पैर और बाल, एक के बाद एक।"), ["mani", "pedi", "spa"]), W("d", T("The day before a function", "समारंभाच्या आदल्या दिवशी", "फ़ंक्शन से एक दिन पहले"), T("Get your colour done a week earlier. This is only the finish.", "कलर आठवडाभर आधी करा. हे शेवटचे काम आहे.", "कलर एक हफ़्ता पहले करवाएँ। यह आख़िरी टच है।"), ["fac", "thr", "nail"]),
    ] },
    plan: { title: T("Work back from the big day", "मोठ्या दिवसापासून मागे मोजा", "बड़े दिन से पीछे गिनिए"), what: T("Date of the function", "समारंभाची तारीख", "फ़ंक्शन की तारीख"), steps: [N("p1", 10, T("Colour, so it has time to settle", "कलर, म्हणजे तो नीट बसेल", "कलर, ताकि जम जाए")), N("p2", 5, T("Facial and clean-up", "फेशियल आणि क्लीन-अप", "फ़ेशियल और क्लीन-अप")), N("p3", 2, T("Manicure and pedicure", "मॅनिक्युअर आणि पेडिक्युअर", "मैनिक्योर और पेडिक्योर")), N("p4", 1, T("Hair spa and threading", "हेअर स्पा आणि थ्रेडिंग", "हेयर स्पा और थ्रेडिंग")), N("p5", 0, T("Blow-dry, two hours before you leave", "निघण्याच्या दोन तास आधी ब्लो-ड्राय", "निकलने से दो घंटे पहले ब्लो-ड्राई"))] },
    heads: { finder: H(T("How much time do you have?", "तुमच्याकडे किती वेळ आहे?", "आपके पास कितना समय है?")), rates: H(T("Set your length, then tick", "लांबी ठरवा, मग निवडा", "लंबाई चुनें, फिर टिक करें"), T("Longer hair takes more time and more colour, so three prices move with it.", "लांब केसांना वेळ आणि कलर जास्त लागतो, म्हणून तीन किमती बदलतात.", "लंबे बालों में समय और कलर ज़्यादा लगता है, इसलिए तीन दाम बदलते हैं।")), timings: H(T("Pick your chair", "तुमची खुर्ची निवडा", "अपनी कुर्सी चुनें")), doctors: H(T("Whose hands you’re in", "तुमचे केस कोणाच्या हाती", "आपके बाल किसके हाथों में")), find: H(T("Up the stairs, past the bread", "जिन्यावरून वर, बेकरीच्या पुढे", "सीढ़ियों से ऊपर, बेकरी के आगे")) },
  },
  classes: {
    rich: rich("kites", "maths", "towers", "day", "samudra", "right", "leaf", "fields", 21),
    finder: { ask: T("Where does it go wrong?", "अडचण कुठे येते?", "दिक़्क़त कहाँ आती है?"), ways: [
      W("a", T("The basics never settled", "पाया कच्चा राहिला", "नींव कच्ची रह गई"), T("We go back as far as we need to, even to class 6.", "गरज असेल तितके मागे जातो, अगदी सहावीपर्यंतही.", "जितना पीछे जाना पड़े जाते हैं, कक्षा 6 तक भी।"), ["eight"]), W("b", T("Boards are this year", "यंदा बोर्डाची परीक्षा आहे", "इस साल बोर्ड है"), T("Maths and science on alternate evenings, so there is time to practise.", "गणित आणि विज्ञान एकाआड एक संध्याकाळी, म्हणजे सरावाला वेळ मिळतो.", "गणित और विज्ञान एक दिन छोड़कर, ताकि अभ्यास का समय मिले।"), ["ten", "tensci"]),
      W("c", T("Knows it, then loses marks", "येते, पण गुण जातात", "आता है, पर नंबर कट जाते हैं"), T("Timed papers every Saturday, and we go through each mistake.", "दर शनिवारी वेळ लावून पेपर, आणि प्रत्येक चूक समजावतो.", "हर शनिवार समय के साथ पेपर, और हर ग़लती समझाते हैं।"), ["sat"]), W("d", T("Class 9, both subjects", "नववी, दोन्ही विषय", "कक्षा 9, दोनों विषय"), T("One batch, four evenings a week.", "एकच बॅच, आठवड्यात चार संध्याकाळ.", "एक ही बैच, हफ़्ते में चार शाम।"), ["nine"]),
    ] },
    plan: { title: T("Let the string out slowly before the boards", "बोर्डाआधी मांजा हळूहळू सोडा", "बोर्ड से पहले डोर धीरे-धीरे छोड़ें"), what: T("Date of the first paper", "पहिल्या पेपरची तारीख", "पहले पेपर की तारीख"), steps: [N("p1", 90, T("Every chapter done once", "प्रत्येक धडा एकदा पूर्ण", "हर अध्याय एक बार पूरा")), N("p2", 60, T("First full paper, with a clock", "घड्याळ लावून पहिला पूर्ण पेपर", "घड़ी के साथ पहला पूरा पेपर")), N("p3", 30, T("Only the chapters that went wrong", "फक्त चुकलेले धडे", "सिर्फ़ वे अध्याय जो ग़लत हुए")), N("p4", 7, T("One old paper a day", "रोज एक जुना पेपर", "रोज़ एक पुराना पेपर")), N("p5", 1, T("Books closed by evening", "संध्याकाळी पुस्तके बंद", "शाम तक किताबें बंद"))] },
    heads: { batches: H(T("Six evenings, five kites in the air", "सहा संध्याकाळ, पाच पतंग हवेत", "छह शामें, पाँच पतंगें हवा में"), T("Tap a kite to see its fee, then sit in on one class free.", "पतंगावर टॅप करून फी पहा, मग एका क्लासला मोफत बसा.", "पतंग पर टैप करके फ़ीस देखें, फिर एक क्लास मुफ़्त बैठें।")), finder: H(T("Where does it go wrong?", "अडचण कुठे येते?", "दिक़्क़त कहाँ आती है?")), services: H(T("How a week goes here", "इथला आठवडा कसा जातो", "यहाँ हफ़्ता कैसे बीतता है")), doctors: H(T("Who holds the string", "दोर कोणाच्या हाती", "डोर किसके हाथ में")), rates: H(T("Two more things you pay for", "आणखी दोन खर्च", "दो और ख़र्च")), find: H(T("Two floors up, facing the library", "दोन मजले वर, ग्रंथालयासमोर", "दो मंज़िल ऊपर, लाइब्रेरी के सामने")) },
  },
  food: {
    rich: rich("pour", "chai", "train", "dawn", "tamba", "right", "arch", "fields", 9),
    finder: { ask: T("How hungry are you?", "किती भूक लागली आहे?", "कितनी भूख लगी है?"), ways: [
      W("a", T("Just passing by", "नुसताच जाता जाता", "बस गुज़र रहे थे"), T("Two sips and the next local.", "दोन घोट आणि पुढची लोकल.", "दो घूँट और अगली लोकल।"), ["cut", "bun"]), W("b", T("I missed breakfast", "नाश्ता राहिला", "नाश्ता छूट गया"), T("Eggs done soft, toast done hard.", "मऊ अंडी, कडक टोस्ट.", "नरम अंडे, कड़क टोस्ट।"), ["akuri", "irani"]), W("c", T("Properly hungry", "कडकडून भूक", "ज़ोर की भूख"), T("Both come with extra pav if you ask.", "मागितल्यास जादा पाव मिळतो.", "माँगने पर एक्स्ट्रा पाव मिलता है।"), ["misal", "keema"]), W("d", T("Only something sweet", "फक्त काहीतरी गोड", "बस कुछ मीठा"), T("The mawa cake is baked at six.", "मावा केक सकाळी सहाला बनतो.", "मावा केक सुबह छह बजे बनता है।"), ["mawa", "shrik"]),
    ] },
    heads: { finder: H(T("How hungry are you?", "किती भूक लागली आहे?", "कितनी भूख लगी है?")), rates: H(T("Fill the tray", "ट्रे भरा", "ट्रे भरिए"), T("Every glass you add turns up on the left. Send the order on WhatsApp and pay here.", "जोडलेला प्रत्येक ग्लास डावीकडे दिसेल. ऑर्डर WhatsApp वर पाठवा, पैसे इथे द्या.", "जो भी जोड़ेंगे, बाईं ओर दिखेगा। ऑर्डर WhatsApp पर भेजें, पैसे यहाँ दें।")), timings: H(T("From the first local to the last", "पहिल्या लोकलपासून शेवटच्या लोकलपर्यंत", "पहली लोकल से आख़िरी लोकल तक")), good: H(T("Small things worth knowing", "छोट्या पण कामाच्या गोष्टी", "छोटी पर काम की बातें")), find: H(T("Two minutes from platform one", "प्लॅटफॉर्म एकपासून दोन मिनिटे", "प्लेटफ़ॉर्म एक से दो मिनट")) },
  },
  gym: {
    rich: rich("rep", "yoga", "sea", "dawn", "kokum", "left", "round", "paper", 17),
    finder: { ask: T("How did you wake up today?", "आज कसे उठलात?", "आज कैसे उठे?"), ways: [
      W("a", T("Stiff", "अंग आखडले आहे", "अकड़न के साथ"), T("Start here. Nobody touches their toes on day one.", "इथून सुरुवात करा. पहिल्या दिवशी कोणीच पायाची बोटे पकडत नाही.", "यहाँ से शुरू करें। पहले दिन कोई पैर की उँगलियाँ नहीं छूता।"), ["first"]), W("b", T("Ready to move", "हालचालीसाठी तयार", "हिलने-डुलने को तैयार"), T("Twelve rounds as the sun comes up.", "सूर्य उगवताना बारा फेऱ्या.", "सूरज निकलते हुए बारह चक्र।"), ["dawn"]), W("c", T("Already thinking about the desk", "आताच ऑफिसचा विचार", "अभी से दफ़्तर की सोच"), T("Come straight from work. We keep mats here.", "ऑफिसमधून थेट या. मॅट इथे असतात.", "सीधे दफ़्तर से आएँ। मैट यहीं हैं।"), ["desk"]),
      W("d", T("With children on the bed", "मुले अंगावर उड्या मारत", "बच्चों के साथ"), T("Bring them on Saturday.", "शनिवारी त्यांनाही आणा.", "शनिवार को उन्हें भी लाएँ।"), ["family"]), W("e", T("I would rather sit", "बसूनच करायचे आहे", "बैठकर ही करना है"), T("The whole class is done on a chair, or holding one.", "संपूर्ण वर्ग खुर्चीवर किंवा खुर्ची धरून.", "पूरी क्लास कुर्सी पर या कुर्सी पकड़कर।"), ["senior"]),
    ] },
    heads: { batches: H(T("Follow the sun through the week", "आठवडाभर सूर्यासोबत", "पूरे हफ़्ते सूरज के साथ"), T("Tell us when you are free and the classes that fit step forward.", "तुमची मोकळी वेळ सांगा, बसणारे वर्ग पुढे येतील.", "अपना ख़ाली समय बताएँ, सही क्लास सामने आ जाएँगी।")), finder: H(T("How did you wake up today?", "आज कसे उठलात?", "आज कैसे उठे?")), rates: H(T("One class or a whole season", "एक क्लास किंवा पूर्ण हंगाम", "एक क्लास या पूरा मौसम")), doctors: H(T("Who counts the breaths", "श्वास कोण मोजते", "साँसें कौन गिनता है")), find: H(T("Up on the terrace", "वर टेरेसवर", "ऊपर टेरेस पर")) },
  },
  shop: {
    rich: rich("shutter", "cloth", "market", "day", "rani", "left", "square", "fields", 23),
    finder: { ask: T("What is the occasion?", "काय निमित्त आहे?", "क्या मौक़ा है?"), ways: [
      W("a", T("An ordinary Tuesday", "साधा मंगळवार", "एक आम मंगलवार"), T("Cotton that needs no ironing if you hang it wet.", "ओले असताना वाळत घातल्यास इस्त्री लागत नाही.", "गीला टाँग दें तो इस्त्री की ज़रूरत नहीं।"), ["cotton", "kurta"]), W("b", T("Office, and dinner after", "ऑफिस आणि मग डिनर", "दफ़्तर, फिर डिनर"), T("Plain borders that go with one good blouse.", "एका चांगल्या ब्लाउजवर शोभणारे साधे काठ.", "सादे बॉर्डर जो एक अच्छे ब्लाउज़ पर जँचें।"), ["linen", "set"]),
      W("c", T("A friend’s wedding", "मैत्रिणीचे लग्न", "सहेली की शादी"), T("Light enough to dance in.", "नाचता येईल इतकी हलकी.", "इतनी हल्की कि नाच सकें।"), ["chanderi", "dup"]), W("d", T("A wedding at home", "घरचे लग्न", "घर की शादी"), T("Bring your mother. We will need the whole counter.", "आईला घेऊन या. संपूर्ण काउंटर लागेल.", "माँ को साथ लाएँ। पूरा काउंटर लगेगा।"), ["paithani", "blouse", "fall"]),
    ] },
    plan: { title: T("Count back from the function", "समारंभापासून मागे मोजा", "फ़ंक्शन से पीछे गिनें"), what: T("Date of the function", "समारंभाची तारीख", "फ़ंक्शन की तारीख"), steps: [N("p1", 14, T("Choose the saree", "साडी निवडा", "साड़ी चुनें")), N("p2", 12, T("Give blouse measurements", "ब्लाउजचे माप द्या", "ब्लाउज़ का नाप दें")), N("p3", 5, T("First fitting", "पहिले फिटिंग", "पहली फ़िटिंग")), N("p4", 2, T("Collect it, fall and pico done", "फॉल-पिकोसह घेऊन जा", "फ़ॉल-पिको के साथ ले जाएँ"))] },
    heads: { finder: H(T("What is the occasion?", "काय निमित्त आहे?", "क्या मौक़ा है?")), rates: H(T("Pull anything off the shelf", "कपाटातून काहीही काढा", "अलमारी से कुछ भी निकालिए"), T("Add what you like. We pack it, and you see it here before you pay.", "आवडेल ते जोडा. आम्ही बांधून ठेवतो, पैसे देण्याआधी इथे येऊन पाहा.", "जो पसंद हो जोड़ें। हम बाँधकर रखते हैं, पैसे देने से पहले यहाँ देख लें।")), timings: H(T("When the shutter is up", "शटर कधी उघडे असते", "शटर कब खुला रहता है")), good: H(T("What we do without being asked", "न सांगता आम्ही काय करतो", "बिना कहे हम क्या करते हैं")), find: H(T("Behind the flower sellers", "फुलवाल्यांच्या मागे", "फूलवालों के पीछे")) },
  },
  home: {
    rich: rich("house", "cool", "towers", "day", "sindoor", "right", "leaf", "bold", 14),
    finder: { ask: T("Where is the trouble?", "अडचण कुठे आहे?", "परेशानी कहाँ है?"), ways: [
      W("a", T("AC blows, but not cold", "एसी सुरू, पण थंड नाही", "एसी चलता है, ठंडा नहीं"), T("Mostly it needs a wash. If it is the gas, we show you the reading first.", "बहुतेक वेळा सर्व्हिस लागते. गॅस कमी असेल तर आधी रीडिंग दाखवतो.", "ज़्यादातर सर्विस चाहिए होती है। गैस कम हो तो पहले रीडिंग दिखाते हैं।"), ["visit", "svc", "gas"], "bed"), W("b", T("Washing machine won’t spin", "वॉशिंग मशीन फिरत नाही", "वॉशिंग मशीन नहीं घूमती"), T("Leave the clothes in. We drain it for you.", "कपडे आत राहू द्या. पाणी आम्ही काढतो.", "कपड़े अंदर रहने दें। पानी हम निकाल देंगे।"), ["visit", "wmr"], "bath"),
      W("c", T("Fridge has gone warm", "फ्रिज थंड होत नाही", "फ़्रिज ठंडा नहीं कर रहा"), T("Keep the door shut. We come the same day.", "दार बंद ठेवा. आम्ही त्याच दिवशी येतो.", "दरवाज़ा बंद रखें। हम उसी दिन आते हैं।"), ["visit", "frr"], "kitchen"), W("d", T("We are moving house", "आम्ही घर बदलतोय", "हम घर बदल रहे हैं"), T("Tell us both addresses and we do both ends.", "दोन्ही पत्ते सांगा, दोन्हीकडचे काम आम्ही करतो.", "दोनों पते बताएँ, दोनों तरफ़ का काम हम करेंगे।"), ["move"], "living"),
    ] },
    heads: { finder: H(T("Where is the trouble?", "अडचण कुठे आहे?", "परेशानी कहाँ है?"), T("Tap the room, or pick from the list. You see the charge before anyone rings the bell.", "खोलीवर टॅप करा किंवा यादीतून निवडा. बेल वाजण्याआधीच शुल्क दिसेल.", "कमरे पर टैप करें या सूची से चुनें। घंटी बजने से पहले दाम दिखेगा।")), services: H(T("Three machines, done properly", "तीन यंत्रे, नीट दुरुस्त", "तीन मशीनें, ठीक से")), rates: H(T("What it costs, before we open it", "उघडण्याआधीच किंमत", "खोलने से पहले दाम")), areas: H(T("How far the van goes", "आमची गाडी कुठवर जाते", "हमारी गाड़ी कहाँ तक जाती है")), timings: H(T("Pick an hour you’ll be home", "घरी असाल ती वेळ निवडा", "जब घर पर हों, वह समय चुनें")), doctors: H(T("Who rings the bell", "बेल कोण वाजवणार", "घंटी कौन बजाएगा")) },
  },
  other: {
    rich: rich("road", "camera", "hills", "dusk", "haldi", "right", "arch", "fields", 32),
    finder: { ask: T("What are we celebrating?", "काय साजरे करतोय?", "क्या मना रहे हैं?"), ways: [
      W("a", T("A birthday", "वाढदिवस", "जन्मदिन"), T("We come before the balloons are up.", "फुगे लावण्याआधीच येतो.", "ग़ुब्बारे लगने से पहले आ जाते हैं।"), ["h3", "bday"]), W("b", T("A naming day", "बारसे", "नामकरण"), T("No flash near the baby.", "बाळाजवळ फ्लॅश नाही.", "बच्चे के पास फ़्लैश नहीं।"), ["h3", "name"]), W("c", T("Everyone, all day", "सगळे, दिवसभर", "सब लोग, पूरा दिन"), T("Two cameras and one lunch, please.", "दोन कॅमेरे आणि एक जेवण.", "दो कैमरे और एक खाना।"), ["day"]), W("d", T("Something for the shelf", "घरात ठेवण्यासाठी काहीतरी", "घर में सजाने को कुछ"), T("Pick your 60 favourites and we lay them out.", "तुमचे आवडते 60 फोटो निवडा, आम्ही मांडणी करतो.", "अपनी पसंद की 60 तस्वीरें चुनें, हम सजा देंगे।"), ["album", "print"]),
    ] },
    plan: { title: T("Milestones before the party", "समारंभाआधीचे मैलाचे दगड", "पार्टी से पहले के पड़ाव"), what: T("Date of the party", "समारंभाची तारीख", "पार्टी की तारीख"), steps: [N("p1", 21, T("Hold the date with us", "तारीख राखून ठेवा", "तारीख़ पक्की करें")), N("p2", 7, T("Send the names who must be in a photo", "फोटोत हवेतच अशा लोकांची नावे पाठवा", "जिनकी तस्वीर ज़रूरी है, उनके नाम भेजें")), N("p3", 1, T("Tell us where the best light falls", "घरात उजेड कुठे छान येतो ते सांगा", "घर में अच्छी रोशनी कहाँ आती है, बताएँ")), N("p4", 0, T("We arrive an hour early", "आम्ही एक तास आधी येतो", "हम एक घंटा पहले पहुँचते हैं"))] },
    heads: { finder: H(T("What are we celebrating?", "काय साजरे करतोय?", "क्या मना रहे हैं?")), services: H(T("What rides on the carrier", "कॅरिअरवर काय काय", "कैरियर पर क्या-क्या")), rates: H(T("Three ways to book me", "बुक करण्याचे तीन मार्ग", "बुक करने के तीन तरीक़े")), timings: H(T("Name the day", "दिवस सांगा", "दिन बताइए")), doctors: H(T("Who is behind the camera", "कॅमेऱ्यामागे कोण", "कैमरे के पीछे कौन")), find: H(T("I start from here", "इथून निघायचे असते", "यहीं से निकलना होता है")) },
  },
};
/** A made-up business with its drawn page put on. */
export function dressed(s: Site, more: Partial<Rich> = {}): Site {
  const x = EXTRA[s.trade];
  return { ...s, rich: { ...x.rich, ...more }, sizes: x.sizes ?? { ask: none, steps: [] }, finder: x.finder ?? { ask: none, ways: [] }, plan: x.plan ?? { title: none, what: none, steps: [] }, heads: x.heads, rates: s.rates.map((r) => (x.at?.[r.id] ? { ...r, at: x.at[r.id] } : r)) };
}

/** Headings that speak of the drawing itself. They stay behind when the same words are shown with another drawing. */
const TIED: Partial<Record<TradeId, HeadId[]>> = { classes: ["batches", "doctors", "plan"], food: ["rates"], shop: ["timings"], other: ["services", "plan", "find"], gym: ["batches"], salon: ["timings"], clinic: ["find"] };
export type SampleLook = { id: string; title: string; rich: Rich; name: Tri; tagline: Tri };
const S = (id: string, title: string, r: Rich, name: Tri, tagline: Tri): SampleLook => ({ id, title, rich: r, name, tagline });
/** Three pages for each kind that share nothing but the facts, to show how far apart two sites can be. The first is the full sample above. */
const MORE: Record<TradeId, SampleLook[]> = {
  clinic: [
    S("chhatri", "Umbrellas in the lane", rich("rain", "rain", "market", "day", "barkha", "left", "arch", "paper", 8), T("Barsaat Clinic", "बरसात क्लिनिक", "बरसात क्लिनिक"), T("Fever in the rains? Walk in from the market", "पावसात ताप? बाजारातून थेट या", "बारिश में बुखार? बाज़ार से सीधे आएँ")),
    S("gulmohar", "Under the gulmohar", rich("tree", "gulmohar", "garden", "dusk", "sindoor", "left", "leaf", "fields", 11), T("Gulmohar Clinic", "गुलमोहर क्लिनिक", "गुलमोहर क्लिनिक"), T("Evening hours, for people who work all day", "दिवसभर काम करणाऱ्यांसाठी संध्याकाळची वेळ", "दिन भर काम करने वालों के लिए शाम का समय")),
  ],
  salon: [
    S("veni", "The long braid", rich("hair", "mogra", "sea", "day", "aboli", "right", "round", "fields", 3), T("Veni Hair Room", "वेणी हेअर रूम", "वेणी हेयर रूम"), T("Come with tangles, leave with a braid", "गुंता घेऊन या, वेणी घालून जा", "उलझे बाल लाएँ, चोटी बनवाकर जाएँ")),
    S("mehendi", "The painted hand", rich("hand", "bridal", "lane", "dusk", "rani", "right", "arch", "bold", 6), T("Mehendi Galli", "मेहंदी गल्ली", "मेहंदी गली"), T("Both hands full, the night before", "आदल्या रात्री, दोन्ही हात भरून", "एक रात पहले, दोनों हाथ भरकर")),
  ],
  classes: [
    S("cycle", "Books on a bicycle", rich("road", "books", "farm", "dawn", "kesar", "left", "round", "paper", 15), T("Saraswati Home Tuitions", "सरस्वती होम ट्यूशन्स", "सरस्वती होम ट्यूशन"), T("The teacher comes to your door", "शिक्षक तुमच्या दारी येतात", "टीचर आपके दरवाज़े तक आते हैं")),
    S("banyan", "School under the banyan", rich("tree", "banyan", "hills", "day", "mogra", "left", "square", "fields", 19), T("Vadachi Shala", "वडाची शाळा", "वड़ की पाठशाला"), T("Small groups, and time to think", "छोटे गट, आणि विचार करायला वेळ", "छोटे ग्रुप, और सोचने का समय")),
  ],
  food: [
    S("cakes", "Cakes behind the shutter", rich("shutter", "cakes", "lane", "dusk", "aboli", "left", "round", "fields", 25), T("Vanilla Galli", "व्हॅनिला गल्ली", "वनीला गली"), T("Out of the oven at four, gone by seven", "चारला ओव्हनमधून, सातला संपले", "चार बजे ओवन से, सात बजे ख़त्म")),
    S("tiffin", "Tiffins on the road", rich("road", "tiffin", "train", "day", "neel", "right", "square", "bold", 27), T("Dabba Didi", "डब्बा दीदी", "डब्बा दीदी"), T("Home food, before the lunch bell", "जेवणाच्या सुट्टीआधी घरचे जेवण", "लंच की घंटी से पहले घर का खाना")),
  ],
  gym: [
    S("iron", "Counting the reps", rich("rep", "gym", "towers", "dusk", "haldi", "right", "square", "bold", 29), T("Loha Lane Gym", "लोहा लेन जिम", "लोहा लेन जिम"), T("Heavy things, light company", "वजन जड, सोबत हलकीफुलकी", "वज़न भारी, साथ हल्का-फुल्का")),
    S("dance", "Everybody dance", rich("rep", "dance", "garden", "day", "jamun", "middle", "leaf", "fields", 30), T("Thumka Studio", "ठुमका स्टुडिओ", "ठुमका स्टूडियो"), T("Two left feet are welcome", "पाय जमत नसले तरी या", "क़दम न मिलें तो भी आइए")),
  ],
  shop: [
    S("books", "The bookshop", rich("shutter", "books", "sea", "dusk", "samudra", "right", "arch", "paper", 34), T("Paan Paan Books", "पान पान बुक्स", "पन्ना पन्ना बुक्स"), T("Sit on the step and read a chapter", "पायरीवर बसा, एक प्रकरण वाचा", "सीढ़ी पर बैठें, एक अध्याय पढ़ें")),
    S("plants", "Plants by bicycle", rich("road", "plants", "garden", "dawn", "mogra", "left", "round", "fields", 37), T("Kundi and Co.", "कुंडी अँड कंपनी", "गमला एंड कंपनी"), T("Green things for small balconies", "छोट्या बाल्कनीसाठी हिरवाई", "छोटी बालकनी के लिए हरियाली")),
  ],
  home: [
    S("water", "Taps and tanks", rich("house", "water", "lane", "day", "samudra", "left", "round", "fields", 39), T("Nal Dada Plumbing", "नळ दादा प्लंबिंग", "नल दादा प्लंबिंग"), T("That drip at night? Tell us the room", "रात्रीचा ठिबकणारा नळ? खोली सांगा", "रात को टपकता नल? कमरा बताइए")),
    S("paint", "Colour on wheels", rich("road", "paint", "towers", "dusk", "kesar", "right", "square", "bold", 41), T("Rang Wale", "रंगवाले", "रंगवाले"), T("Two walls or ten, dry by dinner", "दोन भिंती किंवा दहा, रात्रीपर्यंत कोरड्या", "दो दीवारें या दस, रात तक सूखी")),
  ],
  other: [
    S("flowers", "Petals and umbrellas", rich("rain", "petals", "garden", "day", "rani", "left", "round", "fields", 43), T("Phool Party Decor", "फूल पार्टी डेकोर", "फूल पार्टी डेकोर"), T("We come early and hang the marigolds", "आम्ही लवकर येऊन झेंडू लावतो", "हम जल्दी आकर गेंदे सजाते हैं")),
    S("gifts", "Wrapped and ready", rich("shutter", "gifts", "train", "dusk", "chandni", "right", "leaf", "paper", 45), T("Bandhani Gifts", "बांधणी गिफ्ट्स", "बांधनी गिफ़्ट्स"), T("Bring the name, we wrap the rest", "नाव सांगा, बाकी आम्ही बांधतो", "नाम बताएँ, बाक़ी हम सजाते हैं")),
  ],
};
const FULL: Record<TradeId, [string, string]> = { clinic: ["neem", "The big neem"], salon: ["mirror", "The chair by the mirror"], classes: ["kites", "Kites on a string"], food: ["chai", "The long pour"], gym: ["surya", "Up with the sun"], shop: ["sarees", "The shutter goes up"], home: ["house", "The open house"], other: ["camera", "Camera on a bicycle"] };
export const looksFor = (t: TradeId, base: Site): SampleLook[] => [{ id: FULL[t][0], title: FULL[t][1], rich: EXTRA[t].rich, name: base.name, tagline: base.tagline }, ...MORE[t]];
export const LOOK_IDS = Object.fromEntries((Object.keys(EXTRA) as TradeId[]).map((t) => [t, [FULL[t][0], ...MORE[t].map((x) => x.id)]])) as Record<TradeId, string[]>;
/** The same facts as another business would show them. */
export function lookOf(base: Site, id: string): Site | null {
  const all = looksFor(base.trade, base), at = all.findIndex((x) => x.id === id); if (at < 0) return null;
  const x = all[at], s = dressed(base, x.rich); if (!at) return s;
  const heads = Object.fromEntries(Object.entries(s.heads).filter(([k]) => !TIED[base.trade]?.includes(k as HeadId))), order = [...s.order];
  if (at === 2 && order.length > 4) order.splice(1, 2, order[2], order[1]);
  return { ...s, name: x.name, tagline: x.tagline, letters: "", heads, order, plan: { ...s.plan, title: T("Count back from the day", "त्या दिवसापासून मागे मोजा", "उस दिन से पीछे गिनें") } };
}
