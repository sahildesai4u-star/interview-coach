import type { Metadata } from "next";
import { INTERVIEW, TEST } from "@/lib/config";
import { enquireBody } from "@/front/hand";
import { Ld, Raw } from "@/front/raw";
import { crumbs } from "@/front/seo";
import { Shell } from "@/front/shell";
const description = "Tell Proveo Studio what you need: a clinic page, a business website, a web app or Razorpay payments. It comes straight to our inbox and we reply by email.";
export const dynamic = "force-static";
export const metadata: Metadata = { title: "Send an enquiry", description, alternates: { canonical: "/enquire" }, openGraph: { title: "Send an enquiry", description, url: "/enquire", images: ["/front/img/og.png"] } };
/** The interview site keeps enquiries, beside Proveo's admin. A test copy shows the last step and sends nothing. */
export default function Enquire() { return <Shell at="/enquire"><Raw html={enquireBody(TEST ? "none" : `${INTERVIEW}/api/studio-enquiry`, TEST)} /><Ld graph={[crumbs([["Send an enquiry", "/enquire"]])]} /></Shell>; }
