import type { NextRequest } from "next/server";

export const maxDuration = 60;

const backendUrl = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").trim();
const forwardedRequestHeaders = [
  "accept",
  "authorization",
  "content-type",
  "cookie",
  "x-client-platform",
  "x-csrf-protection",
];
const hopByHopHeaders = new Set([
  "connection",
  "content-encoding",
  "content-length",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

async function proxy(request: NextRequest, context: RouteContext) {
  try {
    const { path } = await context.params;
    const target = new URL(
      path.map((segment) => encodeURIComponent(segment)).join("/"),
      backendUrl.endsWith("/") ? backendUrl : `${backendUrl}/`,
    );
    target.search = new URL(request.url).search;

    const headers = new Headers();
    for (const name of forwardedRequestHeaders) {
      const value = request.headers.get(name);
      if (value !== null) headers.set(name, value);
    }

    const method = request.method.toUpperCase();
    const body = method === "GET" || method === "HEAD"
      ? undefined
      : await request.arrayBuffer();
    const upstream = await fetch(target, { method, headers, body, redirect: "manual" });

    const responseHeaders = new Headers();
    upstream.headers.forEach((value, name) => {
      if (name !== "set-cookie" && !hopByHopHeaders.has(name.toLowerCase())) {
        responseHeaders.set(name, value);
      }
    });

    const headersWithCookieAccess = upstream.headers as Headers & {
      getSetCookie?: () => string[];
    };
    const cookies = headersWithCookieAccess.getSetCookie?.() ?? (
      upstream.headers.get("set-cookie")
        ? [upstream.headers.get("set-cookie")!]
        : []
    );
    for (const cookie of cookies) responseHeaders.append("set-cookie", cookie);

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falha ao conectar com a API";
    return Response.json(
      { error: `Servidor indisponível no momento (${message}). Tente novamente em alguns segundos.` },
      { status: 502 },
    );
  }
}

export {
  proxy as DELETE,
  proxy as GET,
  proxy as HEAD,
  proxy as OPTIONS,
  proxy as PATCH,
  proxy as POST,
  proxy as PUT,
};
