import { redirect } from "next/navigation";
import { ADMIN } from "@/lib/config";
/** Approvals moved to Proveo's shared admin. Old emails still link here. */
export default function Desk() { redirect(`${ADMIN}/websites/approvals`); }
