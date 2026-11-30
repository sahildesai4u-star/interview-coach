type Msg = { id: string; is_admin: boolean; body: string; created_at: string; source?: string | null; author_email?: string | null };

export function TicketThread({ messages, viewer }: { messages: Msg[]; viewer: "user" | "admin" }) {
  return (
    <div className="space-y-3">
      {messages.map((m) => {
        const mine = viewer === "admin" ? m.is_admin : !m.is_admin;
        return (
          <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${mine ? "bg-brand-dark text-white" : "border border-line bg-white"}`}>
              <p className={`mb-1 text-[11px] font-semibold ${mine ? "text-white/80" : "text-muted"}`}>
                {m.is_admin ? "Support team" : "Customer"}{viewer === "admin" && m.author_email ? ` (${m.author_email})` : ""} · {new Date(m.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                {m.source === "email" && <span className={`ml-2 rounded-full px-1.5 py-px text-[10px] ${mine ? "bg-white/20" : "bg-raised"}`}>✉ by email</span>}
              </p>
              <p className="whitespace-pre-wrap">{m.body}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
