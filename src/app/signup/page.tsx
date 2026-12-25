import Link from "next/link";
import { redirect } from "next/navigation";
import { signUp } from "../actions";
import { Form } from "@/components/client";
import { Logo } from "@/components/ui";
import { currentUser } from "@/lib/auth";
export const metadata = { title: "Create account" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  if (await currentUser()) redirect("/app");
  const p = await searchParams;
  return (
    <main className="narrow"><Logo /><h1>Create your account</h1>
      <Form action={signUp} className="card">
        {["field", "city", "radius", "remote"].map((k) => typeof p[k] === "string" && <input key={k} type="hidden" name={k} value={p[k]} />)}
        <label htmlFor="name">Full name</label><input id="name" name="name" autoComplete="name" required maxLength={100} />
        <label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required aria-describedby="pw" />
        <p className="small" id="pw">At least 10 characters.</p>
        <button className="primary wide">Create account</button>
      </Form>
      <p>Already have an account? <Link href="/login">Sign in</Link></p>
    </main>
  );
}
