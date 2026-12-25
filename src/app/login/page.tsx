import Link from "next/link";
import { redirect } from "next/navigation";
import { logIn } from "../actions";
import { Form } from "@/components/client";
import { Logo } from "@/components/ui";
import { currentUser } from "@/lib/auth";
export const metadata = { title: "Sign in" };
export default async function Page() {
  if (await currentUser()) redirect("/app");
  return (
    <main className="narrow"><Logo /><h1>Sign in</h1>
      <Form action={logIn} className="card">
        <label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="current-password" required />
        <button className="primary wide">Sign in</button>
      </Form>
      <p>New here? <Link href="/signup">Create an account</Link></p>
    </main>
  );
}
