import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import HomeView from "./home-view";

export const metadata = { title: "Dashboard · Proveo" };

export default async function Dashboard() {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login");
  return <HomeView db={supabase} user={user} />;
}
