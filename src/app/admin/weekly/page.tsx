import { admit } from "@/lib/admin";
import { interviewWeeks } from "@/lib/admin/numbers";
import { Weekly } from "@/components/admin/weekly";
export default async function Page_() {
  const { admin } = await admit();
  return <Weekly weeks={await interviewWeeks(admin, 12)} side="interviews" />;
}
