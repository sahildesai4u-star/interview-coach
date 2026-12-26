import { clockText, dateText } from "./say.ts";
import type { Clinic, Enquiry, Lang } from "./types.ts";

// Every WhatsApp message that Proveo can send, in the three languages. The seven that Meta approves fit every kind of business,
// so a new kind needs no new approval.
// Meta must approve the ones marked `template` before they can be sent to someone who hasn't written in the last 24 hours.
// Meta refuses a template that starts or ends with a gap, or has two gaps with no word between them.
// The rest are answers inside that window. None of them has room for anything about a patient's health.
// To add another use later (an Autopay notice, a holiday line, a check of the hours) add its words here and call send().

export type WaKind = "verify" | "request" | "choose" | "typed" | "told" | "ring" | "late" | "helpClinic" | "confirmed" | "offer" | "calling" | "declined" | "yes" | "no" | "helpPatient" | "helpCustomer";
type Words = [en: string, mr: string, hi: string];
type Def = { template?: { name: string; example: string[] }; body: Words; buttons?: Words[] };
export const WA: Record<WaKind, Def> = {
  verify: { template: { name: "business_number_check", example: ["Sunrise Family Clinic"] }, buttons: [["Yes, send them here", "हो, येथे पाठवा", "हाँ, यहाँ भेजें"], ["No", "नाही", "नहीं"]],
    body: ["Hello from Proveo. {1} wants requests from its website to come to this WhatsApp number. Is that right?", "नमस्कार, Proveo कडून. {1} ला त्यांच्या वेबसाइटवरील विनंत्या या WhatsApp नंबरवर हव्या आहेत. हे बरोबर आहे का?", "नमस्ते, Proveo की ओर से। {1} अपनी वेबसाइट के अनुरोध इस WhatsApp नंबर पर चाहता है। क्या यह सही है?"] },
  request: { template: { name: "website_new_request", example: ["Sunrise Family Clinic", "Meera Joshi", "Monday, 28 December", "10:30 am", "A visit", "90000 00011"] }, buttons: [["Confirm", "निश्चित करा", "पक्का करें"], ["Another time", "दुसरी वेळ", "दूसरा समय"], ["We will call", "आम्ही फोन करू", "हम फ़ोन करेंगे"]],
    body: ["New request for {1} from the website. {2} has asked for {3} at {4}.\nFor: {5}\nMobile: {6}\n\nTap an answer and we pass it on.", "नवी विनंती, {1} साठी, वेबसाइटवरून. {2} यांनी {3} रोजी {4} ही वेळ मागितली आहे.\nकशासाठी: {5}\nमोबाइल: {6}\n\nउत्तर निवडा, आम्ही ते कळवू.", "नया अनुरोध, {1} के लिए, वेबसाइट से। {2} ने {3} को {4} का समय माँगा है।\nकिसलिए: {5}\nमोबाइल: {6}\n\nजवाब चुनें, हम पहुँचा देंगे।"] },
  choose: { body: ["Which time suits you for {1}? Tap one, or type a time such as 6:30 pm.", "{1} साठी कोणती वेळ सोयीची आहे? निवडा, किंवा 6:30 pm असे लिहा.", "{1} के लिए कौन सा समय ठीक है? चुनें, या 6:30 pm जैसा लिखें।"] },
  typed: { body: ["I couldn't read a time in that. Please type it like 6:30 pm, or tap one of the times above.", "त्यात वेळ समजली नाही. कृपया 6:30 pm असे लिहा किंवा वरील वेळ निवडा.", "उसमें समय समझ नहीं आया। कृपया 6:30 pm जैसा लिखें या ऊपर से चुनें।"] },
  told: { body: ["Done. {1} has been told: {2}", "झाले. {1} यांना कळवले: {2}", "हो गया। {1} को बता दिया: {2}"] },
  ring: { body: ["{1} asked for a phone call, so we sent no message. Please call {2}. Noted: {3}", "{1} यांना फोन हवा आहे, म्हणून संदेश पाठवला नाही. कृपया {2} वर फोन करा. नोंद: {3}", "{1} को फ़ोन चाहिए, इसलिए संदेश नहीं भेजा। कृपया {2} पर फ़ोन करें। दर्ज: {3}"] },
  late: { body: ["This request has already been answered: {1}", "या विनंतीला आधीच उत्तर दिले आहे: {1}", "इस अनुरोध का जवाब पहले ही दिया जा चुका है: {1}"] },
  helpClinic: { body: ["This number only carries answers to requests from your website. To write to {1}, call or message them from your own WhatsApp. For help with your site, write to support@proveo.in.", "हा नंबर फक्त तुमच्या वेबसाइटवरील विनंत्यांच्या उत्तरांसाठी आहे. {1} यांच्याशी बोलण्यासाठी स्वतःच्या WhatsApp वरून संपर्क करा. साइटच्या मदतीसाठी support@proveo.in वर लिहा.", "यह नंबर सिर्फ़ आपकी वेबसाइट के अनुरोधों के जवाब के लिए है। {1} से बात करने के लिए अपने WhatsApp से संपर्क करें। साइट की मदद के लिए support@proveo.in पर लिखें।"] },
  confirmed: { template: { name: "request_confirmed", example: ["Sunrise Family Clinic", "Monday, 28 December", "10:30 am", "A visit", "90000 00001"] },
    body: ["Your request is confirmed. {1} will see you on {2} at {3}.\nFor: {4}\nTo change it, please call {5}.", "तुमची वेळ निश्चित झाली आहे. {1} तुम्हाला {2} रोजी {3} वाजता भेटतील.\nकशासाठी: {4}\nबदल करायचा असल्यास {5} वर फोन करा.", "आपका समय पक्का हो गया है। {1} आपसे {2} को {3} पर मिलेंगे।\nकिसलिए: {4}\nबदलना हो तो {5} पर फ़ोन करें।"] },
  offer: { template: { name: "request_other_time", example: ["Sunrise Family Clinic", "Monday, 28 December", "6:30 pm", "90000 00001"] }, buttons: [["Yes, that suits me", "हो, चालेल", "हाँ, ठीक है"], ["That doesn't suit me", "ती वेळ जमणार नाही", "वह समय ठीक नहीं"]],
    body: ["About the time you asked for: {1} can't make it then. Would {2} at {3} suit you instead?\nTheir phone number is {4}.", "तुम्ही मागितलेल्या वेळेबद्दल: {1} ला ती वेळ शक्य नाही. त्याऐवजी {2} रोजी {3} वाजता चालेल का?\nत्यांचा फोन {4} आहे.", "आपने जो समय माँगा था: {1} उस समय नहीं मिल पाएगा। क्या {2} को {3} पर ठीक रहेगा?\nउनका फ़ोन {4} है।"] },
  calling: { template: { name: "business_will_call", example: ["Sunrise Family Clinic", "90000 00001"] },
    body: ["Your request has reached {1}. They will call you about the time.\nYou can also call them on {2}.", "तुमची विनंती {1} ला मिळाली आहे. वेळेबद्दल ते तुम्हाला फोन करतील.\nतुम्ही {2} वर फोन करू शकता.", "आपका अनुरोध {1} को मिल गया है। समय के लिए वे आपको फ़ोन करेंगे।\nआप {2} पर भी फ़ोन कर सकते हैं।"] },
  declined: { body: ["Thank you. We have told {1}. You can also call them on {2}.", "धन्यवाद. आम्ही {1} ला कळवले आहे. तुम्ही {2} वर फोनही करू शकता.", "धन्यवाद। हमने {1} को बता दिया है। आप {2} पर फ़ोन भी कर सकते हैं।"] },
  yes: { template: { name: "person_accepts_time", example: ["Meera Joshi", "Monday, 28 December", "6:30 pm"] }, body: ["Good news about the time you offered. {1} said yes to {2} at {3}.", "तुम्ही सुचवलेल्या वेळेला होकार आला आहे. {1} यांना {2} रोजी {3} ही वेळ चालेल.", "आपके सुझाए समय पर हाँ आई है। {1} को {2} को {3} का समय ठीक है।"] },
  no: { template: { name: "person_declines_time", example: ["Meera Joshi", "Monday, 28 December", "6:30 pm", "90000 00011"] }, body: ["The time you offered doesn't suit. {1} can't make {2} at {3}. Please call {4} to find another time.", "तुम्ही सुचवलेली वेळ जमणार नाही. {1} यांना {2} रोजी {3} शक्य नाही. दुसऱ्या वेळेसाठी {4} वर फोन करा.", "आपका सुझाया समय ठीक नहीं है। {1} के लिए {2} को {3} पर मुमकिन नहीं। दूसरे समय के लिए {4} पर फ़ोन करें।"] },
  helpPatient: { body: ["This number only carries answers about your visit, and nobody reads it. Please call {1} on {2}. Don't write about your health here. In an emergency, call 108.", "हा नंबर फक्त तुमच्या भेटीच्या उत्तरांसाठी आहे, येथे कोणी संदेश वाचत नाही. कृपया {1} ला {2} वर फोन करा. आजाराबद्दल येथे लिहू नका. आपत्कालीन स्थितीत 108 वर फोन करा.", "यह नंबर सिर्फ़ आपकी मुलाक़ात के जवाब के लिए है, यहाँ कोई संदेश नहीं पढ़ता। कृपया {1} को {2} पर फ़ोन करें। बीमारी के बारे में यहाँ न लिखें। इमरजेंसी में 108 पर कॉल करें।"] },
  helpCustomer: { body: ["This number only carries answers about your request, and nobody reads it. Please call {1} on {2}.", "हा नंबर फक्त तुमच्या विनंतीच्या उत्तरांसाठी आहे, येथे कोणी संदेश वाचत नाही. कृपया {1} ला {2} वर फोन करा.", "यह नंबर सिर्फ़ आपके अनुरोध के जवाब के लिए है, यहाँ कोई संदेश नहीं पढ़ता। कृपया {1} को {2} पर फ़ोन करें।"] },
};
/** What a request is for. A clinic's never says more than "A visit". */
export const forWhat = (e: Pick<Enquiry, "about">, l: Lang) => (e.about ? e.about[l] || e.about.en : { en: "A visit", mr: "भेट", hi: "मुलाक़ात" }[l]);
const I = { en: 0, mr: 1, hi: 2 } as const;
export const fill = (k: WaKind, l: Lang, v: string[]) => WA[k].body[I[l]].replace(/\{(\d)\}/g, (_, n) => v[Number(n) - 1] ?? "");
export const labels = (k: WaKind, l: Lang) => (WA[k].buttons || []).map((b) => b[I[l]]);
export const dayText = (iso: string, l: Lang) => dateText(iso, l, { weekday: "long", day: "numeric", month: "long" });
export const whenText = (x: { day: string; time: string }, l: Lang) => `${dayText(x.day, l)}, ${clockText(x.time, l)}`;

const SMALL = new Set("am pm a p m at come please ok okay yes by is fine for you can o clock oclock baje vajta morning evening afternoon night time new to in the सकाळी दुपारी सायं सायंकाळी संध्याकाळी रात्री वाजता वा या यावे चालेल सुबह दोपहर शाम रात को बजे आइए आएँ ठीक हो है".split(" "));
/** "6:30 pm", "630pm", "18:30", "6.30", "सायं. 6:30". A bare hour from 1 to 7 means afternoon or evening, which is when clinics open again. */
export function timeIn(text: string): string | null {
  const s = text.toLowerCase().replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)));
  if (s.length > 60) return null;
  // Anything besides a time and a few small words is not a time: "fever since 3 days" must never become 3 pm, nor "tomorrow at 6" today at 6.
  if (s.replace(/\d+/g, " ").replace(/[:.,!?']/g, "").split(/\s+/).some((w) => w && !SMALL.has(w))) return null;
  const all = [...s.matchAll(/(?<![\d/])(\d{1,2})(?:\s*[:.]\s*(\d{2})|(\d{2}))?(?![\d/])/g)];
  if (all.length !== 1) return null;
  let h = Number(all[0][1]);
  const m = Number(all[0][2] ?? all[0][3] ?? 0), pm = /p\.?\s*m|evening|afternoon|night|सायं|संध्या|दुपार|रात्र|शाम|दोपहर|रात/.test(s), am = /a\.?\s*m\b|morning|सकाळ|सुबह/.test(s);
  if (all[0][3] && !pm && !am && m % 5) return null;
  if (h > 23 || m > 59 || (h === 0 && !am && !/0?0[:.]/.test(s))) return null;
  if (pm && h < 12) h += 12; else if (am && h === 12) h = 0; else if (!pm && !am && h >= 1 && h <= 7) h += 12;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** What an answered request looks like, in words. */
export function answerText(e: Enquiry, l: Lang): string {
  const at = e.answer === "offered" || (e.offer && e.answer === "confirmed") || e.answer === "declined" ? e.offer || e : e, w = whenText(at, l);
  return { none: { en: "No answer yet", mr: "अजून उत्तर नाही", hi: "अभी जवाब नहीं" }, confirmed: { en: `Confirmed for ${w}`, mr: `${w} निश्चित`, hi: `${w} पक्का` }, offered: { en: `Offered ${w}`, mr: `${w} सुचवली`, hi: `${w} सुझाया` }, calling: { en: "We will call", mr: "आम्ही फोन करू", hi: "हम फ़ोन करेंगे" }, declined: { en: `${w} doesn't suit them`, mr: `${w} जमणार नाही`, hi: `${w} ठीक नहीं` }, off: { en: "Closed", mr: "बंद", hi: "बंद" } }[e.answer || "none"][l];
}
export const nameFor = (c: Pick<Clinic, "live" | "draft" | "apply">, l: Lang) => { const s = c.live ?? c.draft; return s.name[l] || s.name.en || c.apply.clinic; };
