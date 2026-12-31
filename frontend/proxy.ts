import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Launch time: January 1, 2027 at 12:00 AM IST (+05:30)
const COMING_SOON_ENABLED = true;
const LAUNCH_TARGET_MS = new Date("2027-01-01T00:00:00+05:30").getTime();
const BYPASS_EMAILS = new Set([
  "developer.megamind@gmail.com",
  "oconer1246@gmail.com",
  "hashimhx3@gmail.com",
  "dummy3@example.test"
]);
const BYPASS_COOKIE = "akam_launch_bypass";
const SERVER_URL = (process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:3000").replace(
  /\/$/,
  "",
);

const STATIC_FILE_RE =
  /\.(?:png|jpe?g|webp|gif|svg|ico|css|js|map|woff2?|ttf|eot|txt|xml|json|webmanifest|mp4|webm)$/i;

async function hasVerifiedBypass(token: string): Promise<boolean> {
  try {
    const res = await fetch(`${SERVER_URL}/api/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return false;
    const user = await res.json();
    return BYPASS_EMAILS.has(String(user?.email || "").trim().toLowerCase());
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  if (!COMING_SOON_ENABLED || Date.now() >= LAUNCH_TARGET_MS) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;

  if (
    pathname === "/coming-soon" ||
    pathname === "/how-it-works" || // the guide can be read before launch
    pathname.startsWith("/coming-soon/") ||
    pathname === "/editorial" ||
    pathname.startsWith("/editorial/") ||
    STATIC_FILE_RE.test(pathname)
  ) {
    return NextResponse.next();
  }

  const bypassToken = request.cookies.get(BYPASS_COOKIE)?.value;
  if (bypassToken) {
    const allowed = await hasVerifiedBypass(bypassToken);
    if (allowed) {
      return NextResponse.next();
    }
    const proto = request.headers.get("x-forwarded-proto");
    const isHttps = proto ? proto.split(",")[0].trim() === "https" : request.nextUrl.protocol === "https:";
    const response = NextResponse.redirect(new URL("/coming-soon", request.url), 307);
    response.headers.set("Cache-Control", "no-store");
    response.cookies.set(BYPASS_COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 0,
    });
    return response;
  }

  const response = NextResponse.redirect(new URL("/coming-soon", request.url), 307);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|api/|images/|svg/|\\.well-known/|favicon\\.ico$|icon\\.png$|manifest\\.webmanifest$|robots\\.txt$|sitemap\\.xml$|llms.*\\.txt$|smoothScroll\\.js$).*)",
  ],
};
