import { KINDS } from "./kinds.ts";
import type { GoodId, IconId, SectionId, TradeId, WorldId } from "./types.ts";

// One engine, many kinds of business. Everything that differs from one kind to the next stands here as data: what the page shows,
// what a visitor may ask for, which drawings suit it, what AI is told, what a person checks before it opens.
// To add a kind: add its id to TRADES in types.ts, a row here, its words in say-trades.ts and a sample in samples-trades.ts.

export type Kind = { label: string; short: string; world: WorldId; line: string };
export type Trade = {
  /** For the first question, "What do you run?" */
  label: string;
  /** In a sentence: "your salon". */
  one: string;
  /** Who comes: patient, customer, student, member. */
  person: string; people: string;
  /** Who works there, on the form and in the builder. */
  head: string; staff: string; staffOne: string;
  /** What the list of charges is called in the builder. */
  list: string; listOne: string;
  kinds: Kind[];
  worlds: WorldId[];
  /** The parts of the page this kind has, in their usual order. */
  sections: SectionId[];
  /** How the list of charges looks: a plain board, a menu to tick from, or a counter with a basket. */
  shows: "board" | "menu" | "counter";
  /** What a visitor can ask for. "batch" picks a batch first, "table" asks how many people. "" means the page only gives phone, WhatsApp and address. */
  asks: "time" | "batch" | "table" | "visit" | "";
  icons: IconId[]; good: GoodId[];
  /** May show offers and customers' words. Clinics may not. */
  selling: boolean;
  /** Questions beside the box where they describe the business. */
  tell: string[]; example: string; ideas: string[];
  /** What a person at Proveo looks at before the site opens. */
  check: string[];
  /** One line for the front page and search. */
  pitch: string;
};

const CLINIC_SECTIONS: SectionId[] = ["timings", "finder", "services", "rates", "doctors", "photos", "good", "faq", "find"];
const FACTS: GoodId[] = ["parking", "lift", "ground", "wheelchair", "waiting", "water", "toilet", "ac", "gstbill"];
const NAMECHECK = "The name isn’t a known brand’s, a bank’s or a government office’s, unless they showed that they may use it.";
const CALLED = "I called the phone number, and they confirmed this application.";

export const TRADE: Record<TradeId, Trade> = {
  clinic: {
    label: "Clinic or hospital", one: "clinic", person: "patient", people: "patients", head: "Doctor in charge", staff: "Doctors", staffOne: "doctor", list: "Rate list", listOne: "rate",
    kinds: KINDS, worlds: ["rangoli", "mor", "mela", "warli", "diya", "barsaat", "neem", "kites", "lotus", "mogra", "sealink", "jaali"],
    sections: CLINIC_SECTIONS, shows: "board", asks: "time", selling: false,
    icons: ["stethoscope", "child", "tooth", "heart", "bone", "eye", "skin", "syringe", "flask", "scan", "lungs", "mother", "ear", "pill", "bandage", "mind", "bed", "drop"],
    good: ["parking", "lift", "ground", "wheelchair", "waiting", "water", "toilet", "ladydoctor", "medicine", "lab", "xray", "ambulance", "allday", "babyroom"],
    tell: ["What do you treat, and for whom?", "Which days and hours are you open?", "What do you charge?", "Full address, and a landmark", "Degrees and registration number"], example: "",
    ideas: ["We are closed on 26 January", "Make the first line simpler", "Add blood tests at home to the services", "Show the peacock design", "We take UPI and have parking"],
    check: ["The registration number is in the council’s public register, under this doctor’s name.", CALLED, "The site only informs. It has no praise, promises, offers or patient stories."],
    pitch: "A rate list patients can search, your timings, and requests for a time on your WhatsApp.",
  },
  salon: {
    label: "Salon or beauty", one: "salon", person: "customer", people: "customers", head: "Owner", staff: "Team", staffOne: "person", list: "Service menu", listOne: "service",
    kinds: [
      { label: "Unisex salon", short: "Unisex", world: "aaina", line: "Hair, skin and nails under one roof" }, { label: "Beauty parlour", short: "Parlour", world: "mehendi", line: "Threading to bridal, by women for women" }, { label: "Barber shop", short: "Barber", world: "aaina", line: "Cuts, shaves and a good chair" },
      { label: "Nail studio", short: "Nails", world: "mehendi", line: "Nails done slowly and well" }, { label: "Bridal make-up and mehendi", short: "Bridal", world: "mehendi", line: "For the wedding week, at your home" },
    ],
    worlds: ["aaina", "mehendi", "mogra", "rangoli", "mor", "lotus"], sections: ["offers", "finder", "rates", "plan", "timings", "doctors", "photos", "praise", "good", "faq", "find"], shows: "menu", asks: "time", selling: true,
    icons: ["scissors", "comb", "nails", "brush", "flower", "towel", "heart", "star"], good: ["womenonly", "womenstaff", "kids", "atyours", ...FACTS, "water"].filter((x, i, a) => a.indexOf(x) === i) as GoodId[],
    tell: ["Your service menu, with prices and how long each takes", "Days and hours, and your weekly off", "Who works there, and what they are good at", "Full address, and a landmark", "For women, men or everyone?"],
    example: "We are a unisex salon in {a}, open since 2019.\n\nTuesday to Sunday, 10 to 9. Closed on Monday.\n\nWomen’s haircut 600, 45 minutes. Men’s haircut 250, 30 minutes. Hair colour from 1800, 2 hours. Threading 50, 10 minutes. Classic facial 900, 1 hour. Manicure 500, 40 minutes.\n\nAddress: ",
    ideas: ["We are closed on 26 January", "Add a keratin treatment, from 3500, 3 hours", "Offer: 20% off colour until 31 January", "Show the mirror design", "Haircut is now 650"],
    check: [CALLED, "Nothing on the menu is medical work, such as Botox, fillers or hair transplants.", "Offers have a real last day, and customers’ words read like real ones.", NAMECHECK],
    pitch: "A service menu people tick from, with time and price added up, then a request for a chair.",
  },
  classes: {
    label: "Classes or tuition", one: "class", person: "student", people: "students", head: "Owner or head teacher", staff: "Teachers", staffOne: "teacher", list: "Other fees", listOne: "fee",
    kinds: [
      { label: "School tuition", short: "School", world: "phala", line: "Maths and science, class 8 to 10" }, { label: "Entrance exam coaching", short: "Entrance", world: "phala", line: "Small batches, weekly tests" }, { label: "Spoken English and languages", short: "Languages", world: "library", line: "Speak from the first day" },
      { label: "Computer classes", short: "Computer", world: "library", line: "From typing to Tally" }, { label: "Music, dance and art", short: "Arts", world: "library", line: "For children and grown-ups" },
    ],
    worlds: ["phala", "library", "kites", "warli", "mela", "rangoli"], sections: ["batches", "finder", "services", "plan", "timings", "doctors", "rates", "photos", "praise", "good", "faq", "find"], shows: "board", asks: "batch", selling: true,
    icons: ["book", "pencil", "sums", "flask", "globe", "music", "laptop", "brush", "mind", "star"], good: ["trial", "online", "atyours", "fewer", ...FACTS],
    tell: ["Your batches: subject, class, days, time and fee", "Who teaches, and their degrees", "How many students sit in one batch", "Do you give a demo class?", "Full address, and a landmark"],
    example: "We teach maths and science to class 8, 9 and 10, SSC and CBSE, in {a}.\n\nClass 10 maths: Monday, Wednesday, Friday, 5 to 6:30 pm, 1800 a month.\nClass 9 science: Tuesday, Thursday, Saturday, 5 to 6:30 pm, 1500 a month.\nClass 8 maths and science: Monday to Friday, 4 to 5 pm, 2000 a month.\n\nUp to 15 students in a batch. The first class is a free demo.\n\nTeacher: \nAddress: ",
    ideas: ["We are closed on 26 January", "Add a Sunday test batch, 10 to 12", "The class 10 batch is full", "Show the blackboard design", "Class 9 science is now 1600 a month"],
    check: [CALLED, "No results, ranks or numbers of selections, and no promise of marks, admission or a job.", "The teachers’ degrees are what they told us, and nothing claims a board’s or a college’s approval.", NAMECHECK],
    pitch: "Your week of batches on a blackboard, with fees, and a demo class asked for in two taps.",
  },
  food: {
    label: "Cafe, food or bakery", one: "kitchen", person: "customer", people: "customers", head: "Owner", staff: "People", staffOne: "person", list: "Menu", listOne: "item",
    kinds: [
      { label: "Cafe", short: "Cafe", world: "chai", line: "Chai, coffee and something warm" }, { label: "Home baker", short: "Baker", world: "bakery", line: "Cakes baked the day you need them" }, { label: "Restaurant", short: "Restaurant", world: "chai", line: "Lunch and dinner, every day" },
      { label: "Tiffin and home kitchen", short: "Tiffin", world: "chai", line: "Home food, at your desk by one" }, { label: "Sweets and snacks", short: "Sweets", world: "bakery", line: "Made this morning" },
    ],
    worlds: ["chai", "bakery", "mela", "barsaat", "diya", "warli"], sections: ["offers", "finder", "rates", "plan", "timings", "photos", "praise", "good", "doctors", "faq", "find"], shows: "counter", asks: "table", selling: true,
    icons: ["cup", "plate", "cake", "leaf", "pot", "gift", "star"], good: ["vegonly", "jain", "eggless", "delivery", "takeaway", "outdoor", "bulk", "kids", "wifi", ...FACTS],
    tell: ["Your menu with prices, or a photo of it", "What is veg, egg and non-veg", "Days and hours", "Do you deliver, and where to?", "Your 14-digit FSSAI number", "Full address, and a landmark"],
    example: "We are a small cafe in {a}, all vegetarian.\n\nOpen every day, 8 am to 10 pm.\n\nCutting chai 20, filter coffee 40, cold coffee 120.\nVada pav 25, misal pav 80, cheese toast 90.\nTea cake 60 a slice.\n\nWe deliver within 3 km.\n\nFSSAI number: \nAddress: ",
    ideas: ["We are closed on 26 January", "Misal is sold out today", "Add mango lassi, 90, veg", "Offer: free chai with every misal until 31 January", "Show the tea stall design"],
    check: [CALLED, "The FSSAI number has 14 digits and shows this business in FSSAI’s own search.", "Veg and non-veg marks are there, and no dish is sold as a cure or a way to lose weight.", NAMECHECK],
    pitch: "A menu with veg marks and prices, a basket that writes the WhatsApp order, and tables on request.",
  },
  gym: {
    label: "Gym, yoga or sports", one: "studio", person: "member", people: "members", head: "Owner or head coach", staff: "Coaches", staffOne: "coach", list: "Membership and fees", listOne: "plan",
    kinds: [
      { label: "Gym", short: "Gym", world: "akhada", line: "Weights, space and someone who watches your form" }, { label: "Yoga studio", short: "Yoga", world: "surya", line: "Morning and evening, for every body" }, { label: "Zumba and dance fitness", short: "Zumba", world: "surya", line: "An hour that doesn’t feel like exercise" },
      { label: "Martial arts", short: "Martial arts", world: "akhada", line: "Karate, judo and self-defence" }, { label: "Sports coaching", short: "Sports", world: "akhada", line: "Cricket, badminton and football, by age" },
    ],
    worlds: ["surya", "akhada", "sealink", "neem", "lotus", "kites"], sections: ["offers", "batches", "finder", "rates", "timings", "doctors", "photos", "praise", "good", "faq", "find"], shows: "board", asks: "batch", selling: true,
    icons: ["dumbbell", "pose", "run", "heart", "clock", "child", "star"], good: ["trial", "womenonly", "womenstaff", "kids", "changing", "shower", "locker", "mats", "online", "atyours", ...FACTS],
    tell: ["Your classes or batches: what, days, time and fee", "Membership plans and prices", "Who coaches, and their certificates", "Do you give a trial class?", "Full address, and a landmark"],
    example: "We are a yoga studio in {a}.\n\nMorning yoga: Monday to Friday, 6:30 to 7:30 am, 1500 a month.\nEvening yoga: Monday, Wednesday, Friday, 7 to 8 pm, 1200 a month.\nSenior citizens: Tuesday and Thursday, 8 to 9 am, 800 a month.\n\nThe first class is free. Mats are here.\n\nCoach: \nAddress: ",
    ideas: ["We are closed on 26 January", "Add a Saturday family class, 8 to 9 am", "The morning batch is full", "Show the sunrise design", "Three months now cost 4000"],
    check: [CALLED, "No promise about weight, muscles or an illness, and no medicines, injections or steroids.", "Coaches’ certificates are what they told us.", NAMECHECK],
    pitch: "Your classes across the week, plans and fees, and a trial class asked for in two taps.",
  },
  shop: {
    label: "Shop or boutique", one: "shop", person: "customer", people: "customers", head: "Owner", staff: "People", staffOne: "person", list: "Products", listOne: "product",
    kinds: [
      { label: "Clothing boutique", short: "Clothing", world: "saree", line: "Sarees, kurtas and a tailor who listens" }, { label: "Tailor", short: "Tailor", world: "saree", line: "Stitched to you, ready on the day" }, { label: "Gifts and toys", short: "Gifts", world: "bazaar", line: "Something for every birthday" },
      { label: "Books and stationery", short: "Stationery", world: "bazaar", line: "School lists packed for you" }, { label: "Home and kitchen", short: "Home", world: "bazaar", line: "Things that last in a kitchen" }, { label: "Plants and flowers", short: "Plants", world: "bazaar", line: "Green things for small balconies" }, { label: "Grocery and daily needs", short: "Grocery", world: "bazaar", line: "Send the list, we pack the bag" },
    ],
    worlds: ["bazaar", "saree", "rangoli", "mela", "diya", "mor"], sections: ["offers", "finder", "rates", "photos", "plan", "timings", "praise", "good", "doctors", "faq", "find"], shows: "counter", asks: "", selling: true,
    icons: ["bag", "shirt", "gift", "ring", "shoe", "book", "leaf", "pot", "star"], good: ["delivery", "takeaway", "exchange", "alter", "warranty", "sameday", ...FACTS],
    tell: ["What you sell, with prices, or a photo of your list", "Days and hours, and your weekly off", "Do you deliver, exchange or alter?", "Full address, and a landmark"],
    example: "We are a clothing boutique for women in {a}.\n\nOpen Monday to Saturday, 11 to 9. Sunday 11 to 5.\n\nCotton kurta 850, printed cotton saree 1400, chanderi saree 3200, cotton dupatta 450, blouse stitching from 600.\n\nWe alter what you buy here, and exchange within 7 days with the bill.\n\nAddress: ",
    ideas: ["We are closed on 26 January", "Add linen sarees, 2600", "Offer: 10% off cotton kurtas until 31 January", "The chanderi saree is sold out", "Show the bazaar design"],
    check: [CALLED, "Nothing that needs its own licence or may not be sold this way: medicines, alcohol, tobacco, gold, fireworks or copies of brands.", "Offers have a real last day, and customers’ words read like real ones.", NAMECHECK],
    pitch: "Your shelf with photos and prices, and a basket that writes the WhatsApp order for them.",
  },
  home: {
    label: "Repairs and home services", one: "business", person: "customer", people: "customers", head: "Owner", staff: "Team", staffOne: "person", list: "Charges", listOne: "charge",
    kinds: [
      { label: "AC and appliance repair", short: "Appliances", world: "toolbox", line: "At your door, with the charge told first" }, { label: "Plumbing", short: "Plumbing", world: "toolbox", line: "Leaks, taps and tanks" }, { label: "Home cleaning", short: "Cleaning", world: "gali", line: "A team, their own machines, half a day" },
      { label: "Painting", short: "Painting", world: "gali", line: "One room or the whole house" }, { label: "Carpentry and furniture", short: "Carpentry", world: "toolbox", line: "Repairs, shelves and full kitchens" },
    ],
    worlds: ["toolbox", "gali", "sealink", "barsaat", "neem", "warli"], sections: ["offers", "finder", "services", "rates", "areas", "plan", "timings", "doctors", "photos", "praise", "good", "faq", "find"], shows: "menu", asks: "visit", selling: true,
    icons: ["wrench", "tap", "snow", "roller", "broom", "plug", "truck", "clock", "star"], good: ["sameday", "warranty", "tools", "womenstaff", "gstbill", "small"],
    tell: ["What you repair or do", "The visiting charge, and your usual charges", "Which areas you go to", "Days and hours", "Do you guarantee your work, and for how long?"],
    example: "We repair ACs, fridges and washing machines in {a} and nearby.\n\nMonday to Saturday, 9 to 8.\n\nVisit and check 300. AC service 600. Gas refill from 2500. Washing machine repair from 500.\n\nWe go to Nerul, Seawoods, Belapur and Vashi. 30 days’ guarantee on our work.\n\nAddress: ",
    ideas: ["We are closed on 26 January", "We also go to Kharghar", "AC service is now 650", "Show the lane design", "Offer: 10% off deep cleaning until 31 January"],
    check: [CALLED, "It doesn’t say it is a brand’s authorised centre, unless they showed the letter.", "Nothing that needs a permit we can’t check: electrical wiring, gas lines, pest control or security guards.", NAMECHECK],
    pitch: "What you do, the visiting charge, the areas you reach, and a request for a visit.",
  },
  other: {
    label: "Something else", one: "business", person: "customer", people: "customers", head: "Owner", staff: "Team", staffOne: "person", list: "Price list", listOne: "price",
    kinds: [{ label: "Something else", short: "Something else", world: "bazaar", line: "What you do, said plainly" }],
    worlds: ["bazaar", "gali", "rangoli", "warli", "sealink", "mela", "barsaat", "diya", "neem", "kites", "library", "toolbox"], sections: ["offers", "finder", "services", "rates", "plan", "timings", "doctors", "photos", "praise", "good", "faq", "find"], shows: "menu", asks: "time", selling: true,
    icons: ["star", "heart", "clock", "gift", "bag", "book", "brush", "globe", "wrench", "truck", "music", "leaf"], good: ["delivery", "atyours", "online", "sameday", "womenstaff", "kids", ...FACTS],
    tell: ["What you do, and for whom", "What you charge", "Days and hours", "Who works there", "Full address, and a landmark"],
    example: "We take photos at weddings and birthdays in {a}.\n\nMonday to Saturday, 10 to 7.\n\nBirthday, 3 hours, 6000. Wedding, one day, from 25000. Passport photos 100.\n\nAddress: ",
    ideas: ["We are closed on 26 January", "Make the first line simpler", "Offer: 10% off until 31 January", "Show the bazaar design", "We take UPI and have parking"],
    check: [CALLED, "I looked at what this business does, and it isn’t one that we leave out.", "Offers have a real last day, and customers’ words read like real ones.", NAMECHECK],
    pitch: "A good general page for a business that isn’t on this list yet.",
  },
};
export const tradeOf = (t: unknown): TradeId => (typeof t === "string" && Object.hasOwn(TRADE, t) ? (t as TradeId) : "clinic");
export const kindIn = (t: TradeId, label: string): Kind => TRADE[t].kinds.find((k) => k.label === label) || TRADE[t].kinds[0];
/** The kind that a form sent, or null when it is none of ours. */
export const TRADES_OK = (t: unknown): TradeId | null => (typeof t === "string" && Object.hasOwn(TRADE, t) ? (t as TradeId) : null);
/** "a salon", "an x". */
export const aTrade = (t: TradeId) => `a ${TRADE[t].one}`;

/** Kinds we don't take yet, and why. Shown to nobody by itself: the form uses the words to explain, the approver to decide. */
export const LEFT_OUT: { re: RegExp; what: string; why: string }[] = [
  { re: /\b(lawyer|advocate|law firm|legal service|notary)s?\b/i, what: "lawyers", why: "the Bar Council doesn’t let them advertise" },
  { re: /\b(chartered accountant|\bca firm|company secretar\w+|cost accountant)s?\b/i, what: "chartered accountants and company secretaries", why: "their institutes limit what a website may say" },
  { re: /\b(pharmacy|pharmacist|chemist|medical store|medicine shop)\b/i, what: "medicine shops", why: "selling medicines needs a drug licence" },
  { re: /\b(loan|finance|investment|stock tips?|share market|insurance agent|chit fund|crypto|forex|mutual fund)s?\b/i, what: "loans, investments and insurance", why: "they need registration with RBI, SEBI or IRDAI" },
  { re: /\b(wine shop|liquor|beer shop|bar and|pub|tobacco|cigarette|vape|hookah|paan shop|gutkha)\b/i, what: "alcohol and tobacco", why: "they may not be advertised" },
  { re: /\b(massage|body to body|escort|dating|thai spa|day spa)\b|^spa\b/i, what: "massage centres and spas", why: "they need a local licence that we can’t check" },
  { re: /\b(astrolog\w+|jyotish|tantrik|black magic|vashikaran|matka|lottery|betting|casino|gambling)\b/i, what: "astrology, lotteries and betting", why: "the law limits what they may promise or offer" },
  { re: /\b(pest control|security (guard|agency)|placement agency|manpower|visa|immigration)\b/i, what: "pest control, security and placement agencies", why: "they need a licence that we can’t check" },
  { re: /\b(jewell?ers?|gold (shop|loan|jewell?ery)|fire ?crackers?|fireworks?|fire ?arms|guns?)\b/i, what: "gold jewellery, fireworks and arms", why: "they need a licence or hallmark that we can’t check" },
  { re: /\b(real estate|property dealer|builders? and developer|broker)s?\b/i, what: "property agents", why: "each advert needs a MahaRERA number" },
  { re: /\b(electrician|electrical contractor|gas (line|fitter))s?\b/i, what: "electrical wiring and gas lines", why: "they need a permit that we can’t check" },
  { re: /\b((pre|play|nursery|primary|high|international|public)[ -]?school|day ?care|cr[eè]che|college|university)\b/i, what: "schools and day care", why: "they need a recognition that we can’t check" },
];
export const leftOut = (text: string) => LEFT_OUT.find((x) => x.re.test(text)) ?? null;
