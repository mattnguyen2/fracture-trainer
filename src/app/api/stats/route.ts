// The only way to the numbers on /stats. GET = report (needs the session cookie), POST = sign in,
// DELETE = sign out. The Vercel token stays in this server route.

import { getCache, ipAddress } from "@vercel/functions";
import { NextResponse, type NextRequest } from "next/server";
import { addressKey, makeLoginLimit } from "@/lib/loginLimit";
import { configProblems, fetchReport, makeSession, passwordOk, readConfig, SESSION_COOKIE, SESSION_SECONDS, sessionOk } from "@/lib/statsServer";

const reply = (body: object, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } });

const cookie = (value: string, maxAge: number) => ({
  name: SESSION_COOKIE,
  value,
  maxAge,
  path: "/api/stats",
  httpOnly: true,
  sameSite: "strict" as const,
  secure: process.env.NODE_ENV === "production",
});

const attempt = makeLoginLimit({
  get: (key) => getCache({ namespace: "ft-stats-login" }).get(key),
  set: (key, value, options) => getCache({ namespace: "ft-stats-login" }).set(key, value, options),
  delete: (key) => getCache({ namespace: "ft-stats-login" }).delete(key),
});

/** The reason goes to the server log (Vercel, Logs), not to whoever is asking. */
const notSetUp = () => {
  console.error(`stats not set up: ${configProblems(process.env).join("; ")}`);
  return reply({ error: "not-set-up" }, 503);
};

export async function GET(req: NextRequest) {
  const session = req.cookies.get(SESSION_COOKIE)?.value;
  const config = readConfig(process.env);
  if (!config) return notSetUp();
  if (!sessionOk(session, config, Date.now())) return reply({ error: "signed-out" }, 401);
  try {
    return reply(await fetchReport(config, new Date()));
  } catch (e) {
    console.error("stats:", e instanceof Error ? e.message : "failed");
    return reply({ error: "unavailable" }, 502);
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const config = readConfig(process.env);
  if (!config) return notSetUp();
  const login = await attempt(addressKey(ipAddress(req), config.token), passwordOk(body?.password, config));
  if (login.result === "locked") {
    const res = reply({ error: "locked", retryAfter: login.retryAfter }, 429);
    res.headers.set("Retry-After", String(login.retryAfter));
    return res;
  }
  if (login.result === "wrong") {
    await new Promise((r) => setTimeout(r, 500));
    return reply({ error: "wrong-password" }, 401);
  }
  const res = reply({ ok: true });
  res.cookies.set(cookie(makeSession(config, Date.now()), SESSION_SECONDS));
  return res;
}

export async function DELETE() {
  const res = reply({ ok: true });
  res.cookies.set(cookie("", 0));
  return res;
}
