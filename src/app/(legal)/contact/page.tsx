import { APP_NAME, BUSINESS_ADDRESS, BUSINESS_NAME, SUPPORT_EMAIL } from "@/lib/config";

export const metadata = { title: `Contact — ${APP_NAME}` };

export default function Contact() {
  return (
    <>
      <h1>Contact us</h1>
      <p>We're happy to help with your account, payments, refunds or feedback.</p>
      <ul>
        <li><b>Email:</b> <a className="text-brand underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></li>
        <li><b>Business:</b> {BUSINESS_NAME}</li>
        <li><b>Address:</b> {BUSINESS_ADDRESS}</li>
        <li><b>Response time:</b> within 1–2 working days (Mon–Sat, 10am–7pm IST)</li>
      </ul>
    </>
  );
}
