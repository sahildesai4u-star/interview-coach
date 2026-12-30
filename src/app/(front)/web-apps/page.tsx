import { WEB_APPS } from "@/front/hand";
import { HandView, handMeta } from "@/front/hand-page";
export const dynamic = "force-static", metadata = handMeta(WEB_APPS);
export default function Page() { return <HandView p={WEB_APPS} />; }
