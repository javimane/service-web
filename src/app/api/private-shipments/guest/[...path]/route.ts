import { NextRequest, NextResponse } from "next/server";

const ALLOWED_PATHS = new Set(["access", "open", "rider-selfie", "loaded", "incident"]);

function buildTargetUrl(path: string): string {
  const base = (
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.API_BASE_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");
  return `${base}/api/private-shipments/guest/${path}`;
}

function secureHeaders(): Record<string, string> {
  return {
    "Cache-Control": "private, no-store, no-cache, must-revalidate",
    "Pragma": "no-cache",
    "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": "noindex, nofollow",
  };
}

async function proxyGuestRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const segment = path?.join("/") ?? "";
  if (!ALLOWED_PATHS.has(segment)) {
    return NextResponse.json(
      { message: "Ruta inválida." },
      { status: 404, headers: secureHeaders() },
    );
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  const guestToken = req.headers.get("x-guest-token");
  const guestSession = req.headers.get("x-guest-session");
  if (guestToken) headers["x-guest-token"] = guestToken;
  if (guestSession) headers["x-guest-session"] = guestSession;

  let body: string | undefined;
  if (req.method === "POST") {
    headers["Content-Type"] = "application/json";
    body = await req.text();
  }

  try {
    const upstream = await fetch(buildTargetUrl(segment), {
      method: req.method,
      headers,
      body,
      cache: "no-store",
    });
    const text = await upstream.text();
    return new NextResponse(text, {
      status: upstream.status,
      headers: {
        ...secureHeaders(),
        "Content-Type": upstream.headers.get("content-type") || "application/json",
      },
    });
  } catch {
    return NextResponse.json(
      { message: "No pudimos conectar con Sercio. Intentá de nuevo en unos segundos." },
      { status: 502, headers: secureHeaders() },
    );
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  return proxyGuestRequest(req, context);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  return proxyGuestRequest(req, context);
}
