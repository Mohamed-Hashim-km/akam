import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Launch time: January 1, 2027 at 12:00 AM IST (+05:30)
const LAUNCH_TARGET_MS = new Date("2027-01-01T00:00:00+05:30").getTime();

export function proxy(request: NextRequest) {
  if (Date.now() < LAUNCH_TARGET_MS) {
    const response = NextResponse.redirect(new URL("/coming-soon", request.url), 307);
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/",
};
