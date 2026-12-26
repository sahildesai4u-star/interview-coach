import Link from "next/link";
import { Logo } from "@/components/logo";
import { BrandIcon, type BRAND_PATHS } from "@/components/brand-icons";
import CopyEmail from "@/components/copy-email";
import { APP_NAME, SUPPORT_EMAIL } from "@/lib/config";
import { SOCIAL } from "@/lib/seo";
import { SITE, SITE_HOST } from "@/lib/site";

const SHARE_TEXT = "Practise real interviews with an AI interviewer and test your spoken English and typing, free to start:";
const ASK = `What is Proveo (${SITE_HOST}) and how does it help with job interviews and hiring in India?`;

type IconName = keyof typeof BRAND_PATHS;

// Share links: anyone can share Proveo from their own account; nothing here points to an owner's profile.
const SHARE: { name: string; icon: IconName; href: string; tint: string }[] = [
  { name: "WhatsApp", icon: "whatsapp", href: `https://wa.me/?text=${encodeURIComponent(`${SHARE_TEXT} ${SITE}`)}`, tint: "text-[#1a9e4b]" },
  { name: "Telegram", icon: "telegram", href: `https://t.me/share/url?url=${encodeURIComponent(SITE)}&text=${encodeURIComponent(SHARE_TEXT)}`, tint: "text-[#229ed9]" },
  { name: "X", icon: "x", href: `https://x.com/intent/post?text=${encodeURIComponent(SHARE_TEXT)}&url=${encodeURIComponent(SITE)}`, tint: "text-ink" },
  { name: "Facebook", icon: "facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SITE)}`, tint: "text-[#0866ff]" },
];

const ASK_AI: { name: string; icon: IconName | "chatgpt"; href: string; tint: string }[] = [
  { name: "ChatGPT", icon: "chatgpt", href: `https://chatgpt.com/?q=${encodeURIComponent(ASK)}`, tint: "text-[#10a37f]" },
  { name: "Claude", icon: "claude", href: `https://claude.ai/new?q=${encodeURIComponent(ASK)}`, tint: "text-[#c96442]" },
  { name: "Google AI Mode", icon: "googlegemini", href: `https://www.google.com/search?udm=50&q=${encodeURIComponent(ASK)}`, tint: "text-[#4f7df3]" },
  { name: "Perplexity", icon: "perplexity", href: `https://www.perplexity.ai/search?q=${encodeURIComponent(ASK)}`, tint: "text-[#1b8a95]" },
];

const COLUMNS: { title: string; links: [string, string][] }[] = [
  {
    title: "Practise",
    links: [
      ["The Gussa Test", "/gussa"],
      ["Mock interviews", "/start/practice"],
      ["Spoken English test", "/start/english-test"],
      ["Typing test", "/start/typing-test"],
      ["CV Studio", "/start/cv-studio"],
      ["Pricing", "/pricing"],
    ],
  },
  {
    title: "Hire",
    links: [
      ["How it works", "/start/hiring"],
      ["CV screening", "/hire#screen"],
      ["Tests by email", "/hire#tests"],
      ["Employer pricing", "/hire/pricing"],
      ["Talk to us", "/hire#request"],
    ],
  },
  {
    title: "Resources",
    links: [
      ["Interview questions by role", "/interview-questions"],
      ["Customer support questions", "/interview-questions/customer-support-executive"],
      ["Fresher questions", "/interview-questions/fresher"],
      ["HR round questions", "/interview-questions/hr-round"],
      ["For colleges", "/colleges"],
      ["Help and support", "/support"],
    ],
  },
  {
    title: "Company",
    links: [
      ["About", "/about"],
      ["Contact", "/contact"],
      ["Terms", "/terms"],
      ["Privacy", "/privacy"],
      ["Refunds", "/refund"],
      ["For businesses", "https://studio.proveo.in"],
    ],
  },
];

function ChatGptMark({ className }: { className: string }) {
  // Neutral chat mark (not the OpenAI logo).
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5h-7l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5Z" />
      <path d="M8 10h8M8 13h5" strokeLinecap="round" />
    </svg>
  );
}

function IconLink({ href, label, tint, children }: { href: string; label: string; tint: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className={`grid h-11 w-11 place-items-center rounded-[10px] border border-line bg-surface transition-colors hover:border-ink/40 ${tint}`}
    >
      {children}
    </a>
  );
}

export default function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line bg-surface print:hidden">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 pb-10 pt-14 lg:grid-cols-[1.15fr_2fr]">
        <div className="space-y-7">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-[0.95rem] text-muted">Find Proveo useful? Send it to a friend who has an interview coming up.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {SHARE.map((s) => (
              <IconLink key={s.name} href={s.href} label={`Share on ${s.name}`} tint={s.tint}>
                <BrandIcon name={s.icon} />
              </IconLink>
            ))}
          </div>
          <p className="text-sm">
            <span className="font-semibold">Follow Proveo</span>{" "}
            <a href={SOCIAL.linkedin} target="_blank" rel="noopener noreferrer" className="ml-2 text-muted underline underline-offset-4 hover:text-ink">LinkedIn</a>
            <a href={SOCIAL.instagram} target="_blank" rel="noopener noreferrer" className="ml-4 text-muted underline underline-offset-4 hover:text-ink">Instagram</a>
          </p>
          <div>
            <p className="text-sm font-semibold">Ask an AI assistant about Proveo</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {ASK_AI.map((a) => (
                <IconLink key={a.name} href={a.href} label={`Ask ${a.name} about Proveo`} tint={a.tint}>
                  {a.icon === "chatgpt" ? <ChatGptMark className="h-5 w-5" /> : <BrandIcon name={a.icon} />}
                </IconLink>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          {COLUMNS.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <p className="font-semibold">{c.title}</p>
              <ul className="mt-4 space-y-2.5 text-[0.95rem]">
                {c.links.map(([label, href]) => (
                  <li key={href}><Link href={href} className="text-muted transition-colors hover:text-ink">{label}</Link></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-line px-5 py-6">
        {SUPPORT_EMAIL ? (
          <p className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-semibold">Support and hiring teams</span>
            <CopyEmail email={SUPPORT_EMAIL} />
          </p>
        ) : (
          <Link href="/support" className="text-sm font-semibold">Contact support</Link>
        )}
        <p className="text-sm text-muted">© {new Date().getFullYear()} {APP_NAME}. AI feedback is guidance; people make hiring decisions.</p>
      </div>
    </footer>
  );
}
