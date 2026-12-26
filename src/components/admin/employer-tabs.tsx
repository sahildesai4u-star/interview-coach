import Link from "next/link";
export function Tabs({ now, fresh }: { now: "" | "requests" | "orgs" | "plans"; fresh?: number }) {
  return <nav className="seg" aria-label="Employers">{([["", "Overview"], ["requests", "Requests"], ["orgs", "Workspaces"], ["plans", "Plan guide"]] as const).map(([k, l]) => <Link key={k} href={`/admin/employers${k && `/${k}`}`} aria-current={now === k ? "page" : undefined}>{l}{k === "requests" && fresh ? <i>{fresh}</i> : null}</Link>)}</nav>;
}
