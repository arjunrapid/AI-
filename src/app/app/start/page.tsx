import { redirect } from "next/navigation";
import { onboard } from "../../actions";
import { CityInput, Form, SourcePicker } from "@/components/client";
import { RADII } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { one } from "@/lib/db";
export const maxDuration = 300;
export const metadata = { title: "Get started" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const u = await requireUser();
  if (await one("select 1 from profiles where user_id=$1", [u.id])) redirect("/app");
  const s = await searchParams;
  const given = (k: string) => (typeof s[k] === "string" ? (s[k] as string) : "");
  return (
    <div className="start">
      <h1>Start with your background</h1>
      <Form action={onboard}>
        <SourcePicker />
        <label htmlFor="field">Field</label><input id="field" name="field" required maxLength={120} defaultValue={given("field")} placeholder="Biology, finance, coaching, design" />
        <div className="pair">
          <div><label htmlFor="city">City</label><CityInput id="city" defaultValue={given("city")} /></div>
          <div><label htmlFor="radius">Within</label><select id="radius" name="radius" defaultValue="50">{RADII.map((r) => <option key={r} value={r}>{r} miles</option>)}</select></div>
        </div>
        <input type="hidden" name="where" value="1" />
        <div className="checks"><label className="check"><input type="checkbox" name="in_person" defaultChecked /> In person</label><label className="check"><input type="checkbox" name="remote" defaultChecked /> Remote</label></div>
        <button className="primary wide">Find my judging roles</button>
      </Form>
    </div>
  );
}
