"use client";
import { send } from "@/components/api";
export const SignOut = () => <button type="button" className="link" onClick={async () => { await send("/api/signout", {}); location.assign("/"); }}>Sign out</button>;
