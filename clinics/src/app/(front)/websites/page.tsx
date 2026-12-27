import { WEBSITES } from "@/front/hand";
import { HandView, handMeta } from "@/front/hand-page";
export const dynamic = "force-static", metadata = handMeta(WEBSITES);
export default function Page() { return <HandView p={WEBSITES} />; }
