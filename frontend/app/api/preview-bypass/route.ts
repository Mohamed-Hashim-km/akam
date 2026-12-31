import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const LAUNCH_TARGET_MS = new Date("2027-01-01T00:00:00+05:30").getTime();
const BYPASS_EMAIL = "developer.megamind@gmail.com";
const BYPASS_COOKIE = "akam_launch_bypass";
const SERVER_URL = (process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:3000").replace(
  /\/$/,
  "",
);

function isHttpsRequest(request: NextRequest): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return request.nextUrl.protocol === "https:";
}

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();

  if (!token) {
    return NextResponse.json({ bypassed: false }, { status: 401 });
  }

  try {
    const res = await fetch(`${SERVER_URL}/api/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      return NextResponse.json({ bypassed: false }, { status: 401 });
    }

    const user = await res.json();
    const email = String(user?.email || "").trim().toLowerCase();

    if (email !== BYPASS_EMAIL) {
      const response = NextResponse.json({ bypassed: false }, { status: 403 });
      response.cookies.set(BYPASS_COOKIE, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: isHttpsRequest(request),
        path: "/",
        maxAge: 0,
      });
      return response;
    }

    const maxAge = Math.max(0, Math.floor((LAUNCH_TARGET_MS - Date.now()) / 1000));
    const response = NextResponse.json({ bypassed: true });
    response.headers.set("Cache-Control", "no-store");
    if (maxAge > 0) {
      response.cookies.set(BYPASS_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: isHttpsRequest(request),
        path: "/",
        maxAge,
      });
    }
    return response;
  } catch {
    return NextResponse.json({ bypassed: false }, { status: 502 });
  }
}

export async function DELETE(request: NextRequest) {
  const response = NextResponse.json({ cleared: true });
  response.headers.set("Cache-Control", "no-store");
  response.cookies.set(BYPASS_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: 0,
  });
  return response;
}
