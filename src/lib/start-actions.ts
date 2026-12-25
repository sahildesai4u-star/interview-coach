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
  /** Title and description for search results. */
  meta: { title: string; description: string };
  /** Direct answers to what people ask before they start. Shown on the page and in its structured data. */
  faq: [question: string, answer: string][];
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
      meta: { title: "AI mock interview online, free score · Proveo", description: "Take a mock interview with an AI interviewer that reads your CV and asks about your target job. Chat, voice or video. Your overall score is always free." },
      faq: [
        ["What is an AI mock interview?", "It is a practice interview run by software instead of a person. On Proveo, the interviewer reads your CV and the job you want, asks six questions, follows up when an answer is vague, and scores what you said."],
        ["Is it really free?", `The chat interview is free, with full feedback. Voice and video interviews show your overall score free. The full report is ₹${prices.audio} for voice or ₹${prices.video} for video, and your first paid report is ₹${FIRST_REPORT_PRICE}.`],
        ["Which jobs can I practise for?", "Any job you can describe. The questions come from your CV and the role you type in, so it works for support, sales, back office, banking, software and fresher roles alike."],
        ["How long does an interview take?", "About 10 to 15 minutes for six questions."],
        ["Is my video recorded?", "No. Your camera picture is analysed on your own device and is never uploaded. We keep the words of your answers and your scores."],
      ],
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
      meta: { title: "Spoken English test online, first one free · Proveo", description: "Check your spoken English in 8 minutes: read aloud, listen and repeat, and answer two questions. Get a score out of 100, a band and what to work on." },
      faq: [
        ["What does the spoken English test check?", "Three things: how clearly you read aloud, how accurately you repeat what you hear, and how well you answer in your own words. Your answers are also checked for grammar, vocabulary and fluency."],
        ["What do the bands mean?", "Your score out of 100 falls in one of five bands: Basic (below 35), Developing (35 to 54), Good (55 to 74), Strong (75 to 89) and Excellent (90 and above)."],
        ["Is this the Versant test?", "No. Versant is Pearson's own test, and Proveo is not connected with it. Ours is a separate practice test. It has reading, repeating and speaking tasks, so it is useful practice before any spoken English round."],
        ["What do I need to take it?", "A quiet room, a microphone and a browser. It works on a phone or a computer."],
        ["How much does it cost?", `Your first test is free. A retest is ₹${prices.english}. Any test an employer sends you is always free.`],
      ],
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
      meta: { title: "Free typing test online: WPM and accuracy · Proveo", description: "Type a real office passage for 1, 3 or 5 minutes and see your words per minute and accuracy, the two numbers data entry and back office jobs ask for." },
      faq: [
        ["How is words per minute worked out?", "Five characters count as one word, which is the usual standard. Your net speed counts only the words you typed correctly, divided by the minutes you took. Accuracy is the share of your words that were correct."],
        ["How does Proveo rate my speed?", "60 words per minute or more is Excellent, 40 to 59 is Good, and 25 to 39 is Average. These are Proveo's own bands. Each employer sets its own requirement, so check the job post."],
        ["Is the typing test free?", "Yes. You can take up to 10 typing tests a day at no cost."],
        ["Can I take it on a phone?", "Use a laptop or desktop keyboard. That is what an employer's typing test expects, and your phone speed would not tell you much."],
        ["Which length should I pick?", "Start with 1 minute to warm up, then use 5 minutes. A longer test shows whether you can hold your speed and accuracy."],
      ],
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
      meta: { title: "ATS CV checker: free resume score online · Proveo", description: "Upload your CV and see an ATS score out of 100, with what is hurting it: format, keywords and missing sections. Get a rewrite in Word and PDF if you want it." },
      faq: [
        ["What is an ATS?", "An applicant tracking system is the software many companies use to store, search and sort CVs. If it cannot read your CV or find the right words in it, a recruiter may never open it."],
        ["What does the ATS score tell me?", "How easily software can read your CV and how well it matches the job. It is Proveo's own score out of 100. No single score is used by every company, so treat it as a list of things to fix."],
        ["Is the check free?", `You get ${ATS_FREE_PER_MONTH} free check every month. Extra checks are ₹${prices.ats}.`],
        ["Which files can I upload?", "PDF or Word, up to 4 MB."],
        ["Will a better score get me the interview?", "Not by itself. It helps your CV get read. The experience on it still has to fit the job."],
      ],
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
      meta: { title: "AI interviews and CV screening for hiring · Proveo", description: "Rank CVs against your job description, send aptitude, English and typing tests by email, and run the same AI interview for everyone. 14-day free trial." },
      faq: [
        ["What does Proveo do for a hiring team?", "It handles the first round. It ranks CVs against your job description, sends aptitude, spoken English and typing tests by email, runs a structured AI interview, and puts the results side by side."],
        ["What is in the free trial?", `${t.period} with ${t.screens} CV screens, ${t.interviews} AI interviews and ${t.tests} tests. No card is needed.`],
        ["Does the AI reject anyone?", "No. It ranks and scores with reasons. Your recruiters see every candidate and make every decision."],
        ["Do candidates pay or need an account?", "Candidates never pay for anything you send them. Tests open from a personal link with no account. For interviews they sign in with the same email."],
        ["How long do you keep candidates' CVs?", "Only while the job posting is open, for 45 days at most. When it closes, the CVs are deleted automatically."],
      ],
    },
  ];
}
