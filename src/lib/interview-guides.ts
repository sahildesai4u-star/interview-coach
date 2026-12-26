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
  {
    slug: "business-development-executive",
    role: "Business Development Executive",
    short: "Business development",
    intro:
      "Business development interviews look for someone who can find new customers, open conversations with strangers and keep going after a no. Expect questions on prospecting, your pitch, handling objections and the numbers you have hit before, often with a short role-play.",
    lookingFor: ["Confidence opening a conversation with a new prospect", "A clear, simple pitch for the product", "Handling objections without arguing", "Discipline with follow-ups and a CRM", "Comfort with monthly targets"],
    sections: [
      {
        title: "About you",
        questions: [
          { q: "Tell me about yourself.", tip: "Keep it to a minute: your education, any sales or customer-facing work, one result you're proud of, and why business development." },
          { q: "Why do you want a career in business development?", tip: "Talk about enjoying people, targets and winning new business. Show you understand it involves rejection." },
          { q: "What do you know about our product and customers?", tip: "Name who buys it, the problem it solves and one competitor. Shows you prepared." },
          { q: "What targets have you worked with, and how did you do?", tip: "Give real numbers: meetings booked, leads converted or revenue. If you're a fresher, use a college fest or internship target." },
        ],
      },
      {
        title: "Selling",
        questions: [
          { q: "Sell me this pen.", tip: "Don't list features first. Ask what they use a pen for, then link one benefit to their need and ask for the sale." },
          { q: "How would you find new clients for us?", tip: "LinkedIn and industry lists, referrals from current customers, cold calls and email, events. Say how you'd decide who to approach first." },
          { q: "A prospect says your price is too high. What do you say?", tip: "Ask what they're comparing with, show the value or savings, and only then talk about options. Never drop the price straight away." },
          { q: "How do you handle a prospect who stops replying?", tip: "A planned follow-up sequence with something useful each time, a different channel, and a polite close-the-loop message." },
        ],
      },
      {
        title: "Process and pipeline",
        questions: [
          { q: "How do you plan your day to hit a monthly target?", tip: "Work backwards from the target to calls, meetings and proposals per day, and protect time for prospecting." },
          { q: "Have you used a CRM? How?", tip: "Name it (Salesforce, Zoho, HubSpot or a sheet) and say how you logged calls, next steps and deal stages." },
          { q: "Tell me about a deal you lost and what you learned.", tip: "Be honest about why it was lost and the one thing you now do differently." },
        ],
      },
    ],
    sample: {
      q: "A prospect says your price is too high. What do you say?",
      answer:
        "I'd first thank them for being direct and ask what they're comparing it with, because 'too high' usually means against something. Then I'd go back to what they told me matters most, say saving time for their team, and show what that's worth in rupees each month. If the budget is truly the issue, I'd look at a smaller plan or a phased start rather than discount straight away, and agree a clear next step before ending the call.",
    },
    mistakes: ["Talking more than listening in the role-play", "No numbers when asked about past results", "Badmouthing competitors", "Giving a discount the moment price comes up"],
  },
  {
    slug: "digital-marketing-executive",
    role: "Digital Marketing Executive",
    short: "Digital marketing",
    intro:
      "Digital marketing interviews check whether you understand the main channels (SEO, social, paid ads and email), can read basic numbers like CTR and cost per lead, and have actually run something, even a small campaign of your own.",
    lookingFor: ["Working knowledge of SEO, social media, Google and Meta ads, and email", "Comfort with metrics: CTR, CPC, CPL, conversion rate, ROAS", "Writing clear copy for posts and ads", "Hands-on tools: Google Analytics, Search Console, Meta Ads Manager, Canva", "Testing and learning from results"],
    sections: [
      {
        title: "About you",
        questions: [
          { q: "Tell me about yourself.", tip: "Your background, the channels you have worked on, and one campaign with a result." },
          { q: "Which digital marketing channel are you strongest in, and why?", tip: "Pick one and prove it with what you did and the numbers it got." },
          { q: "Show us a campaign or page you worked on.", tip: "Have one ready: the goal, the audience, what you ran, the result, and what you'd change." },
        ],
      },
      {
        title: "Campaigns and situations",
        questions: [
          { q: "Our ads get clicks but no sign-ups. What would you check?", tip: "Whether the ad promise matches the landing page, page speed on mobile, the form length, tracking set-up, and the audience." },
          { q: "How would you plan social media for a small brand with no budget?", tip: "Pick one or two platforms where the audience is, a simple posting calendar, reels or short video, and engaging with comments." },
          { q: "How would you improve a website's Google ranking?", tip: "Keyword research, useful pages that answer searches, titles and descriptions, speed, internal links and getting other sites to link." },
          { q: "How do you decide the budget split between channels?", tip: "Start small on each, measure cost per lead or sale, and move money to what works." },
        ],
      },
      {
        title: "Numbers and tools",
        questions: [
          { q: "What do CTR, CPC and ROAS mean?", tip: "Click-through rate, cost per click and return on ad spend. Give a quick example calculation." },
          { q: "Which tools do you use every week?", tip: "Name them and the task you do in each, such as GA4 reports, Search Console queries or Ads Manager." },
          { q: "How do you know if a campaign worked?", tip: "Agree the goal first, track conversions properly, and compare cost per result with what a customer is worth." },
        ],
      },
    ],
    sample: {
      q: "Our ads get clicks but no sign-ups. What would you check?",
      answer:
        "Clicks without sign-ups usually means the problem is after the click. I'd first check that tracking works, so we're not missing sign-ups that happened. Then I'd open the landing page on a phone, because most ad traffic is mobile, and check speed and whether it shows the same offer the ad promised. I'd look at the form: if it asks for too much too early, people leave. Finally I'd check the audience and search terms to make sure the clicks are from the right people, and run one change at a time so we know what fixed it.",
    },
    mistakes: ["Listing every tool without showing results", "Talking about likes and followers instead of leads and sales", "No example of your own work", "Not knowing basic metric definitions"],
  },
  {
    slug: "telecaller",
    role: "Telecaller / Telesales Executive",
    short: "Telecaller",
    intro:
      "Telecaller interviews are short and practical. The interviewer wants to hear a clear, friendly voice, check that you can handle rejection and follow a script, and often asks you to make a mock call on the spot.",
    lookingFor: ["Clear, polite speech in Hindi, English or the regional language of the process", "Energy and patience across many calls", "Handling rejection without losing confidence", "Following a script while sounding natural", "Accurate notes and lead updates"],
    sections: [
      {
        title: "About you",
        questions: [
          { q: "Tell me about yourself.", tip: "Short and confident: your education, any calling or customer work, and why you like talking to people." },
          { q: "Why do you want to work as a telecaller?", tip: "Say you enjoy conversations and targets. Avoid saying it's the only job you could find." },
          { q: "Which languages can you speak fluently?", tip: "Be honest. Many processes need a second language, so mention any you can use on a call." },
          { q: "Are you comfortable making 100 or more calls a day?", tip: "Say yes only if true, and how you keep your energy up." },
        ],
      },
      {
        title: "On the call",
        questions: [
          { q: "A customer says 'not interested' as soon as you introduce yourself. What do you do?", tip: "Stay polite, ask one short question to understand why, offer one benefit, and if it's still no, thank them and end the call well." },
          { q: "Make a mock call to sell me a credit card (or our product).", tip: "Greet, introduce yourself and the company, ask if it's a good time, ask a question, give one or two benefits, handle a doubt, and ask for the next step." },
          { q: "How do you handle a rude customer on the phone?", tip: "Don't take it personally, keep your tone calm, and end the call politely if they don't stop." },
          { q: "How would you follow up with an interested lead?", tip: "Note the best time and their question, call back at that time, and update the lead status every time." },
        ],
      },
      {
        title: "Targets and process",
        questions: [
          { q: "What would you do on a day when nobody is buying?", tip: "Check your pitch, listen to a top caller's calls, keep the call count up, and stay positive for the next call." },
          { q: "Why is updating the CRM or lead sheet important?", tip: "So follow-ups happen on time, nobody calls the same person twice, and the team can see the pipeline." },
          { q: "Do you know what DND rules mean for calling customers?", tip: "Numbers on the national Do Not Disturb list shouldn't get promotional calls. Follow the company's process and the customer's wishes." },
        ],
      },
    ],
    sample: {
      q: "A customer says 'not interested' as soon as you introduce yourself. What do you do?",
      answer:
        "I'd stay friendly and not argue. I'd say something like, 'No problem at all, may I ask what you're using right now?' If they answer, I'd share one benefit that fits what they said, in one sentence. If they still say no, I'd thank them for their time and end on a good note, and mark the reason in the sheet so the team knows. Some of my best leads came from a polite second call weeks later.",
    },
    mistakes: ["Speaking too fast or too softly", "Arguing with the customer in the mock call", "Reading the script like a robot", "Forgetting to ask for the next step"],
  },
  {
    slug: "relationship-manager-bank",
    role: "Relationship Manager (Banking)",
    short: "Relationship manager",
    intro:
      "Bank relationship manager interviews test how you build trust with customers, how well you know banking products, and how you balance sales targets with honest advice and compliance. Expect product questions and a client scenario.",
    lookingFor: ["Knowledge of savings and current accounts, loans, cards, insurance and mutual funds", "Building long-term client relationships", "Cross-selling that fits the client's needs", "KYC and compliance awareness", "Meeting targets without mis-selling"],
    sections: [
      {
        title: "About you",
        questions: [
          { q: "Tell me about yourself.", tip: "Education, banking or sales experience, your client base or results, and why relationship management." },
          { q: "Why do you want to join our bank?", tip: "Mention the bank's products, reach or values, and the kind of clients you want to serve." },
          { q: "What targets have you achieved in your current role?", tip: "Give numbers: new accounts, book size, cross-sell or premiums. Explain how you did it." },
        ],
      },
      {
        title: "Clients and products",
        questions: [
          { q: "A high-value client wants to move their money to another bank. What would you do?", tip: "Meet them quickly, understand the real reason, fix what you can, offer suitable options, and escalate if needed." },
          { q: "How do you find new clients?", tip: "Referrals from existing clients, local businesses, corporate salary tie-ups, and events. Mention follow-ups." },
          { q: "How would you decide which product to offer a client?", tip: "Understand their income, goals, risk comfort and existing products first. Suggest what fits, not what pays the most." },
          { q: "Explain the difference between a mutual fund and a fixed deposit to a customer.", tip: "Simple words: FD gives fixed interest and capital safety; mutual funds can earn more but go up and down with the market." },
        ],
      },
      {
        title: "Compliance and judgement",
        questions: [
          { q: "Why is KYC important?", tip: "It confirms the customer's identity, prevents fraud and money laundering, and is required by RBI rules." },
          { q: "Your manager pushes you to sell a product that doesn't suit a client. What do you do?", tip: "Explain politely why it doesn't fit, suggest what does, and never mis-sell. Long-term trust protects the bank too." },
          { q: "How do you keep in touch with a large client portfolio?", tip: "Segment clients, a regular call and meeting plan, reminders for renewals and maturities, and notes in the CRM." },
        ],
      },
    ],
    sample: {
      q: "A high-value client wants to move their money to another bank. What would you do?",
      answer:
        "I'd ask to meet them the same day or call straight away, and mostly listen. Usually there's a specific reason: a bad service experience, a better rate offered elsewhere, or a need we haven't met. If it was a service problem, I'd own it and fix it with the branch. If it's the rate, I'd check what I can offer and show the full value they get with us, like their relationship benefits and the products they already hold. If I still can't match their need, I'd make the move easy for them, because a client who leaves happy often comes back.",
    },
    mistakes: ["Pushing products before understanding the client", "Weak basic product knowledge", "Ignoring compliance in scenarios", "No numbers on past performance"],
  },
  {
    slug: "front-office-receptionist",
    role: "Front Office Executive / Receptionist",
    short: "Front office",
    intro:
      "Front office interviews check how you present yourself, how you speak with visitors and callers, and whether you can stay organised when several things happen at once. Your first impression in the interview is part of the test.",
    lookingFor: ["Professional appearance and a warm manner", "Clear, polite speaking on the phone and in person", "Handling several tasks at once calmly", "Basic computer, email and MS Office skills", "Discretion with visitor and company information"],
    sections: [
      {
        title: "About you",
        questions: [
          { q: "Tell me about yourself.", tip: "Education, any front desk, hotel or customer work, and why you enjoy meeting people." },
          { q: "Why do you want to work at the front desk?", tip: "Talk about being the first face of the company and liking organised, people-facing work." },
          { q: "What computer skills do you have?", tip: "Email, MS Word and Excel, any visitor or booking software, and typing speed if you know it." },
        ],
      },
      {
        title: "At the desk",
        questions: [
          { q: "The phone is ringing, a visitor is waiting and your manager asks for something urgently. What do you do?", tip: "Greet the visitor with a smile and ask them to wait a moment, answer the call briefly or take a message, then handle the visitor and the manager's task in order of urgency." },
          { q: "How would you handle an angry visitor at reception?", tip: "Stay calm, listen, apologise for the trouble, and connect them with the right person quickly." },
          { q: "How do you answer a business phone call?", tip: "Greeting, company name, your name, 'How may I help you?', then note name, number and message clearly." },
          { q: "A visitor arrives without an appointment and insists on meeting a senior manager. What do you do?", tip: "Be polite, take their details and purpose, check with the manager's office, and follow the visitor policy." },
        ],
      },
      {
        title: "Organisation",
        questions: [
          { q: "How do you keep track of meetings, couriers and visitors?", tip: "A visitor register or system, a shared calendar, a courier log, and checking it at the start and end of the day." },
          { q: "What would you do if you made a mistake in a meeting room booking?", tip: "Tell the people affected straight away, find another room, and double-check bookings in future." },
          { q: "How do you handle confidential information you hear at the desk?", tip: "Keep it to yourself, never discuss visitors or staff matters, and lock away registers and files." },
        ],
      },
    ],
    sample: {
      q: "The phone is ringing, a visitor is waiting and your manager asks for something urgently. What do you do?",
      answer:
        "First I'd look up and smile at the visitor and say, 'Good morning, I'll be with you in just a moment.' I'd answer the call, and if it can't be handled in a few seconds, I'd take the caller's name and number and promise a call back. Then I'd attend to the visitor, since they're standing in front of me. I'd confirm what exactly my manager needs and by when, and if it's truly urgent I'd ask a colleague to cover the desk for a few minutes while I do it.",
    },
    mistakes: ["Weak greeting or no eye contact in the interview itself", "Saying you'd ignore the phone or the visitor", "Sharing details about other visitors or staff", "Poor phone manners in a mock call"],
  },
  {
    slug: "data-analyst-fresher",
    role: "Data Analyst (Fresher)",
    short: "Data analyst",
    intro:
      "Entry-level data analyst interviews test Excel and SQL skills, basic statistics, and whether you can turn numbers into a clear answer for the business. Expect a SQL question, a case question and questions about your projects.",
    lookingFor: ["Excel: formulas, pivot tables, lookups and charts", "SQL: SELECT, WHERE, GROUP BY, JOINs", "Basic statistics: mean, median, percentages, outliers", "A BI tool such as Power BI or Tableau", "Explaining findings simply to non-technical people"],
    sections: [
      {
        title: "About you and projects",
        questions: [
          { q: "Tell me about yourself.", tip: "Education, the tools you know, one project with a real finding, and why you like working with data." },
          { q: "Walk me through a data project you did.", tip: "The question, the data, how you cleaned it, what you found, and what someone could do with the answer." },
          { q: "Which tools are you most confident in?", tip: "Be honest and specific: 'Excel pivots and XLOOKUP, SQL joins and group by, basic Power BI dashboards.'" },
        ],
      },
      {
        title: "Problem solving",
        questions: [
          { q: "Sales dropped 20% last month. How would you find out why?", tip: "Check the data is right, then break the drop down by region, product, channel and customer type to find where it came from." },
          { q: "Write a SQL query to find the top 5 customers by total order value.", tip: "SELECT customer_id, SUM(amount) AS total FROM orders GROUP BY customer_id ORDER BY total DESC LIMIT 5. Explain each part." },
          { q: "What is the difference between an INNER JOIN and a LEFT JOIN?", tip: "Inner join keeps only matching rows; left join keeps all rows from the left table, with blanks where there's no match." },
          { q: "How do you handle missing or wrong values in a dataset?", tip: "Find out why they're missing, then remove, fill or flag them, and note what you did so others can trust the result." },
        ],
      },
      {
        title: "Statistics and communication",
        questions: [
          { q: "When would you use the median instead of the average?", tip: "When a few very large or small values would pull the average, like salaries or order values." },
          { q: "How would you explain your findings to a manager who doesn't like numbers?", tip: "Lead with the answer in one sentence, show one clear chart, and say what action it suggests." },
          { q: "What makes a good dashboard?", tip: "It answers a few key questions, has clear labels, shows trends over time, and isn't crowded." },
        ],
      },
    ],
    sample: {
      q: "Sales dropped 20% last month. How would you find out why?",
      answer:
        "I'd first make sure the drop is real and not a data problem, like missing orders from one store or a change in how sales are recorded. Then I'd break the number down: by region, product, channel and new versus returning customers, to see where most of the drop came from. If one area explains most of it, I'd look at what changed there, such as stock running out, a price change or a competitor offer. I'd come back with a short answer: where the drop came from, the most likely cause and what we could check or try next.",
    },
    mistakes: ["Jumping to a cause before checking the data", "Writing SQL without explaining it", "Listing tools without a project to show", "Explaining findings with jargon"],
  },
  {
    slug: "retail-sales-associate",
    role: "Retail Sales Associate",
    short: "Retail sales",
    intro:
      "Retail interviews look for a friendly, energetic person who can greet customers, understand what they need and close the sale, while keeping the store neat and handling billing and stock accurately. Weekend and festival shifts are usually expected.",
    lookingFor: ["A warm, approachable manner with customers", "Understanding needs before showing products", "Product knowledge and upselling", "Comfort with billing, stock and store upkeep", "Availability for weekends and festive season"],
    sections: [
      {
        title: "About you",
        questions: [
          { q: "Tell me about yourself.", tip: "Short: education, any shop, sales or customer work, and why you like retail." },
          { q: "Why do you want to work in our store?", tip: "Say something specific about the brand or products and the customers who come in." },
          { q: "Are you available on weekends, holidays and during festival sales?", tip: "Retail is busiest then. Answer honestly and show you understand why it matters." },
        ],
      },
      {
        title: "On the shop floor",
        questions: [
          { q: "A customer is just looking around. How do you approach them?", tip: "Greet with a smile, give them space, then offer help with a light question like 'Looking for something for an occasion?'" },
          { q: "How would you upsell to a customer buying one item?", tip: "Suggest something that genuinely goes with it, mention any offer, and don't push if they say no." },
          { q: "A customer wants to return a product without a bill. What do you do?", tip: "Stay polite, explain the return policy, check if the purchase can be found another way, and involve the store manager." },
          { q: "How do you handle a long billing queue during a sale?", tip: "Stay calm and quick, call for another counter if allowed, and keep customers informed." },
        ],
      },
      {
        title: "Store and targets",
        questions: [
          { q: "How would you learn about our products quickly?", tip: "Read tags and catalogues, ask senior staff, try the products where you can, and listen to customer questions." },
          { q: "What would you do if you saw someone shoplifting?", tip: "Don't confront them alone. Inform the store manager or security quietly and follow the store's process." },
          { q: "How do you stay motivated to hit daily sales targets?", tip: "Small goals through the day, learning from top sellers, and enjoying helping customers find the right thing." },
        ],
      },
    ],
    sample: {
      q: "A customer is just looking around. How do you approach them?",
      answer:
        "I'd greet them as they come in, something like 'Hi, welcome, let me know if I can help,' and then give them a minute so they don't feel followed. I'd keep an eye out, and when they pick something up or look around for a size, I'd come over with a simple question like 'Is this for yourself or a gift?' Once I know what they need, I can show two or three good options instead of everything in the store.",
    },
    mistakes: ["Following customers too closely", "Pushing expensive items without understanding the need", "Not being honest about shift availability", "Arguing about the return policy"],
  },
  {
    slug: "admin-executive",
    role: "Admin Executive / Office Administrator",
    short: "Admin executive",
    intro:
      "Admin executive interviews look for someone organised and dependable who keeps the office running: vendors, supplies, facilities, travel bookings, records and small budgets. Expect questions about handling several requests at once and dealing with vendors.",
    lookingFor: ["Organisation and follow-through", "Vendor management and negotiation", "Handling petty cash, bills and records accurately", "MS Office, especially Excel and email", "Calm problem solving when something breaks"],
    sections: [
      {
        title: "About you",
        questions: [
          { q: "Tell me about yourself.", tip: "Your education, admin or office experience, the size of office you supported, and one thing you improved." },
          { q: "What does a typical day in your current admin role look like?", tip: "Walk through it briefly: facilities checks, supplies, vendor calls, bookings, bills and employee requests." },
          { q: "Which tools do you use to stay organised?", tip: "Excel trackers, a calendar, email folders, and any ticketing or expense system." },
        ],
      },
      {
        title: "Situations",
        questions: [
          { q: "The office internet goes down an hour before an important client meeting. What do you do?", tip: "Call the provider and escalate, arrange a backup like a mobile hotspot, inform the meeting host, and log it for follow-up." },
          { q: "How would you reduce office supply costs?", tip: "Track usage, compare quotes from vendors, buy in bulk where it makes sense, and stop waste." },
          { q: "Two senior people need the same meeting room at the same time. How do you handle it?", tip: "Check the booking record, offer alternatives, and let the people involved agree with your help. Don't pick a side yourself." },
          { q: "A vendor keeps delivering late. What do you do?", tip: "Raise it with them in writing, agree on dates, check the contract terms, and find a backup vendor." },
        ],
      },
      {
        title: "Money and records",
        questions: [
          { q: "How do you manage petty cash?", tip: "A float with a register, bills for every spend, regular reconciliation, and approval for anything above the limit." },
          { q: "How do you plan travel and stay for a team going to another city?", tip: "Confirm dates and policy limits, book early, share one itinerary with all details, and keep a contact ready for problems." },
          { q: "How do you keep important documents organised?", tip: "Clear folder structure, naming rules, digital copies, and controlled access to confidential files." },
        ],
      },
    ],
    sample: {
      q: "The office internet goes down an hour before an important client meeting. What do you do?",
      answer:
        "I'd call the internet provider right away and raise a priority complaint, and ask our IT person to check the router. In parallel, I'd prepare a backup: a mobile hotspot for the meeting room, and check the laptop and video call work on it. I'd let the meeting host know what's happening and that a backup is ready, so they aren't surprised. After the meeting, I'd follow up with the provider on the cause and see if we need a backup connection.",
    },
    mistakes: ["Vague answers with no example", "No system for tracking requests", "Weak handling of money and bills", "Blaming vendors without showing what you did"],
  },
  {
    slug: "hr-round",
    role: "HR Round",
    short: "HR round",
    intro:
      "The HR round comes after the skills round, or first for freshers. It is less about your job skills and more about fit: why you want the job, how you handle people and pressure, whether you will stay, and what salary and joining date you expect.",
    lookingFor: ["A clear, honest story about your background and choices", "Real reasons for wanting this company and role", "Maturity in handling conflict, failure and feedback", "Signs you will stay and grow, not leave in three months", "Realistic salary and notice period expectations"],
    sections: [
      {
        title: "About you",
        questions: [
          { q: "Tell me about yourself.", tip: "60 to 90 seconds: where you are now, what you've done that fits this job, and why you're here today. Don't repeat your whole CV." },
          { q: "What are your strengths and weaknesses?", tip: "Give one strength with a short example. For the weakness, pick a real one that doesn't block the job and say what you're doing about it." },
          { q: "Why should we hire you?", tip: "Match two or three things from the job description to things you've actually done, and end with your attitude." },
          { q: "Where do you see yourself in five years?", tip: "Show growth inside the same field, like leading a small team or becoming an expert. Avoid saying you'll start your own business." },
        ],
      },
      {
        title: "Fit and behaviour",
        questions: [
          { q: "Why do you want to leave your current job? (or) Why did you have a gap?", tip: "Stay positive and brief. Talk about what you're moving towards, never badmouth a past employer, and explain a gap in one honest line." },
          { q: "Tell me about a time you disagreed with your manager.", tip: "Show you raised it politely with facts, listened, and accepted the final decision or found a middle way." },
          { q: "Describe a failure and what you learned.", tip: "Pick a real but small failure, own your part, and say what you now do differently." },
          { q: "How do you handle pressure or tight deadlines?", tip: "Give a method: list tasks, do the most urgent first, tell people early if something will slip. Add one short example." },
        ],
      },
      {
        title: "Salary and joining",
        questions: [
          { q: "What are your salary expectations?", tip: "Give a range based on the role and market, not a single number. If you're a fresher, say you're flexible and ask about the standard package." },
          { q: "What is your notice period, and can you join early?", tip: "State it exactly. If you can buy out or shorten it, say so, but don't promise what your current employer won't allow." },
          { q: "Do you have any questions for us?", tip: "Always ask one or two: what a typical day looks like, how performance is measured, or what training is given." },
        ],
      },
    ],
    sample: {
      q: "Why should we hire you?",
      answer:
        "Your job description asks for someone who can handle customers on calls, keep accurate records, and meet daily targets. In my last role I handled around 80 calls a day, kept my notes in the CRM up to date, and was in the top five of my team for quality scores for three months. I also learn fast: I picked up a new billing system in my first week and later trained two new joiners on it. I'm looking for a place to grow for the long term, and this role fits that.",
    },
    mistakes: ["Memorised answers that sound like a speech", "Speaking badly about a past employer", "Naming a salary far above the role's range", "Saying you have no questions at the end"],
  },
  {
    slug: "non-voice-process",
    role: "Non-Voice Process Executive",
    short: "Non-voice process",
    intro:
      "Non-voice process roles cover email, chat and back-office support. Interviews check written English, typing speed, attention to detail and whether you can follow a process exactly, often with a short email or typing test.",
    lookingFor: ["Correct, polite written English", "Typing speed and accuracy", "Attention to detail and following process steps", "Handling several chats or tickets at once", "Comfort with shifts and targets on turnaround time"],
    sections: [
      {
        title: "About you",
        questions: [
          { q: "Tell me about yourself.", tip: "Mention your education, typing speed if it's good, and any email, chat or data work you've done." },
          { q: "Why do you prefer a non-voice process?", tip: "Talk about writing clearly and being detail-oriented. Don't say it's because you are scared of calls." },
          { q: "What is your typing speed?", tip: "Give your real words-per-minute and accuracy. If you haven't measured it, take a free typing test before the interview." },
          { q: "Are you comfortable with night shifts and weekend work?", tip: "Be honest and show you've planned for travel and routine." },
        ],
      },
      {
        title: "Email and chat support",
        questions: [
          { q: "Write a reply to a customer whose order is delayed.", tip: "Apologise, explain the reason in one line, give the new date, and say what you'll do if it slips again. Keep it short and polite." },
          { q: "How would you handle three chats at the same time?", tip: "Greet all quickly, answer the simplest first, use saved templates carefully, and never leave a customer waiting without an update." },
          { q: "A customer writes in capital letters and is very angry. How do you reply?", tip: "Stay calm in writing, acknowledge the frustration, avoid blaming, and give a clear next step with a time frame." },
          { q: "What's the difference between a formal and a casual email?", tip: "Formal uses full sentences, a greeting and sign-off, and no slang or emojis. Use the tone the process asks for." },
        ],
      },
      {
        title: "Accuracy and process",
        questions: [
          { q: "How do you make sure your work has no errors?", tip: "Re-read before sending, check names, numbers and dates, and use a checklist for repeated tasks." },
          { q: "What would you do if you made a mistake in a customer's ticket?", tip: "Tell your team leader at once, fix it, inform the customer if it affects them, and note how to avoid it next time." },
          { q: "What is TAT and why does it matter?", tip: "Turnaround time is how fast a ticket or email is closed. Clients measure it, so missing it hurts the team's score." },
        ],
      },
    ],
    sample: {
      q: "Write a reply to a customer whose order is delayed.",
      answer:
        "Hi Priya, I'm sorry your order hasn't reached you yet. It was held up at our warehouse because of a stock delay, and it is now packed and will be delivered by Friday, 12 December. I've added a note to track it daily, and if it doesn't reach you by Friday, I'll arrange a full refund of the delivery charge. Thank you for your patience. Regards, Rahul, Customer Support.",
    },
    mistakes: ["Spelling and grammar errors in the written test", "Long replies that bury the answer", "Copy-pasting templates without changing the name", "Guessing a typing speed you can't show"],
  },
  {
    slug: "kyc-analyst",
    role: "KYC Analyst",
    short: "KYC analyst",
    intro:
      "KYC analyst interviews, common at banks and finance back offices in Mumbai and Pune, test whether you understand customer due diligence, can spot red flags in documents, and follow regulations carefully under volume targets.",
    lookingFor: ["Understanding of KYC, CDD and EDD", "Knowledge of AML basics and red flags", "Careful document checking", "Following RBI or client rules exactly", "Clear notes for audit"],
    sections: [
      {
        title: "Basics",
        questions: [
          { q: "Tell me about yourself.", tip: "Mention your degree, any banking, finance or back-office work, and your attention to detail." },
          { q: "What is KYC and why do banks need it?", tip: "Know Your Customer: verifying who a customer is and the risk they carry, to prevent fraud, money laundering and terror financing, as regulators require." },
          { q: "What is the difference between CDD and EDD?", tip: "Customer due diligence is the standard check for everyone. Enhanced due diligence is deeper checking for high-risk customers, like PEPs or certain countries." },
          { q: "Which documents are accepted as proof of identity and address in India?", tip: "Officially valid documents such as passport, Aadhaar, voter ID and driving licence, with PAN for tax. Follow your bank's current list." },
        ],
      },
      {
        title: "Risk and red flags",
        questions: [
          { q: "What is a PEP and why are they high risk?", tip: "A politically exposed person holds or held a senior public role. They carry higher bribery and corruption risk, so they need EDD and senior approval." },
          { q: "Name some red flags you'd look for during onboarding.", tip: "Mismatched names or dates, edited documents, unclear source of funds, complex ownership with no reason, and reluctance to share details." },
          { q: "What do you do if you find adverse media on a customer?", tip: "Check it is the same person, judge how serious and recent it is, record it, and escalate as per process. Don't decide alone." },
          { q: "What is UBO and how do you find it?", tip: "Ultimate beneficial owner: the real person who owns or controls a company. Trace the ownership chain through company documents to the threshold the rules set." },
        ],
      },
      {
        title: "Process and quality",
        questions: [
          { q: "How do you balance accuracy with daily targets?", tip: "Never skip a check to hit a number. Use checklists, batch similar cases, and raise it early if volume is too high." },
          { q: "What is periodic review?", tip: "Re-checking existing customers at set intervals based on risk: high risk more often, low risk less often." },
          { q: "Why are clear case notes important?", tip: "Auditors and regulators must be able to see what you checked and why you decided, without asking you." },
        ],
      },
    ],
    sample: {
      q: "What do you do if you find adverse media on a customer?",
      answer:
        "First I'd confirm it's actually the same person, by matching the name with date of birth, location or company. Then I'd judge how serious it is: a fraud or money laundering case is very different from an old civil dispute. I'd record the source, the date and my assessment in the case notes, and escalate to my team leader or compliance as our process says. I wouldn't approve or reject on my own, and I wouldn't tell the customer, because that could count as tipping off.",
    },
    mistakes: ["Mixing up CDD and EDD", "Saying you'd skip checks to meet targets", "Not knowing basic Indian ID documents", "Vague answers on red flags"],
  },
  {
    slug: "mis-executive",
    role: "MIS Executive",
    short: "MIS executive",
    intro:
      "MIS executive interviews are mostly about Excel. Expect questions on formulas, pivot tables and building daily reports, and often a short practical test on a laptop, plus a few questions on accuracy and deadlines.",
    lookingFor: ["Strong Excel: lookups, pivots, IF and text formulas", "Building clean daily and monthly reports", "Accuracy with numbers", "Meeting reporting deadlines", "Basic data cleaning and, ideally, some SQL or Power BI"],
    sections: [
      {
        title: "About you",
        questions: [
          { q: "Tell me about yourself.", tip: "Mention your degree, the reports you've made, and your Excel level with one example." },
          { q: "What reports have you prepared in your last role?", tip: "Name them: daily attendance, sales tracker, productivity. Say who used them and how often." },
          { q: "Rate yourself in Excel out of 10.", tip: "Be honest, then back the number with what you can do. Saying 10 invites a hard test." },
        ],
      },
      {
        title: "Excel and data",
        questions: [
          { q: "What is the difference between VLOOKUP and XLOOKUP (or INDEX-MATCH)?", tip: "VLOOKUP only looks to the right and breaks if columns move. XLOOKUP and INDEX-MATCH can look either way and are sturdier." },
          { q: "How would you make a pivot table of sales by region and month?", tip: "Select clean data, insert pivot, put region in rows, month in columns, sales in values as sum. Group dates by month." },
          { q: "How do you remove duplicates and clean messy data?", tip: "Use Remove Duplicates, TRIM, PROPER, Text to Columns, and check for blanks and wrong formats before reporting." },
          { q: "What is conditional formatting and when have you used it?", tip: "Formatting that changes with the value, like red for below target. Give a real example." },
          { q: "Have you used SQL, Power BI or macros?", tip: "If yes, give one example. If not, say what you've started learning. Don't claim tools you can't use in a test." },
        ],
      },
      {
        title: "Accuracy and deadlines",
        questions: [
          { q: "Your report has a wrong number and it's already been sent. What do you do?", tip: "Tell your manager at once, send a corrected version with a short note on what changed, and add a check so it doesn't repeat." },
          { q: "How do you make sure daily reports go out on time?", tip: "Automate repeated steps, keep a template, start early, and flag late data from other teams before the deadline." },
        ],
      },
    ],
    sample: {
      q: "Your report has a wrong number and it's already been sent. What do you do?",
      answer:
        "I'd tell my manager straight away rather than hope nobody notices. Then I'd find the cause, for example a lookup pulling from the wrong date range, fix it, and resend the report to the same people with a one-line note saying which figure changed and why. After that I'd add a check to my template, like a total that must match the source, so the same mistake gets caught before sending next time.",
    },
    mistakes: ["Claiming expert Excel and failing the practical", "Not knowing pivot tables", "Hiding errors instead of correcting them", "No examples of real reports"],
  },
  {
    slug: "collections-executive",
    role: "Collections Executive",
    short: "Collections",
    intro:
      "Collections interviews check whether you can talk firmly but politely to customers who owe money, follow the rules on fair recovery, handle excuses and anger, and keep accurate records of every promise to pay.",
    lookingFor: ["Firm, polite communication", "Negotiation and handling excuses", "Knowledge of fair practice rules for recovery", "Accurate notes on promises to pay", "Resilience with daily targets"],
    sections: [
      {
        title: "About you",
        questions: [
          { q: "Tell me about yourself.", tip: "Mention any calling, sales or collections work, the languages you speak, and that you stay calm on hard calls." },
          { q: "Why do you want to work in collections?", tip: "Talk about problem-solving and negotiation, and that you can be firm without being rude." },
          { q: "Which languages can you speak on calls?", tip: "Be honest. Regional languages are a real plus in collections." },
        ],
      },
      {
        title: "On the call",
        questions: [
          { q: "A customer says they lost their job and can't pay. What do you do?", tip: "Show empathy, ask what they can pay and when, explain options like a part payment or plan, and record the promise and date." },
          { q: "The customer gets angry and threatens to complain. How do you respond?", tip: "Stay calm and polite, don't argue or threaten back, restate the facts and options, and escalate if needed." },
          { q: "Do a mock call reminding a customer about an overdue EMI.", tip: "Greet, confirm you're speaking to the right person, state the amount and due date, ask the reason, agree a payment date, and confirm it back." },
          { q: "What would you do if a customer keeps breaking promises to pay?", tip: "Note each broken promise, ask for a smaller amount now, explain the consequences calmly and truthfully, and escalate as per process." },
        ],
      },
      {
        title: "Rules and records",
        questions: [
          { q: "What are some do's and don'ts for recovery calls?", tip: "Call only at allowed hours, don't threaten or abuse, don't discuss the debt with family or neighbours, and always identify yourself." },
          { q: "What is a PTP and why is it tracked?", tip: "A promise to pay: the amount and date the customer commits to. Tracking it drives follow-ups and the team's collection forecast." },
          { q: "How do you handle a target you're behind on near month-end?", tip: "Focus on promises due soon, call back missed ones, and prioritise accounts most likely to pay, without breaking any rule." },
        ],
      },
    ],
    sample: {
      q: "A customer says they lost their job and can't pay. What do you do?",
      answer:
        "I'd first say I'm sorry to hear that, because it's a hard situation. Then I'd ask what they could manage right now, even a small amount, and by when. I'd explain any options the company allows, like a part payment or a short restructure, and what happens if the account stays unpaid, honestly and without threats. Once we agree on an amount and date, I'd repeat it back, record it as a promise to pay, and set a reminder to call a day before.",
    },
    mistakes: ["Sounding aggressive or threatening in the mock call", "Not confirming the customer's identity first", "Forgetting to agree a specific date and amount", "Not knowing basic fair practice rules"],
  },
];

export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug);
export const questionCount = (g: Guide) => g.sections.reduce((n, s) => n + s.questions.length, 0);

// Which guides belong together, so each page points to the ones its reader is most likely to need next.
const GROUPS: string[][] = [
  ["customer-support-executive", "bpo-voice-process", "non-voice-process", "telecaller", "collections-executive", "team-leader", "operations-manager"],
  ["kyc-analyst", "mis-executive", "data-entry-back-office", "accountant", "data-analyst-fresher", "relationship-manager-bank"],
  ["sales-executive", "business-development-executive", "retail-sales-associate", "relationship-manager-bank", "telecaller", "digital-marketing-executive"],
  ["fresher", "hr-round", "software-developer-fresher", "data-analyst-fresher", "non-voice-process"],
  ["admin-executive", "front-office-receptionist", "hr-recruiter", "data-entry-back-office", "hr-round"],
];

export function relatedGuides(slug: string, count = 4): Guide[] {
  const near = GROUPS.filter((g) => g.includes(slug)).flat();
  const order = [...new Set([...near, "hr-round", "fresher", "customer-support-executive", "sales-executive"])].filter((s) => s !== slug);
  return order.map(guideBySlug).filter((g): g is Guide => Boolean(g)).slice(0, count);
}

const TYPING = ["data-entry-back-office", "non-voice-process", "mis-executive", "kyc-analyst", "admin-executive"];
const SPEAKING = ["bpo-voice-process", "telecaller", "collections-executive", "front-office-receptionist", "sales-executive", "retail-sales-associate"];

/** The free tool that suits the role, if there is one beyond the mock interview. */
export function toolForGuide(slug: string): { title: string; why: string; href: string; cta: string } | null {
  if (slug === "customer-support-executive") return { title: "Practise the angry customer call", why: "Pick up a call from a furious customer and calm him down, in Hinglish or English. Free, no sign-up.", href: "/gussa", cta: "Take the call" };
  if (TYPING.includes(slug)) return { title: "Check your typing speed", why: "These roles often include a typing test. See your words per minute and accuracy, free.", href: "/start/typing-test", cta: "Take the typing test" };
  if (SPEAKING.includes(slug)) return { title: "Check your spoken English", why: "These roles are decided by how you sound. Get your score out of 100 in 8 minutes. Your first test is free.", href: "/start/english-test", cta: "Take the English test" };
  if (slug === "hr-recruiter") return { title: "See the hiring side", why: "How a recruiter ranks CVs and sends tests on Proveo.", href: "/hire", cta: "See how it works" };
  return null;
}
