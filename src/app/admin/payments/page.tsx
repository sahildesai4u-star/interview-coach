import Link from "next/link";
import { admit } from "@/lib/admin";
import { all, sum } from "@/lib/admin/all";
import { ago, DAY, dayTime, inr } from "@/lib/admin/ist";
import { PURPOSE, stuckPayments } from "@/lib/admin/refund";
import { Act } from "@/components/admin/act";
import { PayState, RefundButton } from "@/components/admin/pay-bits";
import { Down, Filter, None, Num, Page, Pages, Rows, Search, Sheet } from "@/components/admin/ui";

const SIZE = 30;
type P = { id: string; user_id: string; amount_inr: number; purpose: string; status: string; provider_payment_id: string | null; created_at: string };
export default async function Payments({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; page?: string }> }) {
  const { admin, level } = await admit(), s = await searchParams, show = s.show || "", raw = (s.q || "").trim().slice(0, 80), t = raw.replace(/[%,()"\\*]/g, " ").trim(), page = Math.max(1, Number(s.page) || 1), month = new Date(Date.now() - 30 * DAY).toISOString();
  const [stuck, recent, { data: backs }] = await Promise.all([stuckPayments(admin), all<P>(() => admin.from("payments").select("id, user_id, amount_inr, purpose, status, provider_payment_id, created_at").gte("created_at", month).order("created_at", { ascending: false })), admin.from("refunds").select("*").order("created_at", { ascending: false }).limit(50)]);
  let q = admin.from("payments").select("id, user_id, amount_inr, purpose, status, provider_payment_id, created_at", { count: "exact" });
  if (/^[0-9a-f-]{36}$/.test(t)) q = q.eq("id", t);
  else if (t) { const { data: who } = await admin.from("profiles").select("id").or(`email.ilike.%${t}%,full_name.ilike.%${t}%`).limit(50); const ids = (who || []).map((x) => x.id); q = q.or(`provider_payment_id.ilike.%${t}%,provider_order_id.ilike.%${t}%${ids.length ? `,user_id.in.(${ids.join(",")})` : ""}`); }
  if (show === "stuck") q = q.in("id", stuck.length ? stuck.map((x) => x.payment) : ["00000000-0000-0000-0000-000000000000"]); else if (["paid", "created", "refunded", "failed"].includes(show)) q = q.eq("status", show);
  const { data, count } = await q.order("created_at", { ascending: false }).range((page - 1) * SIZE, page * SIZE - 1), list = (data || []) as P[], ids = [...new Set(list.map((x) => x.user_id))], { data: people } = ids.length ? await admin.from("profiles").select("id, full_name, email").in("id", ids) : { data: [] };
  const paid = recent.filter((x) => x.status === "paid"), left = recent.filter((x) => x.status === "created"), kinds = Object.entries(PURPOSE).map(([k, label]) => ({ label, value: sum(paid.filter((x) => x.purpose === k), (x) => x.amount_inr) })).filter((x) => x.value).sort((a, b) => b.value - a.value), waiting = new Set(stuck.map((x) => x.payment));
  return (
    <Page title="Payments" sub="What candidates paid. Employers' payments are with each employer." actions={<Down what="payments">Excel</Down>}>
      <div className="week"><Num label="Money in, 30 days" value={inr(sum(paid, (x) => x.amount_inr))} more={`${paid.length} payments`} /><Num label="Started, never paid" value={left.length} more={paid.length + left.length ? `${Math.round((paid.length / (paid.length + left.length)) * 100)}% of checkouts are paid` : undefined} href="/admin/payments?show=created" /><Num label="Refunded, all time" value={inr(sum((backs || []).filter((x) => x.status === "sent"), (x) => x.amount_inr))} href="/admin/payments?show=refunded" /><Num label="Paid, not delivered" value={stuck.length} more={stuck.length ? "Deliver these first" : "None waiting"} href="/admin/payments?show=stuck" /></div>
      <div>
        <div className="bar"><Search q={/^[0-9a-f-]{36}$/.test(raw) ? "" : raw} place="Name, email or payment number" keep={{ show }} /><Filter base="/admin/payments" name="show" now={show} keep={{ q: raw }} of={[["", "All"], ["paid", "Paid"], ["stuck", "Not delivered", stuck.length], ["created", "Not finished"], ["refunded", "Refunded"]]} /></div>
        <Sheet flat>
          {list.length ? <table className="tbl stackable"><thead><tr><th>Who</th><th>What</th><th className="r">Amount</th><th>State</th><th>When</th><th /></tr></thead><tbody>{list.map((x) => { const p = people?.find((y) => y.id === x.user_id), back = backs?.find((b) => b.payment_id === x.id && b.status !== "failed"); return (
            <tr key={x.id}><td><Link href={`/admin/customers/${x.user_id}`}>{p?.full_name || p?.email || "Someone"}</Link><small>{x.provider_payment_id || "No payment number"}</small></td><td data-l="What">{PURPOSE[x.purpose] || x.purpose}</td><td className="r" data-l="Amount"><b>{inr(x.amount_inr)}</b></td><td data-l="State"><span><PayState p={x} stuck={waiting.has(x.id)} />{back && <small>{back.reason}</small>}</span></td><td data-l="When"><span title={dayTime(x.created_at)}>{ago(x.created_at)}</span></td>
              <td><div className="acts">{waiting.has(x.id) && <Act act="payment.deliver" data={{ id: x.id }} className="btn slim main" ask={{ title: "Deliver it now?", text: `${PURPOSE[x.purpose] || x.purpose} for ${p?.email || "this person"}. Check first that they don't have it already.`, yes: "Deliver it" }}>Deliver</Act>}{x.status === "created" && <Act act="payment.ask" data={{ id: x.id }} className="btn slim">Ask Razorpay</Act>}{x.status === "paid" && level === "super" && <RefundButton p={x} who={p?.email} missing={waiting.has(x.id)} />}</div></td></tr>); })}</tbody></table>
            : <None title={show === "stuck" ? "Everything that was paid for was delivered" : "No payments here"}>{raw ? "Try the email, or the number that starts with pay_." : undefined}</None>}
          <Pages base="/admin/payments" page={page} size={SIZE} total={count || 0} keep={{ q: raw, show }} />
        </Sheet>
      </div>
      {kinds.length > 0 && <Sheet title="What people buy, last 30 days"><Rows of={kinds} show={inr} /></Sheet>}
    </Page>
  );
}
