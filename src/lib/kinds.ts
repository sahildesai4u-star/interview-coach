import type { WorldId } from "./types.ts";
export const KINDS: { label: string; short: string; world: WorldId; line: string }[] = [
  { label: "Family doctor", short: "Family", world: "neem", line: "One doctor for the whole family" },
  { label: "Children’s clinic", short: "Children", world: "kites", line: "From newborns to teenagers" },
  { label: "Women’s health and maternity", short: "Women", world: "lotus", line: "Care before, during and after birth" },
  { label: "Dental clinic", short: "Dental", world: "mogra", line: "Teeth and gums, for all ages" },
  { label: "Skin and hair clinic", short: "Skin", world: "mogra", line: "Skin, hair and nails" },
  { label: "Bones and physiotherapy", short: "Bones", world: "sealink", line: "Moving again after an injury" },
  { label: "Eye clinic", short: "Eyes", world: "jaali", line: "Eye tests, glasses and cataract" },
  { label: "Ayurveda or homeopathy", short: "Ayurveda", world: "neem", line: "By appointment, morning and evening" },
  { label: "Lab or scan centre", short: "Lab", world: "jaali", line: "Tests and scans, reports the same day" },
  { label: "Hospital or polyclinic", short: "Hospital", world: "jaali", line: "Many doctors, one front door" },
];
export const kindOf = (label: string) => KINDS.find((k) => k.label === label) || KINDS[0];
