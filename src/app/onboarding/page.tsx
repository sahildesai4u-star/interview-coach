import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import OnboardingForm from "./form";
import DeleteAccount from "./delete-account";
import { isAdminUser } from "@/lib/admin";

export const metadata = { title: "Your profile · Proveo" };

export default async function OnboardingPage() {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login");
  if (await isAdminUser(user.id)) redirect("/admin"); // admins don't take interviews
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-bold">{profile?.onboarded ? "Update your profile" : "Let's set up your interview"}</h1>
      <p className="mt-1 text-sm text-muted">
        The AI interviewer uses your CV and target role to ask the questions you're most likely to face.
      </p>
      <OnboardingForm
        initial={{
          full_name: profile?.full_name || "",
          target_role: profile?.target_role || "",
          experience_level: profile?.experience_level || "",
          industry: profile?.industry || "",
          interview_language: profile?.interview_language || "English",
          interview_date: profile?.interview_date || "",
          hasCv: Boolean(profile?.cv_text),
        }}
      />
      {profile?.onboarded && <DeleteAccount />}
    </div>
  );
}
