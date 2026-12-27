import { NAVI_MUMBAI } from "@/front/hand";
import { HandView, handMeta } from "@/front/hand-page";
export const dynamic = "force-static", metadata = handMeta(NAVI_MUMBAI);
export default function Page() { return <HandView p={NAVI_MUMBAI} />; }
