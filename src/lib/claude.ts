import "server-only";

const MODEL = process.env.CLAUDE_MODEL || "claude-sonnet-5-5";
const FAST_MODEL = process.env.CLAUDE_FAST_MODEL || "claude-haiku-5-5";

/** Calls Claude and forces a structured JSON answer through a single tool. */
async function structured<T>(opts: {
  model?: string;
  system: string;
  prompt: string;
  toolName: string;
  schema: Record<string, unknown>;
  maxTokens?: number;
}): Promise<T> {
  const key = (process.env.ANTHROPIC_API_KEY || "").trim();
  if (!key) throw new Error("ANTHROPIC_API_KEY is not set");

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: opts.model || MODEL,
      max_tokens: opts.maxTokens || 2000,
      system: `${opts.system}\n\nAlways answer by calling the ${opts.toolName} tool exactly once with the complete result. Do not reply with plain text.`,
      tools: [
        {
          name: opts.toolName,
          description: "Return the complete result in this exact structure.",
          input_schema: { type: "object", ...opts.schema },
        },
      ],
      tool_choice: { type: "auto" },
      messages: [{ role: "user", content: opts.prompt }],
    }),
  });
  if (!res.ok) {
    // Log status and error type only — never the key.
    throw new Error(`Claude API ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  const data = (await res.json()) as { content: { type: string; input?: unknown; text?: string }[] };
  const block = data.content.find((b) => b.type === "tool_use");
  if (block?.input) return block.input as T;

  // Fallback: the model answered in text — pull out the JSON object.
  const text = data.content.filter((b) => b.type === "text").map((b) => b.text).join("\n");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(text.slice(start, end + 1)) as T;
    } catch {
      /* fall through */
    }
  }
  throw new Error("Claude returned no structured result");
}

// ---------- CV reading ----------

export type CvSummary = {
  name: string | null;
  headline: string;
  total_experience_years: number | null;
  current_or_last_role: string | null;
  skills: string[];
  highlights: string[];
  gaps_or_risks: string[];
  suggested_roles: string[];
};

export function summarizeCv(cvText: string) {
  return structured<CvSummary>({
    model: FAST_MODEL,
    system:
      "You read CVs for an interview-practice app. Be factual: only use what the CV says. Write in plain English.",
    prompt: `Read this CV and summarise it.\n\n<cv>\n${cvText.slice(0, 20000)}\n</cv>`,
    toolName: "cv_summary",
    schema: {
      properties: {
        name: { type: ["string", "null"] },
        headline: { type: "string", description: "One line, e.g. 'Team Leader, banking operations, 7 yrs'" },
        total_experience_years: { type: ["number", "null"] },
        current_or_last_role: { type: ["string", "null"] },
        skills: { type: "array", items: { type: "string" }, maxItems: 15 },
        highlights: { type: "array", items: { type: "string" }, maxItems: 6, description: "Achievements worth probing in an interview" },
        gaps_or_risks: { type: "array", items: { type: "string" }, maxItems: 5, description: "Things an interviewer may question, e.g. job gaps, short stints" },
        suggested_roles: { type: "array", items: { type: "string" }, maxItems: 5 },
      },
      required: ["headline", "skills", "highlights", "gaps_or_risks", "suggested_roles"],
    },
  });
}

// ---------- Question generation ----------

export type Question = {
  id: string;
  type: "intro" | "experience" | "role_specific" | "situational" | "behavioural" | "closing";
  question: string;
  what_good_looks_like: string;
};

export async function generateQuestions(input: {
  targetRole: string;
  experienceLevel: string;
  industry: string | null;
  language: string;
  cvText: string;
  count: number;
  spoken?: boolean;
}) {
  const out = await structured<{ questions: Omit<Question, "id">[] }>({
    system:
      "You are an experienced Indian corporate interviewer. You write realistic interview questions that a real hiring manager would ask for the given role and level. Questions must be specific to the candidate's CV and target role, never generic filler.",
    prompt: `Create ${input.count} interview questions in ${input.language}.

Target role: ${input.targetRole}
Experience level: ${input.experienceLevel}
Industry: ${input.industry || "not specified"}

Order: 1 intro ("tell me about yourself" style, personalised), then a mix of experience (probe real items from the CV), role-specific/technical, situational and behavioural (STAR), and finish with 1 closing question. If the CV shows gaps or risks, include one question that probes them politely.${input.spoken ? " The questions will be read aloud by a voice interviewer, so keep each one to 1-2 short spoken sentences with no lists or brackets." : ""}

<cv>
${input.cvText.slice(0, 15000)}
</cv>`,
    toolName: "interview_questions",
    schema: {
      properties: {
        questions: {
          type: "array",
          minItems: input.count,
          maxItems: input.count,
          items: {
            type: "object",
            properties: {
              type: { type: "string", enum: ["intro", "experience", "role_specific", "situational", "behavioural", "closing"] },
              question: { type: "string" },
              what_good_looks_like: { type: "string", description: "Private note: what a strong answer covers" },
            },
            required: ["type", "question", "what_good_looks_like"],
          },
        },
      },
      required: ["questions"],
    },
  });
  return out.questions.map((q, i) => ({ ...q, id: `q${i + 1}` })) as Question[];
}

// ---------- Evaluation ----------

export type AnswerRecord = {
  text: string;
  seconds?: number;
  metrics?: Record<string, number | string>;
};

export type FeedbackReport = {
  overall_score: number;
  verdict: string;
  strengths: string[];
  improvements: string[];
  dimensions: { name: string; score: number; comment: string }[];
  per_question: {
    id: string;
    score: number;
    feedback: string;
    better_answer: string;
  }[];
  next_steps: string[];
  delivery_notes?: { area: string; observation: string; tip: string }[];
  prep_plan?: { day: number; focus: string; task: string }[];
};

const METRIC_GUIDE = `How to read delivery metrics (measured automatically on the candidate's device; treat as approximate):
- wpm: speaking pace. 120-160 is ideal for interviews; below 100 sounds hesitant; above 180 sounds rushed.
- filler_count / fillers_per_min: um, uh, like, basically, actually, you know, matlab, etc. Under 3 per minute is good; over 6 is distracting.
- long_pauses: silences over 2.5s while answering; longest_pause_s. A few short thinking pauses are fine; many long ones show hesitation.
- start_delay_s: time before they started speaking. Under 4s is good.
- volume_variation: 0-1, how much loudness varies. Under 0.25 sounds flat/monotone; 0.35-0.7 sounds engaged.
- pitch_variation_st: pitch movement in semitones. Under 1.5 is monotone; 2-5 is expressive.
- speech_ratio: share of the answer time spent speaking.
- eye_contact_pct: share of time looking at the camera. Over 60% is good; under 40% reads as evasive or reading notes.
- face_visible_pct: share of time the face was in frame.
- upright_pct: share of time sitting upright. Over 70% is good.
- shoulder_tilt_deg: average tilt; over 8 degrees looks slouched/leaning.
- head_movement: 0-1 restlessness of the head; over 0.5 looks fidgety.
- hand_visible_pct and gesture_activity: natural hand gestures (some visible, moderate activity 0.2-0.6) help; none can look stiff; very high looks restless.
- smile_pct: share of time with a light smile. 10-40% reads as warm and composed.
- blink_rate_per_min: over 40 can signal nervousness.
Never invent a metric that is not given. If a metric is missing, say nothing about it.`;

export function evaluateInterview(input: {
  mode: string;
  targetRole: string;
  experienceLevel: string;
  questions: Question[];
  answers: Record<string, AnswerRecord>;
  deliveryMetrics?: Record<string, unknown>;
}) {
  const qa = input.questions
    .map((q) => {
      const a = input.answers[q.id];
      return `### ${q.id} (${q.type})
Question: ${q.question}
What good looks like: ${q.what_good_looks_like}
Answer: ${a?.text?.trim() || "(no answer)"}${a?.seconds ? `\nTime taken: ${a.seconds}s` : ""}${
        a?.metrics ? `\nDelivery metrics: ${JSON.stringify(a.metrics)}` : ""
      }`;
    })
    .join("\n\n");

  const dimensionHint =
    input.mode === "text"
      ? "Content relevance, Structure (STAR), Clarity & language, Role knowledge, Confidence of tone"
      : input.mode === "audio"
        ? "Content relevance, Structure (STAR), Role knowledge, Pace & pauses, Filler words, Tone & confidence"
        : "Content relevance, Structure (STAR), Role knowledge, Pace & pauses, Filler words, Eye contact, Posture & gestures, Composure";
  const spoken = input.mode !== "text";

  return structured<FeedbackReport>({
    maxTokens: 8000,
    system:
      "You are a supportive but honest interview coach in India. Score fairly against what a real hiring manager expects for this role and level. Feedback must be specific, quote the candidate's own words where useful, and always explain how to improve. Never invent things the candidate did not say.",
    prompt: `Evaluate this ${input.mode} mock interview.

Target role: ${input.targetRole}
Experience level: ${input.experienceLevel}
${input.deliveryMetrics ? `Overall delivery metrics: ${JSON.stringify(input.deliveryMetrics)}\n` : ""}
Score each dimension 0-100: ${dimensionHint}.
For each question give a score, feedback, and a short model answer the candidate could adapt (based on their CV facts where possible).
${spoken ? `The answers were spoken and transcribed automatically, so ignore small transcription errors and missing punctuation. In each question's feedback, mention delivery (pace, pauses, fillers${input.mode === "video" ? ", eye contact, posture" : ""}) where the metrics show something notable.
Fill delivery_notes with 3-6 concrete observations about how they came across, each with a practical tip.
Fill prep_plan with a 7-day plan (one short task per day) targeting their weakest areas for this role.

${METRIC_GUIDE}
` : ""}
${qa}`,
    toolName: "interview_feedback",
    schema: {
      properties: {
        overall_score: { type: "integer", minimum: 0, maximum: 100 },
        verdict: { type: "string", description: "Two sentences: how a hiring manager would see this interview" },
        strengths: { type: "array", items: { type: "string" }, maxItems: 5 },
        improvements: { type: "array", items: { type: "string" }, maxItems: 5 },
        dimensions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              score: { type: "integer", minimum: 0, maximum: 100 },
              comment: { type: "string" },
            },
            required: ["name", "score", "comment"],
          },
        },
        per_question: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              score: { type: "integer", minimum: 0, maximum: 100 },
              feedback: { type: "string" },
              better_answer: { type: "string" },
            },
            required: ["id", "score", "feedback", "better_answer"],
          },
        },
        next_steps: { type: "array", items: { type: "string" }, maxItems: 4 },
        ...(spoken
          ? {
              delivery_notes: {
                type: "array",
                maxItems: 6,
                items: {
                  type: "object",
                  properties: { area: { type: "string" }, observation: { type: "string" }, tip: { type: "string" } },
                  required: ["area", "observation", "tip"],
                },
              },
              prep_plan: {
                type: "array",
                maxItems: 7,
                items: {
                  type: "object",
                  properties: { day: { type: "integer" }, focus: { type: "string" }, task: { type: "string" } },
                  required: ["day", "focus", "task"],
                },
              },
            }
          : {}),
      },
      required: [
        "overall_score", "verdict", "strengths", "improvements", "dimensions", "per_question", "next_steps",
        ...(spoken ? ["delivery_notes", "prep_plan"] : []),
      ],
    },
  });
}
