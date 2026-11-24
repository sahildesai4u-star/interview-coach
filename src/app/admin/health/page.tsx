import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import RunCheck from "./run-check";

export default async function HealthPage() {
  if (!(await requireAdmin())) notFound();
  return (
    <section className="card space-y-3">
      <h2 className="font-semibold">AI health check</h2>
      <p className="text-sm text-muted">
        Runs every employer AI step once on made-up sample data: drafting an 18-question bank, screening a CV (including one that tries to trick the AI), writing CV follow-up questions, drawing a candidate&apos;s questions and scoring an interview. Costs about ₹5 per run.
      </p>
      <RunCheck />
    </section>
  );
}
