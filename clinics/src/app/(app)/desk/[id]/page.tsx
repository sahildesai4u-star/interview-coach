import { redirect } from "next/navigation";
import { ADMIN } from "@/lib/config";
export default async function One({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; redirect(`${ADMIN}/websites/${/^[a-f0-9]{24}$/.test(id) ? id : "approvals"}`); }
