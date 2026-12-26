"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CodeForm, Paper, second, SetUp } from "./second";
import { toast } from "./toast";
export function SecurityTools({ on }: { on: boolean }) {
  const router = useRouter(), [open, setOpen] = useState<"" | "set" | "paper" | "phone">(""), [codes, setCodes] = useState<string[] | null>(null), end = (say?: string) => { setOpen(""); setCodes(null); if (say) toast(say); router.refresh(); };
  if (codes) return <Paper codes={codes} done={() => end("Your old paper codes no longer work")} />;
  if (open === "set") return <SetUp done={() => end("The authenticator is on")} />;
  if (open === "paper") return <CodeForm act="paper" yes="Make 8 new codes" cancel={() => setOpen("")} done={(r) => setCodes(r.paper as string[])}><p>Type the code on your phone now. The old paper codes stop working.</p></CodeForm>;
  if (open === "phone") return <CodeForm act="new-phone" yes="Use a new phone" paper cancel={() => setOpen("")} done={() => { window.location.href = on ? "/second-step" : "/admin/security"; }}><p>Type a code from the old phone, or one of your paper codes. Then you set up the new one at once.</p></CodeForm>;
  return <div className="acts">{on ? <><button type="button" className="btn" onClick={() => setOpen("phone")}>I have a new phone</button><button type="button" className="btn" onClick={() => setOpen("paper")}>New paper codes</button><button type="button" className="btn" onClick={async () => { const r = await second("others"); toast(r.error || r.say || "Done", Boolean(r.error)); }}>Sign out everywhere else</button></> : <button type="button" className="btn main" onClick={() => setOpen("set")}>Set it up</button>}</div>;
}
