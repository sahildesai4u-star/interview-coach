import type { IdeaId, Tri } from "../lib/types.ts";
/** What a page has to know about an idea before, or without, its drawing code: that code is fetched only when something must be drawn anew (see components/art.ts). */
export type IdeaFacts = {
  /** For the owner. */
  name: string;
  /** What changes between two businesses with the same idea, with a word for the AI on when to pick it. */
  casts: Record<string, string>;
  /** The subject itself runs behind the words, so they are written in light ink on it. */
  wide?: boolean;
  /** Has parts that CSS can't move. Checked against the drawings in tests/light.test.ts. */
  moves?: boolean;
  tap: Tri;
};
export const FACTS: Record<IdeaId, IdeaFacts> = {
  kites: { name: "Kites on a string", moves: true, casts: { school: "school subjects", maths: "sums", science: "flasks and leaves", language: "books and the globe", computer: "code", music: "notes", art: "brushes", play: "balls and sport", plain: "plain paper kites, for anything else" },
    tap: { en: "Tap a kite", mr: "पतंगावर टॅप करा", hi: "पतंग पर टैप करें" } },
  rep: { name: "One good round", moves: true, casts: { yoga: "yoga, pilates, meditation", gym: "gyms, strength, weights", rope: "fitness studios, HIIT, children's fitness", fight: "karate, taekwondo, self-defence", dance: "garba, zumba, folk or classical dance", cricket: "cricket and other sports coaching" },
    tap: { en: "Tap to change the pace", mr: "वेग बदलण्यासाठी टॅप करा", hi: "रफ़्तार बदलने को टैप करें" } },
  shutter: { name: "The shutter goes up", moves: true, casts: { cloth: "sarees, clothes, fabric, tailor", books: "books and stationery", jars: "grocery, spices, sweets, pickles", plants: "plants and flowers", toys: "toys and games", pots: "kitchen and home things", cakes: "cakes and sweets", bottles: "beauty, hair and skin products, salons", shoes: "shoes and bags", tools: "hardware, electrical, repairs", gifts: "gifts, or any other shop" },
    tap: { en: "Tap to roll the shutter up again", mr: "शटर पुन्हा उघडण्यासाठी टॅप करा", hi: "शटर फिर से खोलने को टैप करें" } },
  house: { name: "The house, opened up", casts: { water: "plumbing, leaks, tanks", cool: "AC, fridge and appliance repair", paint: "painting, waterproofing", clean: "cleaning, pest-free homes, laundry", wood: "carpentry, furniture, kitchens", power: "small electrical appliances, CCTV, smart home" },
    tap: { en: "Tap a room", mr: "एखाद्या खोलीवर टॅप करा", hi: "किसी कमरे पर टैप करें" } },
  tree: { name: "Under the big tree", casts: { neem: "clinics, ayurveda, anything calm", gulmohar: "lively places, summer, children", banyan: "old family places, learning, big groups", amaltas: "bright, cheerful, women and children", champa: "wellness, skin, dental, soft and clean" },
    tap: { en: "Tap the tree", mr: "झाडावर टॅप करा", hi: "पेड़ पर टैप करें" } },
  road: { name: "On the road to you", moves: true, casts: { parcels: "deliveries, gifts, any other business", tiffin: "tiffin, home food", books: "tuition at home, books, library", tools: "repairs and services at home", cloth: "tailor, clothes, laundry", camera: "photographer, video, events", flowers: "florist, decorator, weddings", music: "music, entertainment, classes", paint: "painter, artist, printing", plants: "nursery, garden, farm produce" },
    tap: { en: "Tap the bicycle", mr: "सायकलवर टॅप करा", hi: "साइकिल पर टैप करें" } },
  rain: { name: "Everyone's umbrella", casts: { rain: "monsoon rain, cosy and dependable; clinics, repairs, tea, shops", sun: "bright sun, umbrellas for shade; seaside, summer, markets", petals: "falling petals; weddings, beauty, celebrations" },
    tap: { en: "Tap an umbrella", mr: "छत्रीवर टॅप करा", hi: "छाते पर टैप करें" } },
  hair: { name: "Hair on the wind", wide: true, moves: true, casts: { loose: "hair salons, cuts, straight and silky", plait: "parlours, bridal hair, traditional", curls: "curly hair, texture, young studios", colour: "hair colour and highlights", mogra: "bridal, flowers, spa and oil" },
    tap: { en: "Tap for a gust of wind", mr: "वाऱ्याची झुळूक येण्यासाठी टॅप करा", hi: "हवा का झोंका लाने को टैप करें" } },
  hand: { name: "Henna that grows", casts: { mehendi: "mehendi artists, festive parlours", bridal: "bridal make-up and wedding work", nails: "nail studios, manicure, bright and modern", glow: "skin care, facials, spa, clean and simple" },
    tap: { en: "Tap the hand to draw it again", mr: "नक्षी पुन्हा काढण्यासाठी हातावर टॅप करा", hi: "फिर से रचाने को हाथ पर टैप करें" } },
  mirror: { name: "The chair by the mirror", moves: true, casts: { barber: "barber shops, beard and shave, men", unisex: "unisex salons, quick cuts", kids: "children's haircuts, family salons" },
    tap: { en: "Tap for a snip", mr: "कात्री चालवण्यासाठी टॅप करा", hi: "कैंची चलाने को टैप करें" } },
  pour: { name: "The long pour", moves: true, casts: { chai: "tea stall, snacks, any small cafe", coffee: "coffee, filter coffee, breakfast places", cake: "baker, cakes, desserts, chocolates", thali: "restaurant, tiffin, home kitchen, meals", sweets: "mithai, jalebi, farsan, fried snacks" },
    tap: { en: "Tap the pour", mr: "धारेवर टॅप करा", hi: "धार पर टैप करें" } },
};
