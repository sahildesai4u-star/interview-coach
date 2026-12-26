import { admit } from "@/lib/admin";
import { websiteWeeks } from "@/lib/admin/numbers";
import { overview } from "@/lib/websites";
import { Weekly } from "@/components/admin/weekly";
import { Away } from "@/components/admin/web-bits";
export default async function Page_() {
  await admit();
  const o = await overview();
  return "error" in o ? <Away title="Week by week" why={o.error} /> : <Weekly weeks={websiteWeeks(o, 12)} side="websites" />;
}
