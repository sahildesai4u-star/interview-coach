import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import type { Question } from "@/lib/claude";
import TextInterview from "./text-interview";
import VoiceInterview from "./voice-interview";

export default async function InterviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) redirect("/login");

  const { data: interview } = await supabase.from("interviews").select("*").eq("id", id).single();
  if (!interview) notFound();
  if (interview.status === "completed") redirect(`/results/${id}`);

  // Only send questions to the browser — never the private "what good looks like" notes.
  const questions = (interview.questions as Question[]).map(({ id, type, question }) => ({ id, type, question }));
  const answers = interview.answers as Record<string, { text: string }>;

  if (interview.mode === "audio" || interview.mode === "video") {
    const { data: profile } = await supabase.from("profiles").select("interview_language").eq("id", user.id).single();
    return (
      <VoiceInterview
        interviewId={id}
        role={interview.target_role}
        mode={interview.mode}
        language={profile?.interview_language || "English"}
        questions={questions}
        answeredIds={Object.keys(answers).filter((k) => answers[k]?.text)}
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
