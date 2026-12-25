// Front-end-only preview: sample data, kept in this browser. The real app lives in ../src.
{
const KEY = "panelwise-preview-1";
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const P = {
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3", pin: "M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  doc: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6", lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", list: "M4 6l1.5 1.5L8 5M4 12.5L5.5 14 8 11.5M4 19l1.5 1.5L8 18M12 6.5h8M12 13h8M12 19.5h8",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20.5c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5", gear: "M4 7h10M18 7h2M4 17h2M10 17h10M16 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM8 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  pass: "M6 6l12 12M18 6L6 18", back: "M11 6l-6 6 6 6M5 12h14",
};
const icon = (n) => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const ring = (n) => { const c = 2 * Math.PI * 21; return `<div class="ring" role="img" aria-label="${n}% match"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><circle cx="24" cy="24" r="21" class="on" stroke-dasharray="${(c * n) / 100} ${c}"/></svg><span><b>${n}%</b>match</span></div>`; };

// days: until the deadline. miles: null means online.
const ROLES = [
  { id: "awards", name: "Practice Excellence Awards", kind: "Award", org: "Practice Excellence Society", miles: null, days: 24, score: 95, what: "Judges score award entries and leave short written feedback." },
  { id: "competition", name: "City Open Competition", kind: "Competition", org: "City Open Foundation", miles: 4, days: 38, score: 91, what: "Judges meet finalists in person and choose the winners." },
  { id: "journal", name: "Applied Review Letters", kind: "Journal review", org: "Applied Review Press", miles: null, days: null, score: 88, what: "Reviewers read two or three submissions a year and recommend a decision." },
  { id: "students", name: "Young Talent Showcase", kind: "Student contest", org: "Young Talent Network", miles: 12, days: 5, score: 84, what: "Judges talk with students about their projects and score them." },
  { id: "grants", name: "Community Grants Panel", kind: "Grant panel", org: "Community Grants Trust", miles: null, days: 51, score: 82, what: "Panel members rate funding applications before a group call." },
  { id: "symposium", name: "Regional Symposium", kind: "Conference review", org: "Regional Symposium Committee", miles: 41, days: 16, score: 79, what: "Reviewers score talk proposals for the main programme." },
];
const STATUS = { new: "New", passed: "Passed", drafted: "Drafted", sent: "Sent", replied: "Replied", accepted: "Accepted", judged: "Judged", declined: "Declined" };
const NEXT = { sent: ["replied", "accepted", "declined"], replied: ["accepted", "declined"], accepted: ["judged", "declined"], declined: ["replied"], judged: ["accepted"] };
const BEFORE = ["new", "drafted", "passed"];
const RADII = [10, 25, 50, 100, 250, 500];
const fresh = () => ({ ready: false, from: "resume", file: "", name: "", field: "", role: "Your current role", years: 8, link: "", city: "", radius: 50, inPerson: true, remote: true,
  facts: ["Sample achievement: led a team project", "Sample achievement: won an industry award"], pro: false, view: "all", r: {} });
let s = fresh();
try { s = { ...s, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
let step = -1, timer = 0, editing = "", error = "";

const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
const date = (d, year = true) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(year && { year: "numeric" }) });
const st = (id) => (s.r[id] ??= { status: "new", subject: "", body: "", files: [] });
const place = (o) => (o.miles === null ? "Online" : `${s.city.split(",")[0] || "Your city"}, ${o.miles} mi away`);
const inField = () => s.field.toLowerCase() || "your field";
const reasons = (o) => [`Entries are in ${inField()}, your own field`, `Your ${s.years} years meet what they ask of judges`];
const tint = (o) => o.kind.toLowerCase().split(" ")[0];
const email = (o) => `${o.id}@example.org`;
const fits = () => ROLES.filter((o) => !BEFORE.includes(st(o.id).status) || (o.miles === null ? s.remote : s.inPerson && o.miles <= s.radius));
const draft = (o) => ({ subject: `Volunteering to judge: ${o.name}`, body: `Hello,\n\nI saw that ${o.name} is looking for judges, and I would be glad to help. I work in ${inField()} and have ${s.years} years of experience.\n\nA little about my background:\n${s.facts.map((f) => "- " + f).join("\n")}\n\nI can review entries on your schedule and give clear written feedback. I am happy to send my CV. What would the next step be?\n\nKind regards,\n${s.name}` });

const LOGO = `<a href="#home" class="logo"><span aria-hidden="true">P</span>Panelwise</a>`;
const NOTICE = `<p class="notice">Judging is one of several O-1A criteria, and you need proof that you took part, not only an invitation. Artists usually apply for the O-1B, which has different criteria. Panelwise isn't a law firm and this isn't legal advice. Check each role with your immigration lawyer.</p>`;
const cities = `<datalist id="cities">${["New York City, NY, USA", "San Francisco, CA, USA", "Los Angeles, CA, USA", "Boston, MA, USA", "Chicago, IL, USA", "Austin, TX, USA", "Seattle, WA, USA", "Miami, FL, USA", "London, GB", "Toronto, CA", "Bengaluru, IN"].map((c) => `<option value="${c}">`).join("")}</datalist>`;
const cityInput = `<input id="city" data-k="city" list="cities" autocomplete="off" maxlength="120" placeholder="Your city" value="@">${cities}`;
const city = () => cityInput.replace("@", () => esc(s.city));
const radius = (pre = "") => `<select id="radius" data-k="radius">${RADII.map((r) => `<option value="${r}" ${r === s.radius ? "selected" : ""}>${pre}${r} miles</option>`).join("")}</select>`;
const box = (k, label) => `<input type="checkbox" id="${k}" data-k="${k}" ${s[k] ? "checked" : ""}>${label}`;
const source = () => `<div class="switch" role="radiogroup" aria-label="Start with">${[["resume", "Resume"], ["linkedin", "LinkedIn"]].map(([k, l]) => `<label><input type="radio" id="from-${k}" name="from" data-from="${k}" ${s.from === k ? "checked" : ""}><span>${l}</span></label>`).join("")}</div>
  ${s.from === "linkedin" ? `<label for="link">LinkedIn address</label><input id="link" data-k="link" type="url" placeholder="https://www.linkedin.com/in/you" value="${esc(s.link)}"><p class="small">LinkedIn doesn't let apps read your profile from its address. On your profile, choose <b>More</b> or <b>Resources</b>, then <b>Save to PDF</b>, and add that file here.</p>` : ""}
  <label class="drop"><input type="file" id="cv" accept="application/pdf"><b>${esc(s.file) || (s.from === "resume" ? "Choose your resume" : "Choose your LinkedIn PDF")}</b><span>${s.file ? "Choose a different file" : "Optional here. This preview doesn't read or upload it."}</span></label>`;

const home = () => `<div class="site"><header class="top">${LOGO}<nav><a class="button" href="${s.ready ? "#matches" : "#start"}">${s.ready ? "Open my matches" : "Get started"}</a></nav></header>
<main class="home"><section class="hero"><h1>Get invited to judge.</h1><p class="lede">Whatever your field, find the awards, competitions, journals and panels that need judges like you. Apply or email them, and keep the proof for your O-1.</p>
<form class="bar" data-go="start"><div>${icon("search")}<label class="hide" for="field">Your field</label><input id="field" data-k="field" maxlength="120" placeholder="Your field" value="${esc(s.field)}"></div><div>${icon("pin")}<label class="hide" for="city">Your city</label>${city()}</div><button class="primary">Find roles</button></form>
<p class="small">Start with your resume or LinkedIn. Your first 3 matches are free.</p></section>
<section class="stage" aria-label="Example of a match and its email"><div class="match"><div class="tint student"><div class="match-top"><p class="chips"><span class="chip">Student contest</span></p>${ring(94)}</div><h2>Young Scientists Prize</h2><p class="where">${icon("pin")}Brooklyn, 4 mi away</p><p class="why">Entries are in biology, your own field</p></div><div class="match-foot"><p><b>Example organizer</b><span>${date(day(24), false)} · 24 days left</span></p></div></div>
<div class="letter"><div class="mail-row"><span>To</span><p>judges@example.org</p></div><div class="mail-row"><span>Subject</span><p>Volunteering to judge</p></div><p>Hello,</p><p>I lead a biology lab in New York and would be glad to judge this year. I have reviewed research for eight years and can give clear written feedback.</p><p>What would the next step be?</p></div><p class="small">An example, not a real event</p></section>
<section class="fields"><h2>For any field</h2><ul>${["Science", "Medicine", "Business", "Technology", "Education", "Sport", "Design", "Film", "Music", "Food"].map((f) => `<li><a href="#start" data-field="${f}">${f}</a></li>`).join("")}</ul></section>
<section class="points"><div><h2>Checked at the source</h2><p>We open every page and show you the line that asks for judges. Closed calls and pay-to-judge offers are left out.</p></div><div><h2>Sent by you</h2><p>We draft the email from your background. You edit it, and nothing goes out until you send it.</p></div><div><h2>Ready for your lawyer</h2><p>Track each reply, and keep invitations and thank-you letters beside the role.</p></div></section>${NOTICE}</main></div>`;

const start = () => `<div class="start"><h1>Start with your background</h1><form data-go="search">${source()}
<label for="name">Your name</label><input id="name" data-k="name" maxlength="80" autocomplete="name" value="${esc(s.name)}"><label for="field">Field</label><input id="field" data-k="field" maxlength="120" placeholder="Biology, finance, coaching, design" value="${esc(s.field)}">
<div class="pair"><div><label for="city">City</label>${city()}</div><div><label for="radius">Within</label>${radius()}</div></div>
<div class="checks"><label class="check">${box("inPerson", " In person")}</label><label class="check">${box("remote", " Remote")}</label></div><button class="primary wide">Find my judging roles</button>${err()}</form></div>`;
const err = () => (error ? `<p class="form-error" role="alert">${esc(error)}</p>` : "");

const card = (o) => { const x = st(o.id), off = x.status === "passed"; return `<li class="match"><div class="tint ${tint(o)}"><div class="match-top"><p class="chips"><span class="chip">${o.kind}</span>${x.status === "drafted" ? `<span class="chip dark">Draft ready</span>` : ""}</p>${ring(o.score)}</div>
<h2><a href="#role-${o.id}">${o.name}</a></h2><p class="where">${icon("pin")}${esc(place(o))}</p><p class="why">${esc(reasons(o)[0])}</p>
<div class="strip"><button data-act="${off ? "restore" : "pass"}" data-id="${o.id}" aria-label="${off ? "Restore" : "Pass on"} ${o.name}">${icon(off ? "back" : "pass")}${off ? "Restore" : "Pass"}</button><a href="#role-${o.id}" aria-label="Details for ${o.name}">${icon("doc")}Details</a></div></div>
<div class="match-foot"><p><b>${o.org}</b><span class="${o.days !== null && o.days <= 7 ? "soon" : ""}">${o.days === null ? "No deadline stated" : `${date(day(o.days), false)} · ${o.days} days left`}</span></p>${off ? "" : `<div class="buttons"><a class="button primary" href="#role-${o.id}" aria-label="Email ${o.name}">Email</a></div>`}</div></li>`; };

const matches = () => {
  const all = fits().filter((o) => BEFORE.includes(st(o.id).status));
  const free = s.pro ? all : all.filter((o) => st(o.id).status !== "new" || fits().indexOf(o) < 3);
  const locked = all.length - free.length, live = free.filter((o) => st(o.id).status !== "passed");
  const views = [["all", "All", live], ["near", "Near you", live.filter((o) => o.miles !== null)], ["remote", "Remote", live.filter((o) => o.miles === null)], ["passed", "Passed", free.filter((o) => st(o.id).status === "passed")]];
  const shown = views.find((v) => v[0] === s.view)[2], busy = step >= 0;
  return `<h1>Matches</h1><form class="search" data-go="search"><div class="bar"><div>${icon("search")}<label class="hide" for="field">Field</label><input id="field" data-k="field" maxlength="120" value="${esc(s.field)}"></div><div>${icon("pin")}<label class="hide" for="city">City</label>${city()}</div><button class="primary" ${busy ? "disabled" : ""}>${busy ? "Searching" : "Search"}</button></div>
<div class="options"><label class="hide" for="radius">Distance</label>${radius("Within ")}<label class="toggle">${box("inPerson", "<span>In person</span>")}</label><label class="toggle">${box("remote", "<span>Remote</span>")}</label></div>${err()}</form>
${busy ? `<section class="progress" aria-live="polite"><h2>${step ? `Reading each page: ${step} of 8` : "Searching the web for judging roles"}</h2><progress max="8" value="${step}" aria-label="Search progress"></progress><p>We drop closed calls, pay-to-judge offers and anything we can't confirm.</p></section><div class="grid" aria-hidden="true">${`<div class="match ghost"><div class="tint other"></div><div class="match-foot"></div></div>`.repeat(3)}</div>`
  : `<div class="pills" role="group" aria-label="Show">${views.map(([k, l, a]) => (k !== "passed" || a.length || s.view === k ? `<button data-view="${k}" aria-pressed="${s.view === k}">${l} <span>${a.length}</span></button>` : "")).join("")}</div>
<ul class="grid">${shown.map(card).join("")}</ul>${shown.length ? "" : `<p class="none">Nothing here. Try a wider distance or turn on remote.</p>`}
${locked && s.view === "all" ? `<section class="more">${icon("lock")}<div><h2>${locked} more ${locked === 1 ? "match" : "matches"} for you</h2><p>Upgrade to see every match and search up to 10 times a day.</p></div><button class="primary" data-act="upgrade">Upgrade</button></section>` : ""}`}${NOTICE}`;
};

const role = (o) => {
  const x = st(o.id), before = BEFORE.includes(x.status);
  const side = x.status === "passed" ? `<h2>You passed on this</h2><button data-act="restore" data-id="${o.id}">Restore</button>`
    : x.status === "new" ? `<h2>Email them</h2><p>We'll draft an email from your profile. You can change anything before it goes.</p><button class="primary" data-act="draft" data-id="${o.id}">Draft my email</button>`
    : x.status === "drafted" ? `<h2>Your email</h2><div class="mail"><div class="mail-row"><span>To</span><p>${email(o)}</p></div><div class="mail-row"><label for="subject">Subject</label><input id="subject" data-mail="subject" data-id="${o.id}" maxlength="200" value="${esc(x.subject)}"></div><label class="hide" for="body">Message</label><textarea id="body" data-mail="body" data-id="${o.id}" rows="16" maxlength="8000">${esc(x.body)}</textarea>
<div class="actions"><button class="primary" data-act="send" data-id="${o.id}">Send from my Gmail</button><button data-act="copy" data-id="${o.id}">Copy email</button></div></div><button class="plain" data-act="redraft" data-id="${o.id}">Write a new draft</button>`
    : `<h2>${STATUS[x.status]}</h2><p>Marked as sent ${date(new Date(x.sent))}.${x.status === "sent" ? ` Follow up on ${date(new Date(x.sent + 7 * 864e5))} if you haven't heard back.` : ""}</p><div class="actions">${NEXT[x.status].map((n) => `<button data-act="to" data-to="${n}" data-id="${o.id}">Mark as ${STATUS[n].toLowerCase()}</button>`).join("")}</div>
<details><summary>Read the email</summary><p><strong>${esc(x.subject)}</strong></p><p class="pre">${esc(x.body)}</p></details><h3>Proof</h3><p>Save the invitation, then something showing you did the judging, such as a thank-you letter.</p>
<ul class="files">${x.files.map((f, i) => `<li><span>${esc(f.name)} <span class="small">${esc(f.kind)}</span></span><button class="plain" data-act="unfile" data-i="${i}" data-id="${o.id}">Delete</button></li>`).join("")}</ul>
<label for="kind">Type</label><select id="kind">${["Invitation", "Confirmation", "Thank-you letter", "Certificate", "Other"].map((k) => `<option>${k}</option>`).join("")}</select><label for="file">File (PDF, PNG or JPG)</label><input id="file" type="file" accept=".pdf,.png,.jpg,.jpeg" data-id="${o.id}"><p class="small">The preview only remembers the file's name.</p>`;
  return `<p><a href="${before ? "#matches" : "#tracker"}" class="back">${icon("back")}${before ? "Matches" : "Tracker"}</a></p><div class="role-head">${ring(o.score)}<div><h1>${o.name}</h1><p class="meta">${o.kind} · ${o.org} <span class="badge ${x.status}">${STATUS[x.status]}</span></p></div></div>
<div class="split"><section class="card tint ${tint(o)}"><h2>The role</h2><p>${o.what}</p><blockquote>${o.name} is looking for experienced judges.</blockquote><dl><dt>Where</dt><dd>${esc(place(o))}</dd><dt>Deadline</dt><dd>${o.days === null ? "Not stated" : date(day(o.days))}</dd><dt>Contact</dt><dd>${email(o)}</dd><dt>Source</dt><dd>Sample data, no real page</dd></dl><h3>Why it fits you</h3><ul>${reasons(o).map((r) => `<li>${esc(r)}</li>`).join("")}</ul></section><section class="card">${side}</section></div>`;
};

const tracker = () => {
  const rows = ROLES.filter((o) => !BEFORE.includes(st(o.id).status)), n = (k) => rows.filter((o) => st(o.id).status === k).length;
  return `<h1>Tracker</h1>${!rows.length ? `<section class="empty"><h2>No emails sent yet</h2><p>Roles move here once you've written to the organizer.</p><a class="button primary" href="#matches">See my matches</a></section>` : `<p>${rows.length} contacted, ${n("accepted")} accepted, ${n("judged")} judged.</p>
<div class="table"><table><thead><tr><th>Role</th><th>Status</th><th>Sent</th><th>Follow up</th><th>Proof</th></tr></thead><tbody>${rows.map((o) => { const x = st(o.id); return `<tr><td><a href="#role-${o.id}">${o.name}</a><br><span class="small">${o.kind}</span></td><td><span class="badge ${x.status}">${STATUS[x.status]}</span></td><td data-label="Sent">${date(new Date(x.sent))}</td><td data-label="Follow up">${x.status === "sent" ? date(new Date(x.sent + 7 * 864e5)) : ""}</td><td data-label="Proof">${x.files.length || "None yet"}</td></tr>`; }).join("")}</tbody></table></div>`}`;
};

const row = (k, title, hint, value, inputs) => `<div class="row"><div><h3>${title}</h3>${hint ? `<p>${hint}</p>` : ""}</div><div class="value">${editing === k ? `${inputs}<div class="actions"><button class="primary" data-edit="">Done</button></div>` : value}</div>${editing === k ? "" : `<button class="edit" data-edit="${k}" aria-label="Edit ${title.toLowerCase()}">Edit</button>`}</div>`;
const text = (k, label) => `<label class="hide" for="${k}">${label}</label><input id="${k}" data-k="${k}" maxlength="160" value="${esc(s[k])}">`;
const profile = () => `<div class="rows"><h1>${esc(s.name)}</h1><p class="meta">${esc(s.field)}</p>
${row("cv", "Resume or LinkedIn", "Replace it any time.", esc(s.file) || "None added", source())}${row("field", "Field", "", esc(s.field), text("field", "Field"))}${row("role", "Role", "", esc(s.role), text("role", "Role"))}
${row("years", "Experience", "", `${esc(s.years)} years`, `<label for="years">Years</label><input id="years" data-k="years" type="number" min="0" max="70" value="${esc(s.years)}">`)}
${row("facts", "Achievements", "Your emails use only these.", `<ul>${s.facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>`, `<label for="facts">One per line</label><textarea id="facts" data-k="facts" rows="6">${esc(s.facts.join("\n"))}</textarea>`)}
${row("where", "Location", "", esc([s.inPerson && `Within ${s.radius} miles of ${s.city}`, s.remote && "Remote"].filter(Boolean).join(", and ") || "None chosen"), `<label for="city">City</label>${city()}<label for="radius">Within</label>${radius()}<div class="checks"><label class="check">${box("inPerson", " In person")}</label><label class="check">${box("remote", " Remote")}</label></div>`)}</div>`;
const account = () => `<div class="rows"><h1>Settings</h1><section class="block"><h2>Gmail</h2><p>In the real app you connect Gmail here, so approved emails go from your own address. We ask only for permission to send, not to read your inbox.</p></section>
<section class="block"><h2>Plan</h2><p>${s.pro ? "You're on the paid plan: every match and up to 10 searches a day." : "You're on the free plan: your top 3 matches and 1 search a day."}</p><button class="${s.pro ? "" : "primary"}" data-act="${s.pro ? "downgrade" : "upgrade"}">${s.pro ? "Back to the free plan" : "Upgrade"}</button></section>
<section class="block"><h2>Start over</h2><p>Clears everything you typed in this preview.</p><button class="danger" data-act="reset">Clear the preview</button></section></div>`;

const shell = (on, inner) => `<div class="shell"><aside>${LOGO}<nav aria-label="Main">${[["matches", "Matches", "grid"], ["tracker", "Tracker", "list"], ["profile", "Profile", "user"], ["account", "Settings", "gear"]].map(([h, l, i]) => `<a href="#${h}" ${on === h ? `aria-current="page"` : ""}>${icon(i)}${l}</a>`).join("")}</nav><div class="who"><b>${esc(s.name) || "Preview"}</b><span>${esc(s.field)}</span></div></aside><main><p class="demo">Preview with made-up matches. No email is sent and nothing is charged.</p>${inner}</main></div>`;

const app = document.getElementById("app"), ask = document.getElementById("ask");
const page = () => location.hash.slice(1) || "home";
function draw() {
  const h = page(), o = ROLES.find((r) => "role-" + r.id === h), old = document.activeElement?.id;
  if (h === "home") app.innerHTML = home();
  else if (!s.ready) app.innerHTML = shell("", start());
  else app.innerHTML = o ? shell(BEFORE.includes(st(o.id).status) ? "matches" : "tracker", role(o)) : h === "tracker" ? shell(h, tracker()) : h === "profile" ? shell(h, profile()) : h === "account" ? shell(h, account()) : shell("matches", matches());
  if (old) document.getElementById(old)?.focus({ preventScroll: true });
  save();
}
const go = (h) => { if (page() === h) draw(); else location.hash = h; };
function confirmBox(title, body, yes, then) {
  ask.innerHTML = `<h2>${title}</h2><p>${body}</p><div class="actions"><button class="primary" id="ask-yes">${yes}</button><button id="ask-no">Cancel</button></div>`;
  document.getElementById("ask-yes").onclick = () => { ask.close(); then(); };
  document.getElementById("ask-no").onclick = () => ask.close();
  ask.showModal();
}
function search() {
  error = !s.name.trim() && !s.ready ? "Add your name, so we can sign your emails." : !s.field.trim() ? "Add your field." : !s.inPerson && !s.remote ? "Choose in person, remote or both." : s.inPerson && !s.city.trim() ? "Add your city, or turn off in person." : "";
  if (error) return draw();
  s.ready = true; s.view = "all"; step = 0; clearInterval(timer);
  timer = setInterval(() => { if (++step > 8) { clearInterval(timer); step = -1; } if (page() === "matches") draw(); }, 320);
  go("matches");
}
const ACT = {
  pass: (x) => (x.status = "passed"), restore: (x) => (x.status = x.body ? "drafted" : "new"),
  draft: (x, o) => Object.assign(x, draft(o), { status: "drafted" }),
  redraft: (x, o) => confirmBox("Replace this draft?", "Your edits will be lost.", "Replace it", () => { Object.assign(x, draft(o)); draw(); }),
  send: (x) => confirmBox("Nothing is sent here", "This is a preview, so no email goes out. You can still see what happens after sending.", "Show me", () => { x.status = "sent"; x.sent = Date.now(); draw(); scrollTo(0, 0); }),
  to: (x, o, b) => (x.status = b.dataset.to), unfile: (x, o, b) => x.files.splice(+b.dataset.i, 1),
  upgrade: () => confirmBox("Try the paid plan", "Nothing is charged in this preview. It shows you every match.", "Show every match", () => { s.pro = true; draw(); }),
  downgrade: () => (s.pro = false), reset: () => { clearInterval(timer); step = -1; s = fresh(); go("home"); },
};
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-act],[data-view],[data-edit],[data-field]"); if (!b) return;
  const d = b.dataset;
  if (d.field) { s.field = d.field; save(); return; }
  if (d.view) { s.view = d.view; return draw(); }
  if (d.edit !== undefined) { editing = d.edit; return draw(); }
  const o = ROLES.find((r) => r.id === d.id), x = o && st(o.id);
  if (d.act === "copy") {
    try { await navigator.clipboard.writeText(`${x.subject}\n\n${x.body}`); b.textContent = "Copied"; } catch { document.getElementById("body").select(); b.textContent = "Selected, now copy"; }
    return setTimeout(() => (b.textContent = "Copy email"), 2000);
  }
  ACT[d.act](x, o, b); draw();
});
document.addEventListener("input", (e) => {
  const t = e.target, { k, mail, id } = t.dataset;
  if (mail) st(id)[mail] = t.value;
  else if (k) s[k] = t.type === "checkbox" ? t.checked : k === "facts" ? t.value.split("\n").map((l) => l.trim()).filter(Boolean) : k === "radius" || k === "years" ? +t.value : t.value;
  save();
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.dataset.from) { s.from = t.dataset.from; draw(); }
  if (t.id === "cv" && t.files[0]) { s.file = t.files[0].name; draw(); }
  if (t.id === "file" && t.files[0]) { st(t.dataset.id).files.push({ name: t.files[0].name, kind: document.getElementById("kind").value }); draw(); }
  if (page() === "matches" && s.ready && ["radius", "inPerson", "remote"].includes(t.dataset.k)) draw();
});
document.addEventListener("submit", (e) => { e.preventDefault(); if (e.target.dataset.go === "start") go(s.ready ? "matches" : "start"); else search(); });
addEventListener("hashchange", () => { editing = ""; error = ""; draw(); scrollTo(0, 0); });
draw();
}
