import { ATS_FREE_PER_MONTH, FIRST_REPORT_PRICE, MODES, ORG_PLANS, WEEK_PASS } from "@/lib/config";

// "How it works" pages shown to signed-out visitors before they sign up for a specific action.
export type StartAction = {
  slug: string;
  audience: "candidate" | "employer";
  eyebrow: string;
  title: string;
  intro: string;
  /** Where a signed-in person (or someone who has just signed up) goes. */
  next: string;
  steps: { title: string; body: string }[];
  free: string[];
  paid: string[];
  youGet: string[];
  cta: string;
};

export function startActions(prices: { audio: number; video: number; english: number; cv: number; ats: number }): StartAction[] {
  const t = ORG_PLANS.trial;
  return [
    {
      slug: "practice",
      audience: "candidate",
      eyebrow: "AI mock interview",
      title: "Practise a real interview for your role",
      intro: "An AI interviewer reads your CV, asks the questions a hiring manager for your role would ask, follows up when an answer is vague, and scores you.",
      next: "/dashboard#practice",
      steps: [
        { title: "Create your free account", body: "Just your email and a password. Takes under a minute." },
        { title: "Add your CV and target role", body: "Upload your CV (PDF or Word) and the job you're aiming for, so the questions are about you." },
        { title: "Choose chat, audio or video", body: "Type your answers, speak them like a phone round, or do a full video interview. About 10–15 minutes." },
        { title: "See your score straight away", body: "Your overall score and verdict are always free. Unlock the full report for answer-by-answer feedback and a 7-day plan." },
      ],
      free: ["Chat interview with full feedback", "Overall score for every audio and video interview"],
      paid: [`Audio report ₹${prices.audio}, video report ₹${prices.video}`, `Your first paid report is just ₹${FIRST_REPORT_PRICE}`, `Interview Week Pass ₹${WEEK_PASS.priceInr}: ${WEEK_PASS.reports} reports in ${WEEK_PASS.days} days`],
      youGet: ["Scores on structure, role knowledge and clarity", "Feedback and a stronger answer for every question", ...(MODES.video ? ["On audio and video: pace, pauses, filler words; on video, eye contact and posture"] : [])],
      cta: "Create free account",
    },
    {
      slug: "english-test",
      audience: "candidate",
      eyebrow: "Spoken English test",
      title: "Find out how good your spoken English is",
      intro: "A short test you take on your phone or computer: read aloud, listen and repeat, and answer two short questions. You get a score out of 100, a band and what to work on.",
      next: "/tests",
      steps: [
        { title: "Create your free account", body: "Just your email and a password. Takes under a minute." },
        { title: "Allow your microphone", body: "Use a quiet place. Your voice is turned into text by your browser; we don't store recordings." },
        { title: "Take the test (about 8 minutes)", body: "3 sentences to read, 3 to repeat, and 2 questions to answer in your own words." },
        { title: "Get your band", body: "Score out of 100, your band (Basic to Excellent) and specific things to improve." },
      ],
      free: ["Your first test", "Any test an employer sends you"],
      paid: [`Retests ₹${prices.english}`, "Proveo Verified certificate to share your band: optional"],
      youGet: ["Reading, repeating and speaking scores", "Grammar, vocabulary and fluency feedback", "A shareable score card"],
      cta: "Create free account",
    },
    {
      slug: "typing-test",
      audience: "candidate",
      eyebrow: "Typing test",
      title: "Check your typing speed and accuracy",
      intro: "A free keyboard test with a real workplace passage. You get words per minute and accuracy, the two numbers data entry, back-office and BPO roles ask for.",
      next: "/tests#typing",
      steps: [
        { title: "Create your free account", body: "Just your email and a password. Takes under a minute." },
        { title: "Pick 1, 3 or 5 minutes", body: "Use a laptop or desktop keyboard. Copy and paste is switched off, as in a real hiring test." },
        { title: "Type the passage", body: "Type the text shown, exactly as written. The timer runs on its own and the test submits itself at the end." },
        { title: "See your result", body: "Words per minute (correct words only), accuracy, and how you compare with what employers usually ask for." },
      ],
      free: ["Typing tests, up to 10 a day", "Any typing test an employer sends you"],
      paid: ["Nothing to pay for this test", "For BPO and support roles, pair it with the spoken English test"],
      youGet: ["Net words per minute and accuracy", "Your best score kept on your Tests page", "Practice for employer typing tests"],
      cta: "Create free account",
    },
    {
      slug: "cv-studio",
      audience: "candidate",
      eyebrow: "CV Studio",
      title: "Check if your CV gets past the filters",
      intro: "Most companies use software (an ATS) to filter CVs before a person reads them. CV Studio checks yours the same way and can rewrite it to pass.",
      next: "/cv",
      steps: [
        { title: "Create your free account", body: "Just your email and a password. Takes under a minute." },
        { title: "Upload your CV", body: "PDF or Word. Add the job description if you have one for a sharper check." },
        { title: "See your ATS score", body: "A score out of 100 with exactly what's hurting it: format, keywords, missing sections." },
        { title: "Get a stronger CV (optional)", body: "An ATS-friendly rewrite you can download as Word or PDF. See the new score before you pay." },
      ],
      free: [`${ATS_FREE_PER_MONTH} ATS check every month`],
      paid: [`Extra ATS checks ₹${prices.ats}`, `ATS-friendly rewrite ₹${prices.cv}`],
      youGet: ["ATS score and fixes", "A rewritten CV in Word and PDF", "Keywords matched to your target role"],
      cta: "Create free account",
    },
    {
      slug: "hiring",
      audience: "employer",
      eyebrow: "For employers",
      title: "Screen, test and interview candidates in one place",
      intro: "Create a job opening, upload CVs, and Proveo ranks them against your job description. Send aptitude or spoken English tests to anyone by email, and run consistent AI interviews.",
      next: "/employers/start",
      steps: [
        { title: "Create your account", body: "Use your work email. No card needed." },
        { title: "Start your free trial", body: `Enter your company name and your workspace is live straight away: ${t.period}, ${t.screens} CV screens, ${t.interviews} AI interviews and ${t.tests} tests.` },
        { title: "Add a job opening", body: "Paste the job description. We draft an interview question bank for you to review and lock." },
        { title: "Screen, test, interview", body: "Upload CVs to rank them, send tests or interview invites by email, and compare candidates on one board." },
      ],
      free: [`${t.period} trial: ${t.screens} CV screens, ${t.interviews} interviews, ${t.tests} tests`, "Candidates never pay for anything you send them"],
      paid: [`Tests only from ₹${ORG_PLANS.tests.priceInr.toLocaleString("en-IN")}/month`, `Starter ₹${ORG_PLANS.starter.priceInr.toLocaleString("en-IN")}/month (about ₹${Math.round(ORG_PLANS.starter.priceInr / ORG_PLANS.starter.interviews)} per interview)`, "Nothing renews without you choosing a plan"],
      youGet: ["Ranked CVs with reasons and missing must-haves", "Test and interview scores by skill", "Shareable reports for hiring managers"],
      cta: "Create account and start trial",
    },
  ];
}
