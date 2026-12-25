import { redirect } from "next/navigation";
import { saveProfile } from "../../actions";
import { CityInput, Row, SourcePicker } from "@/components/client";
import { RADII } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { one } from "@/lib/db";
import type { Profile } from "@/lib/types";
export const maxDuration = 120;
export const metadata = { title: "Profile" };
export default async function Page() {
  const u = await requireUser();
  const p = await one<Profile>("select * from profiles where user_id=$1", [u.id]);
  if (!p) redirect("/app/start");
  return (
    <div className="rows">
      <h1>{u.name}</h1><p className="meta">{p.ai.headline}</p>
      <Row title="Resume or LinkedIn" hint="A new file replaces your role, experience and achievements." value="Read and not stored" action={saveProfile}><SourcePicker /></Row>
      <Row title="Field" value={p.field} action={saveProfile}><label className="hide" htmlFor="field">Field</label><input id="field" name="field" required maxLength={120} defaultValue={p.field} /></Row>
      <Row title="Role" value={p.role || "Not found in your file"} action={saveProfile}><label className="hide" htmlFor="role">Role</label><input id="role" name="role" required maxLength={160} defaultValue={p.role} /></Row>
      <Row title="Experience" value={`${p.years} ${p.years === 1 ? "year" : "years"}`} action={saveProfile}><label htmlFor="years">Years</label><input id="years" name="years" type="number" min={0} max={70} required defaultValue={p.years} /></Row>
      <Row title="Achievements" hint="Your emails use only these. Fix anything that's wrong." value={<ul>{p.ai.facts.map((f) => <li key={f}>{f}</li>)}</ul>} action={saveProfile}>
        <label htmlFor="highlights">One per line</label><textarea id="highlights" name="highlights" rows={8} maxLength={12000} defaultValue={p.highlights} /></Row>
      <Row title="Link" hint="Added to your emails." value={p.link || "None"} action={saveProfile}><label className="hide" htmlFor="plink">Link</label><input id="plink" name="link" type="url" maxLength={300} defaultValue={p.link} placeholder="https://" /></Row>
      <Row title="Location" value={<>{[p.in_person && `Within ${p.radius_mi} miles of ${p.city}`, p.remote && "Remote"].filter(Boolean).join(", and ")}</>} action={saveProfile}>
        <input type="hidden" name="where" value="1" />
        <label htmlFor="city">City</label><CityInput id="city" defaultValue={p.city} />
        <label htmlFor="radius">Within</label><select id="radius" name="radius" defaultValue={p.radius_mi}>{RADII.map((r) => <option key={r} value={r}>{r} miles</option>)}</select>
        <div className="checks"><label className="check"><input type="checkbox" name="in_person" defaultChecked={p.in_person} /> In person</label><label className="check"><input type="checkbox" name="remote" defaultChecked={p.remote} /> Remote</label></div>
      </Row>
    </div>
  );
}
