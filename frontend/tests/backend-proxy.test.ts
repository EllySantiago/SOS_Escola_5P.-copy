// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeAll, afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { apiCall } from "@/src/lib/api";

const originalFetch = globalThis.fetch;
let postHandler: typeof import("../src/app/api/backend/[...path]/route").POST;
let patchHandler: typeof import("../src/app/api/backend/[...path]/route").PATCH;
let deleteHandler: typeof import("../src/app/api/backend/[...path]/route").DELETE;

beforeAll(async () => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.test");
  ({ POST: postHandler, PATCH: patchHandler, DELETE: deleteHandler } =
    await import("../src/app/api/backend/[...path]/route"));
});

afterAll(() => {
  vi.unstubAllEnvs();
  globalThis.fetch = originalFetch;
});

beforeEach(() => {
  globalThis.fetch = vi.fn().mockResolvedValue(
    new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: {
        "content-type": "application/json",
        "set-cookie": "sessionActive=true; Path=/; HttpOnly",
      },
    }),
  );
});

describe("proxy same-origin do backend", () => {
  it("faz chamadas web pelo caminho same-origin do proxy", async () => {
    const response = await apiCall("/health");

    expect(response.success).toBe(true);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      "/api/backend/health",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("repasseia método, query, headers e body ao backend e retorna set-cookie", async () => {
    const request = new NextRequest("http://localhost/api/backend/auth/login?source=web", {
      method: "POST",
      headers: {
        authorization: "Bearer token",
        cookie: "sessionActive=true",
        "content-type": "application/json",
      },
      body: JSON.stringify({ email: "user@example.com" }),
    });

    const response = await postHandler(request, {
      params: Promise.resolve({ path: ["auth", "login"] }),
    });

    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    const [target, init] = vi.mocked(globalThis.fetch).mock.calls[0]!;
    expect(String(target)).toBe("https://api.example.test/auth/login?source=web");
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer token");
    expect(new Headers(init?.headers).get("cookie")).toBe("sessionActive=true");
    expect(new Headers(init?.headers).get("content-type")).toBe("application/json");
    expect(new TextDecoder().decode(init?.body as ArrayBuffer)).toBe(
      JSON.stringify({ email: "user@example.com" }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("sessionActive=true");
  });

  it.each([
    ["PATCH", () => patchHandler],
    ["DELETE", () => deleteHandler],
  ])("encaminha método %s", async (method, getHandler) => {
    const handler = getHandler();
    const request = new NextRequest("http://localhost/api/backend/users/7", {
      method,
      ...(method === "PATCH" ? { body: JSON.stringify({ name: "Atualizado" }) } : {}),
      headers: method === "PATCH" ? { "content-type": "application/json" } : undefined,
    });

    await handler(request, { params: Promise.resolve({ path: ["users", "7"] }) });

    expect(vi.mocked(globalThis.fetch).mock.calls[0]?.[1]?.method).toBe(method);
  });
});
