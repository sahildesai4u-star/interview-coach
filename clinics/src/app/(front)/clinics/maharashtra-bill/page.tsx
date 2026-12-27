import { CLINIC_BILL } from "@/front/hand";
import { HandView, handMeta } from "@/front/hand-page";
export const dynamic = "force-static", metadata = handMeta(CLINIC_BILL);
export default function Page() { return <HandView p={CLINIC_BILL} />; }
