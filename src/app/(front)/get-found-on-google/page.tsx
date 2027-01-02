import { FOUND } from "@/front/hand";
import { HandView, handMeta } from "@/front/hand-page";
export const dynamic = "force-static", metadata = handMeta(FOUND);
export default function Page() { return <HandView p={FOUND} />; }
