import { scoreCard } from "@/lib/gussa/card";
import { readChallenge } from "@/lib/gussa/token";
import { allow, clientIp, tooMany } from "@/lib/rate-limit";

// The score card as a picture. The code holds only the customer, the score and the temper, so there is nothing private to show.
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const c = readChallenge((await params).code);
  if (!c) return new Response("Not found.", { status: 404 });
  if (!allow(`gussa-card:${clientIp(request)}`, 20, 60)) return tooMany();
  return scoreCard(c);
}
