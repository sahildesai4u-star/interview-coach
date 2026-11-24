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
    <section className="card max-w-2xl">
      <h2 className="font-semibold">Feature switches</h2>
      <p className="text-sm text-muted">Turn a feature off instantly if something goes wrong, without a new release. People see a friendly &ldquo;paused for maintenance&rdquo; message.</p>
      <div className="mt-2 divide-y divide-line">
        {(Object.keys(FEATURE_SWITCHES) as SwitchId[]).map((id) => (
          <SwitchToggle key={id} id={id} on={sw[id]} label={FEATURE_SWITCHES[id].label} hint={FEATURE_SWITCHES[id].hint} disabled={ctx.level !== "super"} />
        ))}
      </div>
      {ctx.level !== "super" && <p className="mt-3 text-xs text-muted">Only a super admin can change switches.</p>}
    </section>
  );
}
