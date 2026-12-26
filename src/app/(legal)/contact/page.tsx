import { seo } from "@/lib/seo";
import Link from "next/link";
import { ContactLink } from "@/components/contact-link";
import { APP_NAME, BUSINESS_ADDRESS } from "@/lib/config";

export const metadata = seo({ title: "Contact Proveo: email and support", description: "How to reach Proveo in Navi Mumbai about your account, payments, refunds or hiring. Email or raise a ticket.", path: "/contact" });

export default function Contact() {
  return (
    <>
      <h1>Contact us</h1>
      <p>We're happy to help with your account, payments, refunds or feedback.</p>
      <ul>
        <li><b>Write to us:</b> <ContactLink /></li>
        <li><b>Raise a ticket:</b> sign in and open <Link className="text-brand underline" href="/support">Help</Link>. We reply in your account</li>
        <li><b>Address:</b> {BUSINESS_ADDRESS}</li>
        <li><b>Response time:</b> within 1–2 working days (Mon–Sat, 10am–7pm IST)</li>
      </ul>
    </>
  );
}
