import { AuthCardBox } from "@/components/auth-card";

import { seo } from "@/lib/seo";

export const metadata = seo({ title: "Sign in · Proveo", description: "Sign in to Proveo to practise interviews, take a test or open your hiring workspace.", path: "/login" });

export default function LoginPage() {
  return <AuthCardBox />;
}
