import { writeFileSync } from "node:fs";
import { words } from "../src/front/words.ts";
writeFileSync(new URL("../src/app/letters/words.json", import.meta.url), JSON.stringify(words(), null, 1) + "\n");
