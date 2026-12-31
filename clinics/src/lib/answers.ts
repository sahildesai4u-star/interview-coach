import { APPROVAL_DAYS } from "./workdays.ts";
import { BUILT_FROM, GST, ROOT, SUPPORT, TRIAL_DAYS, WA_OFF, type GstState } from "./config.ts";
import { LANGS, type Lang, type Tri } from "./types.ts";

// What someone asks before signing up, answered in the first sentence, in the three languages. Each answer says what the site and the
// terms really do; the comment beside it names the place, so that whoever changes one of them changes the other too.
// An answer that rests on a fact only Proveo's owner knows (GST, what a site built by us starts at) stays away while that fact is not set in config.ts.

export type Asked = { id: string; q: Tri; a: Tri };
export type Part = { id: string; h: Tri; list: Asked[] };
export type Facts = { /** "₹999", or null while no price has been decided. */ amount: string | null; /** Said after the amount on a test copy. */ note?: string; gst?: GstState; builtFrom?: number; waOff?: boolean };

const T = (en: string, mr: string, hi: string): Tri => ({ en, mr, hi });
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export function parts({ amount: m, note = "", gst = GST, builtFrom = BUILT_FROM, waOff = WA_OFF }: Facts): Part[] {
  const D = TRIAL_DAYS, W = APPROVAL_DAYS;
  const cost: Asked = { id: "cost", q: T("What does it cost to build it myself?", "साइट स्वतः बनवली तर खर्च किती?", "ख़ुद साइट बनाने में कितना ख़र्च आता है?"), // lib/billing.ts, Plan page
    a: m ? T(`Nothing to build it, and nothing for the first ${D} days after you turn it on. After that it is ${m} a month${note}, by Autopay, and you can stop any time.`,
      `साइट बनवायला काहीच लागत नाही, आणि ती सुरू केल्यावर पहिले ${D} दिवसही मोफत. त्यानंतर Autopay ने महिन्याला ${m}, आणि तुम्ही कधीही थांबवू शकता.`,
      `साइट बनाने का कुछ नहीं लगता, और उसे चालू करने के बाद पहले ${D} दिन भी मुफ़्त हैं। उसके बाद Autopay से महीने के ${m}, और आप कभी भी रोक सकते हैं।`)
      : T(`Nothing to build it, and nothing for the first ${D} days after you turn it on. You see the monthly price before you turn on Autopay, and you can stop any time.`,
        `साइट बनवायला काहीच लागत नाही, आणि ती सुरू केल्यावर पहिले ${D} दिवसही मोफत. Autopay चालू करण्याआधी महिन्याची किंमत दिसते, आणि तुम्ही कधीही थांबवू शकता.`,
        `साइट बनाने का कुछ नहीं लगता, और उसे चालू करने के बाद पहले ${D} दिन भी मुफ़्त हैं। Autopay चालू करने से पहले महीने की क़ीमत दिखती है, और आप कभी भी रोक सकते हैं।`) };
  const tax: Asked | null = !gst ? null : { id: "gst", q: T("Is GST added to the price?", "किंमतीवर GST वेगळा लागतो का?", "क्या क़ीमत पर GST अलग से लगता है?"), // the owner's word, config.ts; the emails are in lib/notices.ts
    a: gst === "none" ? T(`No. ${m || "The monthly price"} is the full amount. Proveo isn’t registered for GST, so none is charged, and there is no GST invoice for input credit. After each payment you get an email with the amount and the payment reference.`,
      `नाही. ${m || "महिन्याची किंमत"} हीच पूर्ण रक्कम आहे. Proveo ची GST नोंदणी नाही, त्यामुळे GST घेतला जात नाही आणि इनपुट क्रेडिटसाठी GST बिल मिळत नाही. प्रत्येक पेमेंटनंतर रक्कम आणि पेमेंटचा संदर्भ क्रमांक ईमेलने येतो.`,
      `नहीं। ${m || "महीने की क़ीमत"} ही पूरी रकम है। Proveo का GST रजिस्ट्रेशन नहीं है, इसलिए GST नहीं लिया जाता और इनपुट क्रेडिट के लिए GST बिल नहीं मिलता। हर पेमेंट के बाद रकम और पेमेंट का रेफ़रेंस नंबर ईमेल से आता है।`)
      : T(`No. ${m || "The monthly price"} already includes GST, so nothing is added to it. After each payment you get an email with the amount and the payment reference.`,
        `नाही. ${m || "महिन्याच्या किंमती"}${m ? " मध्ये" : "मध्ये"} GST आधीच धरलेला आहे, त्यामुळे वर काही लागत नाही. प्रत्येक पेमेंटनंतर रक्कम आणि पेमेंटचा संदर्भ क्रमांक ईमेलने येतो.`,
        `नहीं। ${m || "महीने की क़ीमत"} में GST पहले से शामिल है, इसलिए ऊपर से कुछ नहीं जुड़ता। हर पेमेंट के बाद रकम और पेमेंट का रेफ़रेंस नंबर ईमेल से आता है।`) };
  const money: Asked[] = [cost, ...(tax ? [tax] : []),
    { id: "extra", q: T("Does anything else cost extra?", "याशिवाय आणखी काही खर्च आहे का?", "क्या इसके अलावा कोई और ख़र्च है?"), // Terms: Orders, Your address. The AI's daily limit: api/clinic/[id]/ai
      a: T(`No. The monthly price covers your address under ${ROOT}, hosting, the security certificate, changes by AI up to a daily limit, and our checks. We take no share of your sales. If you connect a domain of your own, you go on paying your domain company for it.`,
        `नाही. महिन्याच्या किंमतीत ${ROOT} वरचा तुमचा पत्ता, होस्टिंग, सुरक्षा प्रमाणपत्र, रोजच्या मर्यादेपर्यंत AI ने केलेले बदल आणि आमची तपासणी हे सगळे येते. तुमच्या विक्रीतला कोणताही हिस्सा आम्ही घेत नाही. स्वतःचे डोमेन जोडले, तर त्याचे पैसे तुम्ही तुमच्या डोमेन कंपनीलाच देत राहता.`,
        `नहीं। महीने की क़ीमत में ${ROOT} पर आपका पता, होस्टिंग, सुरक्षा सर्टिफ़िकेट, रोज़ की सीमा तक AI से बदलाव और हमारी जाँच, सब शामिल है। आपकी बिक्री में से हम कोई हिस्सा नहीं लेते। अपना डोमेन जोड़ने पर उसका पैसा आप अपनी डोमेन कंपनी को ही देते रहते हैं।`) },
    { id: "pay", q: T("How do I pay?", "पैसे कसे भरायचे?", "पैसे कैसे देने होते हैं?"), // Plan page (the ₹5), Terms: Free days and Autopay, Privacy
      a: T("By UPI Autopay or by card, through Razorpay. You approve it once, and then it is taken once a month. Your bank tells you a day before. When you approve it, about ₹5 may be taken to confirm your account, and it is given back. We never see your card number or UPI PIN. There is no yearly plan for now.",
        "UPI Autopay ने किंवा कार्डने, Razorpay मार्फत. तुम्ही एकदाच मंजुरी देता, मग दर महिन्याला रक्कम आपोआप जाते. एक दिवस आधी तुमची बँक तुम्हाला कळवते. मंजुरी देताना खाते तपासण्यासाठी सुमारे ₹5 घेतले जाऊ शकतात, आणि ते परत मिळतात. तुमचा कार्ड नंबर किंवा UPI PIN आम्हाला कधीच दिसत नाही. सध्या वार्षिक प्लॅन नाही.",
        "UPI Autopay या कार्ड से, Razorpay के ज़रिए। आप एक बार मंज़ूरी देते हैं, फिर हर महीने रकम अपने आप कटती है। एक दिन पहले आपका बैंक आपको बताता है। मंज़ूरी देते समय खाता जाँचने के लिए लगभग ₹5 लिए जा सकते हैं, जो वापस मिल जाते हैं। आपका कार्ड नंबर या UPI PIN हमें कभी नहीं दिखता। अभी सालाना प्लान नहीं है।") },
    { id: "rise", q: T("Can the price go up later?", "पुढे किंमत वाढू शकते का?", "क्या आगे क़ीमत बढ़ सकती है?"), // Terms: Free days and Autopay. A mandate stays at its own price: planFor in lib/pay.ts
      a: T("Not without your yes. Your Autopay stays at the price you agreed to. If our price changes, you decide again before a new price is charged.",
        "तुमच्या होकाराशिवाय नाही. तुम्ही मंजूर केलेल्या किंमतीवरच तुमचा Autopay चालू राहतो. आमची किंमत बदलली, तर नवीन किंमत घेण्याआधी तुम्ही पुन्हा ठरवता.",
        "आपकी हाँ के बिना नहीं। आपका Autopay उसी क़ीमत पर चलता है जिसे आपने मंज़ूर किया था। हमारी क़ीमत बदले, तो नई क़ीमत लेने से पहले आप फिर से तय करते हैं।") },
    { id: "built", q: T("And if you build it for me?", "आणि साइट तुम्ही बनवून दिली तर?", "और अगर साइट आप बनाकर दें?"),
      a: T(`${builtFrom ? `It starts at ${inr(builtFrom)}. ` : ""}You get a written quote before any work starts, with the price, what’s included and the date. It depends on how many pages you need and whether your content is ready.`,
        `${builtFrom ? `सुरुवात ${inr(builtFrom)} पासून होते. ` : ""}काम सुरू करण्याआधी तुम्हाला लेखी कोटेशन मिळते. त्यात किंमत, काय काय मिळेल आणि तारीख असते. किती पाने हवी आहेत आणि तुमचा मजकूर तयार आहे का, यावर ते अवलंबून असते.`,
        `${builtFrom ? `शुरुआत ${inr(builtFrom)} से होती है। ` : ""}काम शुरू करने से पहले आपको लिखित कोटेशन मिलता है, जिसमें क़ीमत, क्या-क्या शामिल है और तारीख़ होती है। यह इस पर निर्भर है कि कितने पेज चाहिए और आपका कंटेंट तैयार है या नहीं।`) }];

  const stopping: Asked[] = [
    { id: "cancel", q: T("How do I cancel?", "सेवा बंद कशी करायची?", "सेवा बंद कैसे करें?"), // Plan page and stopAutopay in lib/pay.ts; Terms: Stopping
      a: T("Sign in, open your site, go to Plan and press Stop Autopay. If you pay by UPI, you can also stop it in your UPI app, under Autopay. No more payments are taken after that. There is no notice period and no fee for cancelling.",
        "साइन इन करा, तुमची साइट उघडा, Plan मध्ये जा आणि Stop Autopay दाबा. UPI ने पैसे भरत असाल, तर तुमच्या UPI ॲपमधल्या Autopay मधूनही ते थांबवता येते. त्यानंतर पैसे घेतले जात नाहीत. आधी कळवण्याची अट नाही, आणि बंद करण्यासाठी शुल्कही नाही.",
        "साइन इन करें, अपनी साइट खोलें, Plan में जाएँ और Stop Autopay दबाएँ। UPI से पैसे देते हैं, तो अपने UPI ऐप में Autopay से भी इसे रोक सकते हैं। उसके बाद कोई पैसा नहीं कटता। पहले से बताने की शर्त नहीं है, और बंद करने का कोई शुल्क भी नहीं है।") },
    { id: "after", q: T("What happens to my site when I stop?", "थांबवल्यावर माझ्या साइटचे काय होते?", "रोकने पर मेरी साइट का क्या होता है?"), // access() in lib/billing.ts, publicView() in lib/clinics.ts; Terms: Your address, Stopping
      a: T("It stays open until the end of the days you paid for, or of your free days. Then it pauses, and people see only your name, address and phone number. What you made is kept, and the full site is back when you turn Autopay on again. If it stays paused for 12 months, we may free the address, and we write to you first.",
        "तुम्ही पैसे भरलेले दिवस किंवा मोफत दिवस संपेपर्यंत ती सुरू राहते. मग ती थांबते, आणि लोकांना फक्त तुमचे नाव, पत्ता आणि फोन नंबर दिसतो. तुम्ही बनवलेले सगळे जपून ठेवले जाते, आणि Autopay पुन्हा चालू केल्यावर पूर्ण साइट परत दिसते. साइट 12 महिने थांबलेली राहिली, तर आम्ही तो पत्ता मोकळा करू शकतो, पण आधी तुम्हाला लिहून कळवतो.",
        "जितने दिनों के पैसे आपने दिए हैं, या आपके मुफ़्त दिन, उनके ख़त्म होने तक वह खुली रहती है। फिर वह रुक जाती है, और लोगों को सिर्फ़ आपका नाम, पता और फ़ोन नंबर दिखता है। आपका बनाया सब कुछ सुरक्षित रहता है, और Autopay फिर चालू करने पर पूरी साइट वापस आ जाती है। साइट 12 महीने रुकी रहे, तो हम वह पता ख़ाली कर सकते हैं, पर पहले आपको लिखकर बताते हैं।") },
    { id: "refund", q: T("Do I get money back?", "पैसे परत मिळतात का?", "क्या पैसे वापस मिलते हैं?"), // Terms: Stopping
      a: T("Not for the rest of a month. We do give back a payment that was taken by mistake, and we refund you if the site was down for more than 3 days because of us.",
        "महिन्याच्या उरलेल्या दिवसांचे पैसे परत मिळत नाहीत. पैसे चुकून घेतले गेले असतील, किंवा आमच्यामुळे साइट 3 दिवसांपेक्षा जास्त बंद राहिली असेल, तर आम्ही पैसे परत देतो.",
        "महीने के बचे हुए दिनों के पैसे वापस नहीं मिलते। पैसा ग़लती से कटा हो, या हमारी वजह से साइट 3 दिन से ज़्यादा बंद रही हो, तो हम पैसे लौटाते हैं।") },
    { id: "nothing", q: T("What if I do nothing when the free days end?", "मोफत दिवस संपल्यावर मी काहीच केले नाही तर?", "मुफ़्त दिन ख़त्म होने पर मैं कुछ न करूँ तो?"), // dueMails() in lib/billing.ts: 5 days and 1 day before
      a: T("Nothing is charged, unless you turned on Autopay yourself. We email you twice before the days end. After that the site pauses, and what you made is kept.",
        "तुम्ही स्वतः Autopay चालू केला नसेल, तर पैसे घेतले जात नाहीत. दिवस संपण्याआधी आम्ही दोनदा ईमेल पाठवतो. त्यानंतर साइट थांबते, आणि तुम्ही बनवलेले सगळे जपून राहते.",
        "आपने ख़ुद Autopay चालू नहीं किया, तो कोई पैसा नहीं कटता। दिन ख़त्म होने से पहले हम दो बार ईमेल भेजते हैं। उसके बाद साइट रुक जाती है, और आपका बनाया सब कुछ सुरक्षित रहता है।") },
    { id: "leave", q: T("Can I take my site with me if I leave?", "सोडून जाताना साइट सोबत नेता येते का?", "छोड़ने पर क्या साइट साथ ले जा सकते हैं?"), // Terms: What you give us, Your address. There is no export.
      a: T(`Your prices, photos and own domain stay yours. The address under ${ROOT} stays with us, and the finished pages can’t be downloaded for now.`,
        `तुमच्या किंमती, फोटो आणि स्वतःचे डोमेन तुमचेच राहतात. ${ROOT} वरचा पत्ता आमच्याकडे राहतो, आणि तयार पाने सध्या डाउनलोड करता येत नाहीत.`,
        `आपकी क़ीमतें, फ़ोटो और अपना डोमेन आपके ही रहते हैं। ${ROOT} वाला पता हमारे पास रहता है, और तैयार पेज अभी डाउनलोड नहीं किए जा सकते।`) }];

  const before: Asked[] = [
    { id: "start", q: T(`When do the ${D} free days start?`, `${D} मोफत दिवस कधी सुरू होतात?`, `${D} मुफ़्त दिन कब शुरू होते हैं?`),
      a: T("On the day you turn your site on, and not before. Building it, and waiting for our check, uses none of them.",
        "तुम्ही साइट सुरू करता त्या दिवशी, त्याआधी नाही. साइट बनवताना किंवा आमच्या तपासणीची वाट पाहताना यातला एकही दिवस जात नाही.",
        "जिस दिन आप साइट चालू करते हैं, उससे पहले नहीं। साइट बनाने और हमारी जाँच के इंतज़ार में इनमें से एक भी दिन नहीं जाता।") },
    { id: "check", q: T("How long does the check take?", "तपासणीला किती वेळ लागतो?", "जाँच में कितना समय लगता है?"), // lib/workdays.ts
      a: T(`Up to ${W} working days, Monday to Friday, public holidays left out. You see the date it will be done by as soon as you send your site in.`,
        `जास्तीत जास्त ${W} कामकाजाचे दिवस, सोमवार ते शुक्रवार, सार्वजनिक सुट्ट्या सोडून. साइट पाठवताच ती कोणत्या तारखेपर्यंत तपासली जाईल ते दिसते.`,
        `ज़्यादा से ज़्यादा ${W} कामकाजी दिन, सोमवार से शुक्रवार, सार्वजनिक छुट्टियाँ छोड़कर। साइट भेजते ही दिख जाता है कि जाँच किस तारीख़ तक होगी।`) },
    { id: "declined", q: T("What if you don’t approve my site?", "तुम्ही माझी साइट मंजूर केली नाही तर?", "अगर आप मेरी साइट मंज़ूर न करें तो?"), // fix and declined in lib/notices.ts, LEFT_OUT in lib/trades.ts
      a: T("We tell you why, and you pay nothing. If something has to change, you change it and send the site again. Some kinds of business we don’t open sites for yet, such as lawyers, medicine shops, loans and property agents. The form checks for these before you build anything.",
        "आम्ही कारण सांगतो, आणि तुम्हाला काहीही पैसे द्यावे लागत नाहीत. काही बदलायचे असेल, तर ते बदलून साइट पुन्हा पाठवता येते. काही व्यवसायांच्या साइट आम्ही अजून सुरू करत नाही, जसे वकील, औषधांची दुकाने, कर्ज आणि मालमत्ता एजंट. साइट बनवण्याआधीच फॉर्म हे तपासतो.",
        "हम वजह बताते हैं, और आपको कोई पैसा नहीं देना पड़ता। कुछ बदलना हो, तो उसे बदलकर साइट फिर भेज सकते हैं। कुछ कारोबारों की साइट हम अभी नहीं खोलते, जैसे वकील, दवा की दुकानें, लोन और प्रॉपर्टी एजेंट। साइट बनाने से पहले ही फ़ॉर्म यह जाँच लेता है।") },
    { id: "english", q: T("Do I need to know English?", "मला इंग्रजी यायला हवे का?", "क्या मुझे अंग्रेज़ी आनी चाहिए?"),
      a: T("Not to tell us about your business. Write to the AI in any language, and your site comes in English, Marathi and Hindi. The buttons on your own page and our emails are in English for now.",
        "व्यवसायाची माहिती देण्यासाठी नाही. AI ला कोणत्याही भाषेत लिहा, आणि तुमची साइट इंग्रजी, मराठी आणि हिंदीत तयार होते. तुमच्या स्वतःच्या पानावरची बटणे आणि आमचे ईमेल मात्र सध्या इंग्रजीत आहेत.",
        "अपने काम के बारे में बताने के लिए नहीं। AI को किसी भी भाषा में लिखें, और आपकी साइट अंग्रेज़ी, मराठी और हिंदी में बनती है। हाँ, आपके अपने पेज के बटन और हमारे ईमेल अभी अंग्रेज़ी में हैं।") },
    { id: "wrong", q: T("What if AI gets something wrong?", "AI ने काही चुकीचे लिहिले तर?", "AI कुछ ग़लत लिख दे तो?"),
      a: T("It may only use what you tell it, and it asks when something is missing. Prices read from a photo need your tick. Then you check the site, and so do we.",
        "AI फक्त तुम्ही सांगितलेली माहिती वापरते, आणि काही कमी असेल तर विचारते. फोटोवरून वाचलेल्या किंमती बरोबर आहेत अशी टिक तुम्ही करायची असते. मग साइट तुम्ही तपासता, आणि आम्हीही तपासतो.",
        "AI सिर्फ़ आपकी बताई जानकारी इस्तेमाल करता है, और कुछ कम हो तो पूछता है। फ़ोटो से पढ़ी गई क़ीमतों पर आपका टिक ज़रूरी है। फिर साइट आप जाँचते हैं, और हम भी।") },
    { id: "domain", q: T("Can I use my own domain?", "माझे स्वतःचे डोमेन वापरता येते का?", "क्या अपना डोमेन इस्तेमाल हो सकता है?"), // lib/domains.ts
      a: T(`Yes, if you already own one. Every site gets an address under ${ROOT}, and that one always works. Once we have approved your site, your page shows which settings to change where you bought your domain, and tells you what is still wrong. When they are right, we add it within ${W} working days. It costs nothing more here, and you go on paying your domain company.`,
        `हो, तुमच्याकडे आधीच डोमेन असेल तर. प्रत्येक साइटला ${ROOT} वर एक पत्ता मिळतो, आणि तो नेहमी चालतो. साइट मंजूर झाल्यावर, जिथून डोमेन घेतले तिथे कोणत्या सेटिंग्ज बदलायच्या ते तुमच्या पानावर दिसते, आणि काय अजून चुकीचे आहे तेही. त्या बरोबर झाल्यावर आम्ही ${W} कामकाजाच्या दिवसांत डोमेन जोडतो. आमच्याकडे यासाठी वेगळा खर्च नाही, आणि डोमेनचे पैसे तुम्ही तुमच्या डोमेन कंपनीला देत राहता.`,
        `हाँ, अगर आपके पास पहले से डोमेन है। हर साइट को ${ROOT} पर एक पता मिलता है, और वह हमेशा चलता है। साइट मंज़ूर होने के बाद आपके पेज पर दिखता है कि जहाँ से डोमेन लिया था वहाँ कौन-सी सेटिंग बदलनी है, और क्या अभी भी ग़लत है। सेटिंग सही होने पर हम ${W} कामकाजी दिनों में डोमेन जोड़ देते हैं। हमारी तरफ़ से इसका अलग ख़र्च नहीं है, और डोमेन का पैसा आप अपनी डोमेन कंपनी को देते रहते हैं।`) },
    { id: "signin", q: T("How do I sign in?", "साइन इन कसे करायचे?", "साइन इन कैसे करें?"),
      a: T("With Google, or with a code we send to your email. There is no password. You can add an authenticator app as a second step.",
        "Google ने, किंवा आम्ही तुमच्या ईमेलवर पाठवलेल्या कोडने. पासवर्ड नाही. दुसरी पायरी म्हणून ऑथेंटिकेटर ॲप जोडता येते.",
        "Google से, या उस कोड से जो हम आपके ईमेल पर भेजते हैं। कोई पासवर्ड नहीं है। दूसरे क़दम के तौर पर ऑथेंटिकेटर ऐप जोड़ सकते हैं।") }];

  const open: Asked[] = [
    { id: "change", q: T("Can I change my prices later?", "नंतर किंमती बदलता येतात का?", "क्या बाद में क़ीमतें बदल सकते हैं?"),
      a: T("Yes, any time, and prices, hours and the notice line go live at once. New wording or a new photo is checked first.",
        "हो, कधीही. किंमती, वेळा आणि सूचनेची ओळ लगेच दिसू लागतात. नवीन मजकूर किंवा नवीन फोटो आधी तपासला जातो.",
        "हाँ, कभी भी। क़ीमतें, समय और सूचना की लाइन तुरंत दिखने लगती हैं। नए शब्द या नई फ़ोटो पहले जाँची जाती है।") },
    { id: "google", q: T("Will people find my site on Google?", "Google वर माझी साइट सापडेल का?", "क्या मेरी साइट Google पर मिलेगी?"), // robots and titles: app/(site)/site/[slug]/page.tsx
      a: T("Google can list it once it is open, and each site gives Google its own title and description. Google decides when and where it shows, so we can’t promise you a place. Put the address on your Google Business Profile too, so that people who look up your name find it.",
        "साइट सुरू झाल्यावर Google ती दाखवू शकते, आणि प्रत्येक साइट Google ला स्वतःचे शीर्षक आणि वर्णन देते. ती कधी आणि कुठे दिसेल हे Google ठरवते, म्हणून कोणत्याही क्रमांकाचे वचन आम्ही देत नाही. पत्ता तुमच्या Google Business Profile वरही टाका, म्हणजे तुमचे नाव शोधणाऱ्यांना तो सापडेल.",
        "साइट खुलने के बाद Google उसे दिखा सकता है, और हर साइट Google को अपना शीर्षक और विवरण देती है। वह कब और कहाँ दिखेगी, यह Google तय करता है, इसलिए हम किसी नंबर का वादा नहीं करते। पता अपनी Google Business Profile पर भी डालें, ताकि आपका नाम खोजने वालों को वह मिल जाए।") },
    { id: "requests", q: T("Who can see the requests people send me?", "लोकांनी पाठवलेल्या विनंत्या कोण पाहू शकते?", "लोगों की भेजी रिक्वेस्ट कौन देख सकता है?"), // app/(app)/c/[id]/requests, KEEP in lib/requests.ts
      a: T(`Only you. They are deleted after 90 days.${waOff ? "" : " If you use WhatsApp, the messages also pass through WhatsApp."}`,
        `फक्त तुम्ही. 90 दिवसांनी त्या काढून टाकल्या जातात.${waOff ? "" : " तुम्ही WhatsApp वापरत असाल, तर मेसेज WhatsApp मधूनही जातात."}`,
        `सिर्फ़ आप। 90 दिन बाद वे हटा दी जाती हैं।${waOff ? "" : " आप WhatsApp इस्तेमाल करते हैं, तो मैसेज WhatsApp से होकर भी जाते हैं।"}`) },
    { id: "help", q: T("Who do I ask when I’m stuck?", "अडचण आली तर कोणाला विचारायचे?", "कहीं अटक जाएँ तो किससे पूछें?"), // app/(app)/c/[id]/messages
      a: T(`Write to ${SUPPORT}, or use Messages on your site’s page. A person at Proveo reads it and answers you.`,
        `${SUPPORT} वर लिहा, किंवा तुमच्या साइटच्या पानावरचे Messages वापरा. Proveo मधली एक व्यक्ती ते वाचून तुम्हाला उत्तर देते.`,
        `${SUPPORT} पर लिखें, या अपनी साइट के पेज पर Messages इस्तेमाल करें। Proveo का एक व्यक्ति उसे पढ़कर आपको जवाब देता है।`) }];

  return [
    { id: "money", h: T("What it costs", "खर्च", "ख़र्च"), list: money },
    { id: "stopping", h: T("Stopping and refunds", "बंद करणे आणि पैसे परत", "बंद करना और पैसे वापस"), list: stopping },
    { id: "before", h: T("Before it opens", "साइट सुरू होण्याआधी", "साइट खुलने से पहले"), list: before },
    { id: "open", h: T("Once it is open", "साइट सुरू झाल्यावर", "साइट खुलने के बाद"), list: open },
  ];
}
export const LANG_NAME: Tri = { en: "English", mr: "मराठी", hi: "हिंदी" };
/** The same questions in one language, in order, for search engines and for pages that show only some of them. */
export const flat = (p: Part[], l: Lang = "en", ids?: string[]): [string, string][] => {
  const all = p.flatMap((x) => x.list);
  return (ids ? ids.flatMap((id) => all.filter((x) => x.id === id)) : all).map((x) => [x.q[l], x.a[l]]);
};
export { LANGS };
