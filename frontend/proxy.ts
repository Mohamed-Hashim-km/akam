import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Launch time: January 1, 2027 at 12:00 AM IST (+05:30)
const LAUNCH_TARGET_MS = new Date("2027-01-01T00:00:00+05:30").getTime();

const STATIC_FILE_RE =
  /\.(?:png|jpe?g|webp|gif|svg|ico|css|js|map|woff2?|ttf|eot|txt|xml|json|webmanifest|mp4|webm)$/i;

export function proxy(request: NextRequest) {
  if (Date.now() >= LAUNCH_TARGET_MS) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;

  if (
    pathname === "/coming-soon" ||
    pathname.startsWith("/coming-soon/") ||
    pathname === "/editorial" ||
    pathname.startsWith("/editorial/") ||
    STATIC_FILE_RE.test(pathname)
  ) {
    return NextResponse.next();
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
