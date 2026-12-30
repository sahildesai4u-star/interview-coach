import { PAYMENTS } from "@/front/hand";
import { HandView, handMeta } from "@/front/hand-page";
export const dynamic = "force-static", metadata = handMeta(PAYMENTS);
export default function Page() { return <HandView p={PAYMENTS} />; }
