// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { middleware } from "@/src/middleware";

describe("middleware de sessão", () => {
  it.each(["/", "/login", "/cadastro"])("permite acesso público a %s sem sessão", (path) => {
    const response = middleware(new NextRequest(`http://localhost${path}`));
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.status).toBe(200);
  });

  it.each(["/dashboard", "/gestores", "/minhas-denuncias"])(
    "redireciona %s para login sem sessão",
    (path) => {
      const response = middleware(new NextRequest(`http://localhost${path}`));
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toBe("http://localhost/login");
    },
  );
});
