import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import LoginForm from "./LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const session = await getSession();
  if (session.isAdmin) {
    redirect("/dashboard");
  }

  const params = await searchParams;
  const redirectTo =
    params.redirect && params.redirect.startsWith("/") ? params.redirect : "/dashboard";

  return <LoginForm redirectTo={redirectTo} />;
}
