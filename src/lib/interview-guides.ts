// Interview question guides by role: public, indexable pages that bring in people searching for
// "<role> interview questions" and invite them to practise the same questions with the AI interviewer.

export type GuideQuestion = { q: string; tip: string };
export type GuideSection = { title: string; questions: GuideQuestion[] };
export type Guide = {
  slug: string;
  role: string;
  /** Short name used in buttons and lists. */
  short: string;
  intro: string;
  lookingFor: string[];
  sections: GuideSection[];
  sample: { q: string; answer: string };
  mistakes: string[];
};

export const GUIDES: Guide[] = [
  {
    slug: "customer-support-executive",
    role: "Customer Support Executive",
    short: "Customer support",
    intro:
      "Customer support interviews test three things: how you speak, how you stay calm with an upset customer, and whether you follow a process while still sounding human. Expect a mix of personal, situation and process questions, often with a short role-play.",
    lookingFor: ["Clear, polite spoken English or the language of the process", "Patience and empathy under pressure", "Following process and policy without sounding robotic", "Comfort with targets such as AHT, CSAT and FCR", "Reliability with shifts and attendance"],
    sections: [
      {
        title: "About you",
        questions: [
          { q: "Tell me about yourself.", tip: "Keep it to 60–90 seconds: education, any customer-facing experience, and why support suits you. End with why this company." },
          { q: "Why do you want to work in customer support?", tip: "Talk about solving problems for people and liking conversation. Avoid saying it is only a stepping stone." },
          { q: "Are you comfortable with rotational shifts and night shifts?", tip: "Answer honestly. If yes, show you have thought about commute and routine." },
          { q: "What do you know about our company and this process?", tip: "Mention the product or client, the customers you would be helping, and one thing you looked up." },
        ],
      },
      {
        title: "Handling customers",
        questions: [
          { q: "How would you handle an angry customer?", tip: "Listen without interrupting, acknowledge the feeling, apologise for the experience, own the next step and give a time frame." },
          { q: "A customer asks for something against policy. What do you do?", tip: "Explain the policy politely, offer what you can do instead, and escalate if the case truly needs it." },
          { q: "What would you do if you didn't know the answer to a customer's question?", tip: "Never guess. Place them on hold with permission, check the knowledge base or a senior, and come back with the right answer." },
          { q: "Tell me about a time you made a customer happy.", tip: "Use a short story with a clear problem, what you did, and the result. Any customer-facing job or college role counts." },
        ],
      },
      {
        title: "Process and targets",
        questions: [
          { q: "What do AHT, CSAT and FCR mean?", tip: "Average handle time, customer satisfaction score and first contact resolution. Say how you would balance speed with solving the issue." },
          { q: "How would you handle a long queue of calls or chats?", tip: "Stay focused on one customer at a time, use templates or shortcuts, and keep quality high instead of rushing." },
          { q: "What would you do if a customer was abusive?", tip: "Stay calm, give a polite warning as per policy, and follow the process for ending or escalating the contact." },
          { q: "How do you deal with repetitive work?", tip: "Show you find meaning in helping each person and look for small ways to improve." },
        ],
      },
    ],
    sample: {
      q: "How would you handle an angry customer?",
      answer:
        "First I would let the customer finish without interrupting, because they need to feel heard. Then I would acknowledge it: 'I understand how frustrating this must be, and I'm sorry you've had to deal with it.' I'd confirm the details so I fix the right problem, tell them exactly what I'm going to do and by when, and stay with the issue until it's resolved or properly escalated. If it needed a follow-up, I'd make sure it happened.",
    },
    mistakes: ["Speaking too fast because of nerves", "Blaming the company or a colleague in role-plays", "Promising things you can't deliver", "Not asking a single question at the end"],
  },
  {
    slug: "bpo-voice-process",
    role: "BPO Voice Process",
    short: "BPO voice process",
    intro:
      "Voice process rounds usually start with an HR screening call, then a versant-style spoken English test, then an operations round. They care most about your speaking clarity, listening and how you sound on the phone.",
    lookingFor: ["Clear pronunciation and a neutral, steady pace", "Active listening and confirming details", "Grammar that doesn't confuse the customer", "Energy and a friendly tone that comes through on the phone", "Readiness for shifts and targets"],
    sections: [
      {
        title: "HR screening",
        questions: [
          { q: "Tell me about yourself.", tip: "Speak slowly and clearly. This answer is often how they judge your English, so practise it out loud." },
          { q: "Why do you want to join a voice process?", tip: "Say you enjoy talking to people and want to build communication skills on the job." },
          { q: "Why should we hire you?", tip: "Pick two strengths that matter on calls, for example patience and clear speaking, and back each with an example." },
          { q: "Where do you see yourself in two years?", tip: "Growing within support, for example towards quality, training or team lead roles." },
        ],
      },
      {
        title: "Communication",
        questions: [
          { q: "Read this paragraph aloud.", tip: "Read at a calm pace, pause at full stops, and don't rush difficult words." },
          { q: "Describe your favourite place in your city.", tip: "These free-speech questions check fluency. Speak for a full minute with a clear start, middle and end." },
          { q: "Sell me this pen.", tip: "Ask what the buyer needs first, then link the pen's features to that need, and close politely." },
          { q: "How would you explain a bill or charge to a confused customer?", tip: "Use simple words, go line by line, and check they have understood before moving on." },
        ],
      },
      {
        title: "Operations round",
        questions: [
          { q: "What would you do if the call drops mid-conversation?", tip: "Follow the callback process, note the details, and call back quickly if policy allows." },
          { q: "How would you handle a customer who speaks very fast or with a strong accent?", tip: "Politely ask them to repeat, paraphrase to confirm, and never sound impatient." },
          { q: "How do you stay positive on your 80th call of the day?", tip: "Short breaks as allowed, treating each caller fresh, and focusing on the next small win." },
        ],
      },
    ],
    sample: {
      q: "Why should we hire you for this voice process?",
      answer:
        "Two reasons. First, I'm a patient listener. In my college placement-cell work I handled calls from students who were often stressed, and I learned to let them finish and repeat back what they needed. Second, I speak clearly and I've been practising to keep a steady pace on the phone. I'm also comfortable with rotational shifts, so I can be relied on from day one.",
    },
    mistakes: ["Memorised answers that sound robotic", "Mumbling or speaking too softly", "Long pauses with 'umm' fillers", "Saying you're only here for a short time"],
  },
  {
    slug: "team-leader",
    role: "Team Leader (Operations)",
    short: "Team leader",
    intro:
      "Team leader interviews are about people and numbers together. Expect questions on running a team to targets, coaching low performers, handling attrition and escalations, and how you report up to managers.",
    lookingFor: ["Experience leading or mentoring people", "Comfort with metrics: AHT, CSAT, quality, attendance, shrinkage", "Coaching and feedback skills", "Calm escalation handling", "Fairness and ownership"],
    sections: [
      {
        title: "Leadership",
        questions: [
          { q: "Tell me about your experience leading a team.", tip: "Give team size, process, the targets you owned, and one result you are proud of with numbers." },
          { q: "How do you motivate a team that is missing its targets?", tip: "Find the real cause from data, fix the biggest blocker first, recognise small wins, and coach individuals." },
          { q: "How do you handle a team member who is consistently underperforming?", tip: "Data first, then a private conversation, an agreed plan with dates, regular check-ins, and documented next steps." },
          { q: "How do you give difficult feedback?", tip: "Be specific and private, focus on behaviour not the person, and agree on what good looks like." },
        ],
      },
      {
        title: "Metrics and operations",
        questions: [
          { q: "Your team's AHT has gone up 20% this month. What do you do?", tip: "Break it down by agent, call type and time of day, listen to calls, then fix knowledge gaps, process issues or tools." },
          { q: "How do you manage attrition in your team?", tip: "Regular one-to-ones, early warning signs, fair schedules, recognition and a clear growth path." },
          { q: "How do you plan for absenteeism and shrinkage?", tip: "Track patterns, plan leave in advance, cross-train, and work with workforce management." },
          { q: "What reports do you share with your manager?", tip: "Daily and weekly dashboards, the story behind the numbers, risks and your action plan." },
        ],
      },
      {
        title: "Situations",
        questions: [
          { q: "Two of your best agents are in conflict. What do you do?", tip: "Talk to each separately, then together, focus on the work, and agree on ground rules." },
          { q: "A client escalates a serious complaint about your team. Walk me through it.", tip: "Acknowledge fast, investigate with evidence, fix the root cause, and close the loop with the client." },
          { q: "Tell me about a process you improved.", tip: "Use STAR: situation, what you changed, how you measured it, and the result in numbers." },
        ],
      },
    ],
    sample: {
      q: "Tell me about a time your team missed its target. What did you change?",
      answer:
        "In one quarter our AHT rose from about 6 to over 7 minutes and we missed target two weeks in a row. I broke the data down and found most of the increase came from new joiners on billing calls. I paired each of them with a strong agent for a week, built a one-page billing guide, and listened to two calls a day with each new joiner. Within four weeks AHT was back under target and quality scores held steady.",
    },
    mistakes: ["Talking only about 'we' with no clear personal role", "No numbers in examples", "Blaming the team for misses", "Avoiding questions about difficult conversations"],
  },
  {
    slug: "operations-manager",
    role: "Operations Manager",
    short: "Operations manager",
    intro:
      "Operations manager interviews focus on running a large operation profitably: managing team leaders, client relationships, capacity planning, cost and quality. Expect deep follow-ups on numbers you mention.",
    lookingFor: ["Managing managers and building leaders", "Client management and governance", "Capacity, cost and margin awareness", "Process improvement (Six Sigma, Lean or similar)", "Strong reporting and decision making"],
    sections: [
      {
        title: "Experience and leadership",
        questions: [
          { q: "Walk me through the largest operation you have managed.", tip: "Give headcount, sites, processes, clients, the key metrics and your direct reports." },
          { q: "How do you develop your team leaders?", tip: "Describe a coaching rhythm, how you measure leaders, and someone you grew into a bigger role." },
          { q: "How do you hold leaders accountable without micromanaging?", tip: "Clear goals, agreed dashboards, regular reviews, and stepping in only when trends slip." },
        ],
      },
      {
        title: "Business and clients",
        questions: [
          { q: "How do you manage a difficult client relationship?", tip: "Regular governance, transparent data, owning misses early, and bringing ideas, not just reports." },
          { q: "How do you plan capacity for a new process or a volume spike?", tip: "Forecast volume, convert to staffing using handle time and shrinkage, plan hiring and training lead time, and keep a buffer." },
          { q: "How have you reduced cost without hurting quality?", tip: "Give a real example: automation, better scheduling, reducing repeat contacts or rework, with the saving in numbers." },
          { q: "What would you do in your first 90 days here?", tip: "Listen and learn first, find quick wins, then set a plan with the team and stakeholders." },
        ],
      },
      {
        title: "Problem solving",
        questions: [
          { q: "Your SLA dropped below contract for two weeks. What do you do?", tip: "Root cause by interval and queue, short-term recovery plan, client communication, and a long-term fix." },
          { q: "Tell me about a process improvement project you led.", tip: "Use a structured method such as DMAIC, and finish with measured results." },
          { q: "How do you decide what to automate?", tip: "High volume, rule-based, error-prone work first, with a clear business case." },
        ],
      },
    ],
    sample: {
      q: "How have you reduced cost without hurting quality?",
      answer:
        "Repeat contacts were about a fifth of our volume. We tagged every repeat for a month and found three causes: unclear refund messages, a broken status page and missed callbacks. We rewrote the refund templates with the client, fixed the status page, and added a callback queue with tracking. Repeats fell by roughly a third over two months, which let us absorb growth without hiring and kept CSAT stable.",
    },
    mistakes: ["Numbers you can't explain when probed", "Only talking about firefighting, not systems", "Ignoring the client side of the business", "No examples of developing leaders"],
  },
  {
    slug: "sales-executive",
    role: "Sales Executive",
    short: "Sales executive",
    intro:
      "Sales interviews check whether you can open a conversation, understand a need, handle objections and close, all while staying honest. Expect role-plays and questions about targets.",
    lookingFor: ["Confidence and energy", "Listening before pitching", "Handling objections and rejection", "Target orientation", "Honesty with customers"],
    sections: [
      {
        title: "About you",
        questions: [
          { q: "Why sales?", tip: "Talk about enjoying people, persuasion and being rewarded for results." },
          { q: "Tell me about a target you achieved.", tip: "Give the target, what you did differently, and the result. Any competition or college event counts if you're a fresher." },
          { q: "How do you handle rejection?", tip: "Show resilience: learn from it, move to the next prospect, keep your energy." },
        ],
      },
      {
        title: "Selling",
        questions: [
          { q: "Sell me this product.", tip: "Ask two or three questions about the buyer's needs first, then match features to those needs and ask for the close." },
          { q: "The customer says it's too expensive. What do you say?", tip: "Acknowledge, explore what they are comparing it to, reframe around value, and offer options if allowed." },
          { q: "How do you find new customers?", tip: "Mention referrals, existing networks, follow-ups, and tracking every lead." },
          { q: "How do you follow up without being pushy?", tip: "Agree the next step during the call, follow up with something useful, and respect their timeline." },
        ],
      },
      {
        title: "Situations",
        questions: [
          { q: "You are behind target with a week left. What do you do?", tip: "Prioritise the warmest leads, ask for referrals, and work longer focused hours, without discounting blindly." },
          { q: "A customer asks for a promise you can't keep. What do you do?", tip: "Be honest about what you can do. Losing one sale is better than losing trust." },
        ],
      },
    ],
    sample: {
      q: "The customer says it's too expensive. What do you say?",
      answer:
        "I'd first agree that price matters and ask what they're comparing it with, because 'expensive' usually means 'not worth it yet'. Then I'd connect the product to the problem they told me about earlier, for example how much time or money it saves each month, so they can see the return. If there's genuinely a budget issue, I'd look at a smaller plan rather than push them into something they'll regret.",
    },
    mistakes: ["Pitching before asking any questions", "Sounding scripted in the role-play", "Badmouthing competitors", "Not asking for the close"],
  },
  {
    slug: "hr-recruiter",
    role: "HR Executive / Recruiter",
    short: "HR & recruiter",
    intro:
      "Recruiter interviews test sourcing skills, how you screen candidates, how you work with hiring managers, and how you handle offers and drop-outs. Expect questions on job portals, Boolean search and hiring metrics.",
    lookingFor: ["Sourcing on portals, LinkedIn and referrals", "Screening and assessing candidates", "Stakeholder management with hiring managers", "Offer negotiation and joining follow-up", "Data: time to hire, offer-to-join ratio"],
    sections: [
      {
        title: "Recruiting",
        questions: [
          { q: "How do you source candidates for a hard-to-fill role?", tip: "Mention portals, LinkedIn search, referrals, communities, and re-engaging past candidates." },
          { q: "How do you screen a CV quickly?", tip: "Must-haves first, then relevant experience, gaps and stability, and notes for the call." },
          { q: "What is Boolean search? Give an example.", tip: "Explain AND, OR, NOT and quotes, with a simple string for a role you know." },
          { q: "How do you reduce offer drop-outs?", tip: "Stay in touch until joining, understand the candidate's motivations early, and flag risks to the manager." },
        ],
      },
      {
        title: "Stakeholders",
        questions: [
          { q: "A hiring manager keeps rejecting good candidates. What do you do?", tip: "Recalibrate the requirements with examples, agree must-haves versus nice-to-haves, and share market data." },
          { q: "How do you handle many open positions at once?", tip: "Prioritise by business impact and deadline, batch similar roles, and keep a tracker." },
        ],
      },
      {
        title: "HR basics",
        questions: [
          { q: "What metrics do you track as a recruiter?", tip: "Time to hire, time to fill, source of hire, offer-to-join ratio and quality of hire." },
          { q: "How would you make interviews fair for every candidate?", tip: "Structured questions, the same criteria for everyone, and notes for every decision." },
        ],
      },
    ],
    sample: {
      q: "How do you reduce offer drop-outs?",
      answer:
        "It starts before the offer. In the first call I ask why they're looking and what would make them stay where they are, so I know the risks early. After the offer I keep regular, light contact until joining: sharing onboarding details, introducing them to the manager, and checking in after their resignation. If someone goes quiet, I flag it to the hiring manager early and keep a backup candidate warm.",
    },
    mistakes: ["Only listing job portals, with no method", "No numbers about past hiring", "Taking the hiring manager's side every time", "Not knowing basic labour or HR terms"],
  },
  {
    slug: "fresher",
    role: "Freshers (any role)",
    short: "Freshers",
    intro:
      "Fresher interviews are mostly about attitude, communication and potential. You won't be judged on work experience, but on how clearly you talk about your studies, projects, internships and goals.",
    lookingFor: ["Clear communication", "Willingness to learn", "Basic knowledge of your subject", "Examples from college, projects or internships", "A sensible reason for wanting this job"],
    sections: [
      {
        title: "The classics",
        questions: [
          { q: "Tell me about yourself.", tip: "Education, one project or internship, one strength with an example, and why this role." },
          { q: "What are your strengths and weaknesses?", tip: "Pick a real weakness and show what you're doing to improve it." },
          { q: "Why should we hire you?", tip: "Link two of your strengths to what the job needs." },
          { q: "Where do you see yourself in five years?", tip: "Growing in skills and responsibility in this field, ideally with this company." },
        ],
      },
      {
        title: "College and projects",
        questions: [
          { q: "Tell me about your final-year project.", tip: "The problem, your role, what you built or found, and what you learned." },
          { q: "Tell me about a time you worked in a team.", tip: "Use a real college example and say what you personally did." },
          { q: "Tell me about a challenge you faced and how you solved it.", tip: "Short story, clear action, positive result." },
        ],
      },
      {
        title: "Attitude",
        questions: [
          { q: "Are you willing to relocate or work shifts?", tip: "Answer honestly. Show flexibility where you can." },
          { q: "Do you have any questions for us?", tip: "Always ask one: about training, the team, or what success looks like in the first 90 days." },
        ],
      },
    ],
    sample: {
      q: "Tell me about yourself.",
      answer:
        "I'm a commerce graduate from Pune. During college I organised our department's annual fest, where I handled sponsor calls and a team of eight volunteers, which is where I found I enjoy working with people and deadlines. I also did a two-month internship in a bank's customer desk. I'm applying for this role because it combines talking to customers with solving problems, and I'm keen to learn your processes quickly.",
    },
    mistakes: ["Reading your CV aloud", "Saying you have no weaknesses", "No questions at the end", "Negative comments about college or teachers"],
  },
  {
    slug: "data-entry-back-office",
    role: "Data Entry / Back Office Executive",
    short: "Back office",
    intro:
      "Back office interviews check accuracy, typing speed, comfort with Excel and attention to detail. You may get a typing test or a short Excel task.",
    lookingFor: ["Accuracy and attention to detail", "Typing speed", "Excel basics: formulas, sorting, filters, VLOOKUP or XLOOKUP", "Following instructions and SOPs", "Handling confidential data carefully"],
    sections: [
      {
        title: "Skills",
        questions: [
          { q: "What is your typing speed and accuracy?", tip: "Know your real numbers from an online test and say how you keep accuracy high." },
          { q: "Which Excel functions do you use?", tip: "SUM, IF, COUNTIF, VLOOKUP or XLOOKUP, sorting, filters and pivot tables if you know them." },
          { q: "How do you check your work for mistakes?", tip: "Spot checks, totals that should match, and a second look before submitting." },
        ],
      },
      {
        title: "Situations",
        questions: [
          { q: "You find an error in data that was already submitted. What do you do?", tip: "Report it immediately, correct it as per process, and find how to stop it happening again." },
          { q: "How do you stay focused on repetitive work?", tip: "Breaks as allowed, small targets, and pride in accuracy." },
          { q: "How do you handle confidential information?", tip: "Follow policy, never share or copy data, lock your screen, and report anything suspicious." },
        ],
      },
    ],
    sample: {
      q: "How do you check your work for mistakes?",
      answer:
        "I check as I go and again at the end. While entering, I compare a few records against the source every so often. At the end I use simple checks, like making sure row counts and totals match the source, and I filter for blanks or odd values. If something doesn't match, I find the cause before submitting instead of correcting it silently.",
    },
    mistakes: ["Overstating Excel skills you can't show in a test", "Not admitting mistakes", "Seeming bored by detail work"],
  },
  {
    slug: "software-developer-fresher",
    role: "Software Developer (Fresher)",
    short: "Software developer",
    intro:
      "Entry-level developer interviews mix coding problems with questions on your projects, core computer science concepts and how you think through a problem. Explaining your reasoning out loud matters as much as the final answer.",
    lookingFor: ["Problem solving and clear thinking", "Basics of one language well", "Data structures and algorithms fundamentals", "Understanding of your own projects", "Learning ability and teamwork"],
    sections: [
      {
        title: "Projects and basics",
        questions: [
          { q: "Walk me through a project you built.", tip: "The problem, the tech stack and why, your part, one hard bug you fixed, and what you'd do differently." },
          { q: "What is the difference between a process and a thread?", tip: "Processes have separate memory; threads share memory within a process and are lighter to create." },
          { q: "Explain object-oriented programming.", tip: "Encapsulation, inheritance, polymorphism and abstraction, each with a one-line example." },
          { q: "What happens when you type a URL into a browser?", tip: "DNS lookup, connection, HTTP request, server response, and the browser rendering the page." },
        ],
      },
      {
        title: "Problem solving",
        questions: [
          { q: "How would you reverse a string or a linked list?", tip: "Talk through the approach first, then code it, then check edge cases like empty input." },
          { q: "How would you find duplicates in an array?", tip: "Compare a nested loop with a hash set approach and mention time and space complexity." },
          { q: "What is time complexity, and why does it matter?", tip: "How running time grows with input size; give O(n) and O(n²) examples." },
        ],
      },
      {
        title: "Working style",
        questions: [
          { q: "How do you approach a bug you can't figure out?", tip: "Reproduce it, narrow it down, read the error, search, and ask for help after a fair attempt." },
          { q: "How do you learn a new technology?", tip: "Official docs, a small project, and building something real with it." },
        ],
      },
    ],
    sample: {
      q: "Walk me through a project you built.",
      answer:
        "In my final year I built a library management web app with React and Node.js for our college. I built the borrowing and return flow and the database schema in MySQL. The hardest bug was books showing as available after being borrowed, which turned out to be two requests updating the same record at once. I fixed it with a database transaction. If I built it again, I'd add automated tests from the start.",
    },
    mistakes: ["Coding silently without explaining", "Claiming technologies you can't discuss", "Ignoring edge cases", "Not testing your answer with an example"],
  },
  {
    slug: "accountant",
    role: "Accountant / Accounts Executive",
    short: "Accountant",
    intro:
      "Accounts interviews focus on accounting fundamentals, GST and TDS basics, reconciliations, Tally or ERP use, and accuracy. Expect practical questions about entries and month-end work.",
    lookingFor: ["Strong accounting basics", "GST and TDS knowledge", "Reconciliation and month-end close", "Tally, SAP or similar software", "Accuracy and integrity"],
    sections: [
      {
        title: "Fundamentals",
        questions: [
          { q: "What are the golden rules of accounting?", tip: "Personal, real and nominal accounts, and the debit and credit rule for each." },
          { q: "What is the difference between accrual and cash accounting?", tip: "Accrual records when earned or incurred; cash records when money moves." },
          { q: "How do you prepare a bank reconciliation?", tip: "Match the bank statement to the books, list timing differences and errors, and explain the balance." },
        ],
      },
      {
        title: "Tax and compliance",
        questions: [
          { q: "Explain input tax credit under GST.", tip: "GST paid on purchases offset against GST collected on sales, subject to conditions." },
          { q: "What is TDS and when is it deducted?", tip: "Tax deducted at source on specified payments like salary, rent or professional fees, at set rates and thresholds." },
          { q: "What are your month-end closing steps?", tip: "Entries and accruals, reconciliations, reviewing ledgers, and preparing reports." },
        ],
      },
      {
        title: "Tools and situations",
        questions: [
          { q: "Which accounting software have you used?", tip: "Name it and give two tasks you did in it." },
          { q: "You find a mismatch in a vendor ledger. What do you do?", tip: "Compare statements, find the missing or duplicate entries, and correct with approval." },
        ],
      },
    ],
    sample: {
      q: "How do you prepare a bank reconciliation?",
      answer:
        "I start with the balance per bank statement and the balance per books for the same date. Then I tick off matching entries and list what's left: cheques issued but not yet presented, deposits not yet credited, bank charges or interest not yet in the books, and any errors. I pass entries for the items that belong in the books, and the remaining timing differences explain the gap, so both balances reconcile.",
    },
    mistakes: ["Vague answers on GST and TDS", "No example of a reconciliation you did", "Guessing numbers or rates"],
  },
];

export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug);
export const questionCount = (g: Guide) => g.sections.reduce((n, s) => n + s.questions.length, 0);
