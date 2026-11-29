import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { getSwitches } from "@/lib/switches";
import { FEATURE_SWITCHES, type SwitchId } from "@/lib/config";
import SwitchToggle from "./switch-toggle";

export default async function SwitchesPage() {
  const ctx = await requireAdmin();
  if (!ctx) notFound();
  const sw = await getSwitches();
  return (
    <div className="grid max-w-5xl gap-4 lg:grid-cols-2">
      {(["candidate", "employer"] as const).map((side) => (
        <section key={side} className="card">
          <h2 className="font-semibold">{side === "candidate" ? "Candidate side" : "Employer side"}</h2>
          <p className="text-sm text-muted">Turn a feature off instantly if something goes wrong, without a new release. People see a friendly &ldquo;paused for maintenance&rdquo; message.</p>
          <div className="mt-2 divide-y divide-line">
            {(Object.keys(FEATURE_SWITCHES) as SwitchId[]).filter((id) => FEATURE_SWITCHES[id].side === side).map((id) => (
              <SwitchToggle key={id} id={id} on={sw[id]} label={FEATURE_SWITCHES[id].label} hint={FEATURE_SWITCHES[id].hint} disabled={ctx.level !== "super"} />
            ))}
          </div>
        </section>
      ))}
      {ctx.level !== "super" && <p className="text-xs text-muted lg:col-span-2">Only a super admin can change switches.</p>}
    </div>
  );
}
