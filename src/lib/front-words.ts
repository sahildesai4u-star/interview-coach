import { WA_OFF } from "./config.ts";
import type { TradeId } from "./types.ts";
// What proveo.in says to each kind of business: on its own page, and on the front page when it is picked.
export type FrontWords = { path: string; title: string; h1: string; desc: string; does: [string, string][]; rules: { h: string; p: string; list: [string, string][] }; faq: [string, string][] };
const FAIR: [string, string] = ["Invented reviews", "Customers’ words go up only when you type them in and confirm that a real person said them. AI never writes one."];
const WORDS: Record<TradeId, FrontWords> = {
  clinic: {
    path: "clinics", title: "A website for your clinic, with a searchable rate list", h1: "Put your clinic’s board up on the internet",
    desc: "Your clinic’s rate list, timings and doctors in English, Marathi and Hindi, at your own address. AI builds it, a person checks it, and the 14 free days start when you turn it on.",
    does: [["A rate list patients can search", "In three languages, with a sheet you can print for the wall. Photograph your rate board and tick each price as right."], ["Timings that know the time", "Patients see whether you’re open now, and which session comes next."], ["Requests for a time, on WhatsApp", "One number of yours gets each request. Confirm it with one tap and the patient is told."]],
    rules: { h: "What a clinic’s site leaves out, and why", p: "India’s medical council tightened its advertising rules in October 2026. A clinic may inform patients. It may not praise itself.", list: [["Patient reviews", "Not allowed on a doctor’s site, even with the patient’s consent. Your site can link to your page on Google."], ["“Best”, “No. 1” and promises of a cure", "The builder stops these words in all three languages."], ["Offers and free check-ups", "Your normal rates are welcome. Discounts are not."], ["Questions about an illness", "Patients leave a name, a number and a time. There is no box for symptoms."]] },
    faq: [["Does a clinic have to have a website by law?", "No. Maharashtra passed a clinic bill in December 2026 that asks for a rate list to be shown, but it is not in force yet. A website is a useful place for the list. It is not compulsory."], ["Can I show my patients’ reviews?", "No. The medical council’s rules don’t allow patient reviews on a doctor’s own site. You can link to your page on Google."]],
  },
  salon: {
    path: "salons", title: "A website for your salon or beauty parlour, with a service menu", h1: "Put your salon’s menu up on the internet",
    desc: "A salon website with your service menu, prices and time added up as customers tick, and requests for a chair on your WhatsApp. Built by AI, checked by a person, in English, Marathi and Hindi.",
    does: [["A menu people tick from", "Haircut, facial, manicure: the time and the price add up as they pick, so nobody asks “how much for both?”"], ["A chair asked for in two taps", "They pick a day and a time you’re open. You confirm on WhatsApp, or offer another time."], ["Offers that end by themselves", "Every offer has a last day. After it, the offer leaves the page without you doing anything."]],
    rules: { h: "What a salon’s site leaves out", p: "You may show offers and customers’ words. They only have to be true.", list: [FAIR, ["Medical work", "Botox, fillers, laser and hair transplants belong to doctors. A salon’s site doesn’t list them."], ["Offers with no last day", "An offer that never ends is only a price. Put a date on it, and the builder does the rest."]] },
    faq: [["How much does a salon website cost here?", "PRICE"], ["Can customers book a slot online?", "They ask for a day and a time, with the services they ticked. It becomes a booking when you confirm it on WhatsApp. That way two people never get the same chair."], ["Can I put prices that start “from”?", "Yes. Hair colour from ₹1,800 shows exactly like that, and the total says “from” too."]],
  },
  classes: {
    path: "coaching-classes", title: "A website for coaching classes and tutors, with batches and fees", h1: "Put your timetable up on the internet",
    desc: "A website for tuition, coaching and hobby classes: batches by day, fees, teachers, and demo class requests on WhatsApp. Built by AI, checked by a person, in English, Marathi and Hindi.",
    does: [["Your week on one board", "Every batch on the days it meets, with its time and fee. Mark one as full and parents see that at once."], ["Demo classes asked for by batch", "A parent picks the batch and one of its next days. The request reaches your WhatsApp."], ["Teachers with their real degrees", "Only what you tell us goes up. Nothing is rounded up or made to sound bigger."]],
    rules: { h: "What a class’s site leaves out, and why", p: "India’s consumer protection authority set rules for coaching advertisements in November 2024. They bar false claims and promises. We follow the same line for every class, large or small.", list: [["Promises of marks, ranks or admission", "The builder stops them in all three languages."], ["Student names, photos and results", "The rules ask for the student’s written consent, given after the result. We can’t check that, so results stay off for now."], ["“Only 2 seats left”", "Made-up hurry is barred. A batch is full or it isn’t."], FAIR] },
    faq: [["How much does a website for coaching classes cost?", "PRICE"], ["Can I show my toppers’ photos?", "Not for now. The 2024 rules ask for each student’s written consent, given after the result, and we have no way to check it yet."], ["I teach at home. Is this for me?", "Yes. A home tutor’s page works with one batch and one phone number, and you can leave the exact house number out."]],
  },
  food: {
    path: "cafes-and-home-bakers", title: "A website for cafes, home bakers and tiffin kitchens, with a menu", h1: "Put your menu up on the internet",
    desc: "A menu with veg marks and prices, WhatsApp orders, table requests and your FSSAI number, at your own address. For cafes, home bakers, tiffin services and small restaurants.",
    does: [["A menu with a basket", "They tap Add, see the total and send you the order on WhatsApp. No app, and no commission to us."], ["Veg, egg and non-veg marks", "The marks everyone knows, and a switch that shows only the veg dishes."], ["Tables for six at eight", "They ask for a day, a time and the number of people. You confirm on WhatsApp."]],
    rules: { h: "What a kitchen’s site needs, and leaves out", p: "Every food business in India needs an FSSAI registration or licence, home kitchens too. We ask for the 14-digit number before your site opens.", list: [["The FSSAI number is shown", "It stands at the foot of your page, and a person checks it in FSSAI’s own search."], ["Dishes sold as a cure", "No food on your page may claim to treat an illness or take off weight."], FAIR] },
    faq: [["How much does a website for a cafe or home baker cost?", "PRICE"], ["Do you take a cut of my orders?", "No. The order goes from your customer’s WhatsApp to yours. You agree on payment and delivery with them."], ["I bake at home. Do I need an FSSAI number?", "Yes, home kitchens that sell food need to register too. You can build your page while you wait for the number. It opens once you have it."]],
  },
  gym: {
    path: "gyms-and-yoga", title: "A website for gyms, yoga studios and sports coaching", h1: "Put your classes up on the internet",
    desc: "Your classes across the week, membership plans, coaches, and trial class requests on WhatsApp. For gyms, yoga studios, zumba, martial arts and sports coaching.",
    does: [["Classes across the week", "From the first one at sunrise to the last at night, on the days they meet."], ["A trial asked for in two taps", "They pick a class and one of its next days. You get their name and number on WhatsApp."], ["Plans and fees, said plainly", "A month, three months or one class. People decide faster when they don’t have to call for the price."]],
    rules: { h: "What a studio’s site leaves out", p: "Exercise is good news by itself. It needs no promises.", list: [["“Lose 10 kilos in 30 days”", "Promises about weight, muscles or an illness are stopped in all three languages."], ["Before and after pictures", "They read as a promise to the next person, so they stay off."], ["Medicines, injections and steroids", "Never on a page we host."], FAIR] },
    faq: [["How much does a gym or yoga website cost?", "PRICE"], ["Can members pay their fees on the site?", "Not yet. The page shows your plans and fees, and members pay you the way they do today."], ["Can I have a batch for women only?", "Yes. Say so in the batch, and it shows in the week and in the request."]],
  },
  shop: {
    path: "shops-and-boutiques", title: "A website for shops and boutiques, with WhatsApp orders", h1: "Put your shelf up on the internet",
    desc: "Your products with photos and prices, and a bag that writes the WhatsApp order. For boutiques, tailors, gift shops, stationery, home and kitchen, plants and groceries.",
    does: [["Your shelf, with prices", "Each product gets a card, with your photo or a cloth in your design’s colours until you add one."], ["A bag that writes the order", "Customers fill it and send it to your WhatsApp. No online payment to set up."], ["Sold out in one tap", "Mark it, and nobody comes across town for a saree that went yesterday."]],
    rules: { h: "What a shop’s site leaves out", p: "Most things can go on the shelf. A few need licences that we can’t check yet.", list: [["Medicines, alcohol, tobacco, gold and fireworks", "Each has its own licence or advertising rules, so we don’t open those shops for now."], ["Copies of brands", "Nothing sold as a brand that it isn’t."], FAIR, ["Offers with no last day", "Every offer has a date, and leaves the page after it."]] },
    faq: [["How much does a website for a shop cost?", "PRICE"], ["Is this an online store with payments?", "No. Customers send their order on WhatsApp and you agree on payment and delivery there. It suits a shop that already sells to people it knows."], ["How many products can I put up?", "Up to 200. Start with the ones people ask for most."]],
  },
  home: {
    path: "repairs-and-home-services", title: "A website for repair and home service businesses", h1: "Put your number where the leak is",
    desc: "What you repair, your visiting charge, the areas you reach and visit requests on WhatsApp. For AC and appliance repair, plumbing, cleaning, painting and carpentry.",
    does: [["The charge, before the call", "Visiting charge and usual prices, so nobody is surprised at the door."], ["The areas you go to", "Your stops on a line. People tap theirs and ask for a visit."], ["Visits asked for by day and hour", "The request says which area and what for. You confirm on WhatsApp from the last job."]],
    rules: { h: "What a home service’s site leaves out", p: "People let you into their homes. The page should only say what is so.", list: [["“Authorised service centre”", "Only with the brand’s letter. Otherwise say which brands you repair."], ["Electrical wiring, gas lines and pest control", "These need permits that we can’t check yet."], FAIR] },
    faq: [["How much does a website for a repair business cost?", "PRICE"], ["I have no shop. What address do I put?", "Your area is enough. The page shows where you go, not where you live."], ["Can I list the brands I repair?", "Yes, as “we repair”. Calling yourself a brand’s own centre needs its letter."]],
  },
  other: {
    path: "small-businesses", title: "A website for any small business, built the same day", h1: "Put your board up on the internet",
    desc: "A good, plain website for photographers, planners, tutors, makers and any small business that isn’t on our list yet. Built by AI, checked by a person, in English, Marathi and Hindi.",
    does: [["A page that suits any trade", "What you do, what it costs, when you’re open, and a way to ask for a time."], ["A drawing of its own", "Each site opens on a moving scene made for it. Drawing, colours and lettering can change with a tap."], ["Tell us what you do", "When enough people run the same kind of business, we make designs for it."]],
    rules: { h: "Businesses we don’t open sites for yet", p: "Some work has its own advertising rules or licences. Until we can check them, we would rather say no.", list: [["Lawyers and chartered accountants", "Their councils limit what they may advertise."], ["Medicines, alcohol, tobacco and betting", "Barred or tightly licensed."], ["Loans, investments and insurance", "Only registered firms may offer these."], ["Property agents, security, placement and pest control", "Each needs a registration that we can’t check yet."]] },
    faq: [["How much does it cost?", "PRICE"], ["My kind of business isn’t on the list. Can I still start?", "Yes, unless it’s one of the few that we leave out. You get a general page now, and it can move to its own kind of page later."]],
  },
};
/** Until WhatsApp is set up, requests come by email and the owner calls back. Orders are not touched: those go from the customer's own WhatsApp. */
const BY_MAIL: [string, string][] = [
  ["Requests for a time, on WhatsApp", "Requests for a time, by email"],
  ["One number of yours gets each request. Confirm it with one tap and the patient is told.", "An email tells you about each request. The name and number are on your own page, so you can call and confirm."],
  ["requests for a chair on your WhatsApp", "requests for a chair by email"],
  ["requests for a time on your WhatsApp", "requests for a time by email"],
  ["The request reaches your WhatsApp.", "The request reaches you by email."],
  ["You get their name and number on WhatsApp.", "An email tells you, and their name and number are on your page."],
  ["when you confirm it on WhatsApp", "when you call and confirm it"],
  ["You confirm on WhatsApp", "You call to confirm"],
  ["requests on WhatsApp", "requests by email"],
  ["Requests on WhatsApp", "Requests by email"],
];
export const byMail = (s: string, off = WA_OFF) => (off ? BY_MAIL.reduce((t, [a, b]) => t.replaceAll(a, b), s) : s);
const each = <T,>(x: T, f: (s: string) => string): T => (typeof x === "string" ? f(x) : Array.isArray(x) ? x.map((y) => each(y, f)) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, each(v, f)])) : x) as T;
export const wordsFor = (off: boolean) => each(WORDS, (s) => byMail(s, off));
export const FRONT = wordsFor(WA_OFF);
export const tradeAt = (path: string) => (Object.keys(FRONT) as TradeId[]).find((t) => FRONT[t].path === path);
