/** Tells the team about an interview problem only the browser can see. Best effort: never blocks or throws. */
export function reportProblem(interviewId: string, kind: "camera_blocked" | "camera_missing" | "camera_analysis" | "speech" | "no_response") {
  fetch(`/api/interview/${interviewId}/problem`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind }),
    keepalive: true,
  }).catch(() => {});
}
