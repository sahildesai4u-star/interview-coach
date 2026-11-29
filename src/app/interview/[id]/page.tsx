import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { loadOwnInterview } from "@/lib/interviews";
import type { Question } from "@/lib/claude";
import TextInterview from "./text-interview";
import VoiceInterview from "./voice-interview";
import { serverTranscribeEnabled } from "@/lib/transcribe";

export default async function InterviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) redirect(`/login?next=/interview/${id}`);

  // Loaded on the server after an ownership check (sponsored interviews are hidden from the browser client).
  const { admin, interview } = await loadOwnInterview(id, user.id);
  if (!interview) notFound();

  let sponsored: { orgName: string; doneUrl: string } | null = null;
  if (interview.org_id) {
    const [{ data: org }, { data: invite }] = await Promise.all([
      admin.from("organizations").select("name").eq("id", interview.org_id).single(),
      admin.from("candidate_invites").select("token").eq("id", interview.invite_id).single(),
    ]);
    sponsored = { orgName: org?.name || "the employer", doneUrl: `/invite/${invite?.token}` };
    if (interview.status === "completed") redirect(sponsored.doneUrl);
  } else if (interview.status === "completed") {
    redirect(`/results/${id}`);
  }

  // Only send questions to the browser — never the private "what good looks like" notes or skill areas.
  const questions = (interview.questions as Question[]).map(({ id, type, question }) => ({ id, type, question }));
  const answers = interview.answers as Record<string, { text: string }>;

  if (interview.mode === "audio" || interview.mode === "video") {
    const { data: profile } = await supabase.from("profiles").select("interview_language").eq("id", user.id).single();
    return (
      <VoiceInterview
        interviewId={id}
        role={interview.target_role}
        mode={interview.mode}
        language={sponsored ? "English" : profile?.interview_language || "English"}
        questions={questions}
        answeredIds={Object.keys(answers).filter((k) => answers[k]?.text)}
        sponsored={sponsored}
        serverTranscribe={serverTranscribeEnabled()}
      />
    );
  }

  return (
    <TextInterview
      interviewId={id}
      role={interview.target_role}
      questions={questions}
      initialAnswers={Object.fromEntries(Object.entries(answers).map(([k, v]) => [k, v.text]))}
    />
  );
}
