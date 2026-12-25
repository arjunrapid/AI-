import { saveProfile } from "../../actions";
import { CityInput, Form } from "@/components/client";
import { RADII } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { one } from "@/lib/db";
import type { Profile } from "@/lib/types";
export const maxDuration = 120;
export const metadata = { title: "Profile" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await requireUser();
  const p = await one<Profile>("select * from profiles where user_id=$1", [u.id]);
  const s = await searchParams;
  const fromStart = s.field !== undefined;
  return (
    <>
      <h1>{p ? "Your profile" : "Tell us about you"}</h1>
      <Form action={saveProfile} className="card profile">
        <h2>Your expertise</h2>
        <label htmlFor="field">Field</label><input id="field" name="field" required maxLength={120} defaultValue={s.field ?? p?.field} placeholder="Machine learning" />
        <div className="pair">
          <div><label htmlFor="role">Current role</label><input id="role" name="role" required maxLength={160} defaultValue={p?.role} placeholder="Senior research engineer at Acme" /></div>
          <div><label htmlFor="years">Years of experience</label><input id="years" name="years" type="number" min={0} max={70} required defaultValue={p?.years} /></div>
        </div>
        <label htmlFor="highlights">Achievements</label>
        <textarea id="highlights" name="highlights" rows={6} maxLength={12000} defaultValue={p?.highlights} aria-describedby="hl" />
        <p className="small" id="hl">One per line: awards, launches, publications, talks. Your emails use only what you put here or in your CV.</p>
        <label htmlFor="cv">CV (optional, PDF up to 4 MB)</label><input id="cv" name="cv" type="file" accept="application/pdf" />
        <label htmlFor="link">LinkedIn or website (optional)</label><input id="link" name="link" type="url" maxLength={300} defaultValue={p?.link} placeholder="https://" />
        <h2>Where you can judge</h2>
        <label className="check"><input type="checkbox" name="remote" defaultChecked={fromStart ? s.remote === "on" : p?.remote ?? true} /> Remote</label>
        <label className="check"><input type="checkbox" name="in_person" defaultChecked={fromStart ? !!s.city : p?.in_person ?? true} /> In person</label>
        <div className="pair">
          <div><label htmlFor="city">City</label><CityInput id="city" defaultValue={s.city ?? p?.city} /></div>
          <div><label htmlFor="radius">Within</label><select id="radius" name="radius" defaultValue={RADII.includes(Number(s.radius)) ? s.radius : p?.radius_mi ?? 50}>{RADII.map((r) => <option key={r} value={r}>{r} miles</option>)}</select></div>
        </div>
        <button className="primary">Save profile</button>
      </Form>
      {p && p.ai.facts.length > 0 && <section className="card"><h2>What we&apos;ll say about you</h2><p>These facts can appear in your emails. If one is wrong, change it above and save.</p><ul>{p.ai.facts.map((f) => <li key={f}>{f}</li>)}</ul></section>}
    </>
  );
}
