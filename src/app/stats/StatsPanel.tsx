"use client";

import { useEffect, useState } from "react";
import { SectionTitle } from "@/components/ProgressParts";
import { lockedMessage, STATS_DAYS, type StatsReport } from "@/lib/stats";

type View = { at: "loading" } | { at: "signed-out"; message?: string } | { at: "error"; message: string } | { at: "ready"; report: StatsReport };

const NOT_SET_UP = "Stats are not set up on this server yet.";

async function load(): Promise<View> {
  try {
    const res = await fetch("/api/stats", { cache: "no-store" });
    if (res.ok) return { at: "ready", report: await res.json() };
    if (res.status === 401) return { at: "signed-out" };
    return { at: "error", message: res.status === 503 ? NOT_SET_UP : "Vercel did not return the numbers. Try again in a minute." };
  } catch {
    return { at: "error", message: "No connection. Stats need the internet." };
  }
}

export function StatsPanel() {
  const [view, setView] = useState<View>({ at: "loading" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    void load().then((v) => live && setView(v));
    return () => {
      live = false;
    };
  }, []);

  const signIn = async (form: FormData) => {
    setBusy(true);
    try {
      const res = await fetch("/api/stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: form.get("password") }),
      });
      if (res.ok) setView(await load());
      else if (res.status === 429) setView({ at: "signed-out", message: lockedMessage(res.headers.get("Retry-After")) });
      else setView({ at: "signed-out", message: res.status === 401 ? "Wrong password." : NOT_SET_UP });
    } catch {
      setView({ at: "signed-out", message: "No connection. Stats need the internet." });
    }
    setBusy(false);
  };

  const signOut = async () => {
    try {
      await fetch("/api/stats", { method: "DELETE" });
      setView({ at: "signed-out" });
    } catch {
      setView({ at: "error", message: "No connection, so you are still signed in." });
    }
  };

  return (
    <main className="flex flex-col gap-7 px-4 pt-6 pb-6">
      <h1 className="text-2xl font-semibold">Stats</h1>
      {view.at === "loading" && <p className="text-zinc-400">Loading…</p>}
      {view.at === "error" && (
        <>
          <p role="alert" className="text-zinc-300">{view.message}</p>
          <button type="button" onClick={async () => setView(await load())} className="min-h-12 rounded-2xl border border-zinc-700 font-medium active:bg-zinc-900">
            Try again
          </button>
        </>
      )}
      {view.at === "signed-out" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void signIn(new FormData(e.currentTarget));
          }}
          className="flex flex-col gap-3"
        >
          <label htmlFor="stats-password" className="text-zinc-300">Password</label>
          <input
            id="stats-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="min-h-14 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-lg"
          />
          <button type="submit" disabled={busy} className="min-h-14 rounded-2xl bg-amber-500 text-lg font-semibold text-zinc-950 active:bg-amber-400 disabled:opacity-60">
            {busy ? "Checking…" : "Open stats"}
          </button>
          {view.message && <p role="alert" className="text-rose-300">{view.message}</p>}
        </form>
      )}
      {view.at === "ready" && <Report report={view.report} onSignOut={signOut} />}
    </main>
  );
}

const n = (x: number) => x.toLocaleString("en-US");
const dayLabel = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

function Report({ report, onSignOut }: { report: StatsReport; onSignOut: () => void }) {
  return (
    <>
      <div>
        <p className="text-sm text-zinc-400">Last {STATS_DAYS} days</p>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <Tile label="Page views" value={report.totals.pageviews} />
          <Tile label="Visitors" value={report.totals.visitors} />
        </div>
        <p className="mt-2 text-sm text-zinc-400">
          Vercel forgets visitors after 24 hours, so someone who returns on another day may count again.
        </p>
      </div>
      <DailyViews days={report.days} />
      <Ranking title="Top pages" rows={report.pages} empty="No page views yet." />
      <Ranking title="Referrers" rows={report.referrers} empty="No referrers yet." />
      <button type="button" onClick={onSignOut} className="min-h-12 rounded-2xl border border-zinc-700 font-medium active:bg-zinc-900">
        Sign out
      </button>
    </>
  );
}

function Tile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-zinc-800 px-4 py-3">
      <p className="text-xs uppercase tracking-wider text-zinc-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{n(value)}</p>
    </div>
  );
}

function DailyViews({ days }: { days: StatsReport["days"] }) {
  const [picked, setPicked] = useState(days.length - 1);
  if (days.length === 0) return null;
  const max = Math.max(1, ...days.map((d) => d.pageviews));
  const sel = days[Math.min(picked, days.length - 1)];
  return (
    <section>
      <SectionTitle>Page views by day</SectionTitle>
      <p className="mt-1 text-zinc-200" aria-live="polite">
        {dayLabel(sel.day)}: {n(sel.pageviews)} views, {n(sel.visitors)} visitors
      </p>
      <div className="mt-3 flex h-32 border-b border-zinc-700" role="group" aria-label="Page views by day. Pick a day to read it.">
        {days.map((d, i) => (
          <button
            key={d.day}
            type="button"
            onClick={() => setPicked(i)}
            onPointerEnter={() => setPicked(i)}
            onFocus={() => setPicked(i)}
            aria-label={`${dayLabel(d.day)}: ${n(d.pageviews)} views, ${n(d.visitors)} visitors`}
            className="flex h-full min-w-0 flex-1 items-end px-px"
          >
            <span
              className={`w-full rounded-t ${d === sel ? "bg-amber-300" : "bg-amber-500"}`}
              style={{ height: d.pageviews ? `max(3px, ${(d.pageviews / max) * 100}%)` : 0 }}
            />
          </button>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-zinc-400">
        <span>{dayLabel(days[0].day)}</span>
        <span>Busiest day: {n(Math.max(...days.map((d) => d.pageviews)))}</span>
        <span>{dayLabel(days[days.length - 1].day)}</span>
      </div>
      <details className="mt-3 text-sm">
        <summary className="min-h-11 cursor-pointer py-3 text-zinc-300">Show as a table (UTC days)</summary>
        <Table head="Day" rows={[...days].reverse().map((d) => ({ ...d, label: dayLabel(d.day) }))} />
      </details>
    </section>
  );
}

function Ranking({ title, rows, empty }: { title: string; rows: StatsReport["pages"]; empty: string }) {
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      {rows.length ? <Table head={title === "Referrers" ? "Site" : "Page"} rows={rows} /> : <p className="mt-2 text-zinc-400">{empty}</p>}
    </section>
  );
}

function Table({ head, rows }: { head: string; rows: StatsReport["pages"] }) {
  return (
    <table className="mt-2 w-full text-left text-sm">
      <thead className="text-xs text-zinc-400">
        <tr>
          <th scope="col" className="py-2 font-medium">{head}</th>
          <th scope="col" className="py-2 pl-3 text-right font-medium">Views</th>
          <th scope="col" className="py-2 pl-3 text-right font-medium">Visitors</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label} className="border-t border-zinc-800">
            <th scope="row" className="py-2 font-normal [overflow-wrap:anywhere]">{r.label}</th>
            <td className="py-2 pl-3 text-right tabular-nums">{n(r.pageviews)}</td>
            <td className="py-2 pl-3 text-right tabular-nums">{n(r.visitors)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
