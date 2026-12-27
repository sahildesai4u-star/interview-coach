import { CLINICS } from "@/front/hand";
import { HandView, handMeta } from "@/front/hand-page";
export const dynamic = "force-static", metadata = handMeta(CLINICS);
export default function Page() { return <HandView p={CLINICS} />; }
