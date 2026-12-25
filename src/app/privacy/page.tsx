import { Logo } from "@/components/ui";
export const metadata = { title: "Privacy" };
export default function Page() {
  return (
    <main className="narrow prose"><Logo /><h1>Privacy</h1>
      <h2>What we keep</h2><p>Your account details, your profile, your matches and drafts, and any proof files you upload. A CV is read once to build your profile, and the file itself isn&apos;t stored.</p>
      <h2>Who processes it</h2><p>Your profile, and your CV when you upload one, are sent to Anthropic&apos;s Claude API to find matches and write drafts. Payments are handled by Stripe. We don&apos;t sell your data.</p>
      <h2>Your Gmail</h2><p>If you connect Gmail, we ask only for permission to send email and see your address. We can&apos;t read your inbox. We send a message only when you press Send on it. You can disconnect at any time in Settings.</p>
      <h2>Deleting your data</h2><p>Deleting your account in Settings removes your profile, matches, drafts and files, and cancels any subscription.</p>
    </main>
  );
}
