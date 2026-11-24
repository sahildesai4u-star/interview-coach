import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import type { Question } from "@/lib/claude";
import TextInterview from "./text-interview";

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

  return (
    <TextInterview
      interviewId={id}
      role={interview.target_role}
      questions={questions}
      initialAnswers={Object.fromEntries(Object.entries(answers).map(([k, v]) => [k, v.text]))}
    />
  );
}
