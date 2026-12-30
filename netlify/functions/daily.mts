// Once a day at 9 in the morning in India: the same job that Vercel's own schedule starts there.
export default async () => {
  const r = await fetch(`${process.env.URL}/api/cron/daily`, { headers: { authorization: `Bearer ${process.env.CRON_SECRET || ""}` } });
  if (!r.ok) console.error("Daily job", r.status);
};
