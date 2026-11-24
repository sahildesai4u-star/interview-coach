import { NextResponse } from "next/server";
// TEMPORARY diagnostic: shows only the shape of the key, never the key. Remove after use.
export async function GET() {
  const raw = process.env.ANTHROPIC_API_KEY || "";
  return NextResponse.json({
    length: raw.length,
    starts: raw.slice(0, 11),
    hasWhitespace: /\s/.test(raw),
  });
}
