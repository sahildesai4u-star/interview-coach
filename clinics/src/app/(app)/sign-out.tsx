"use client";
import { send } from "@/components/api";
export const SignOut = () => <button type="button" className="link" onClick={async () => { try { localStorage.removeItem("proveo-owner"); } catch { /* private window */ } await send("/api/signout", {}); location.assign("/"); }}>Sign out</button>;
