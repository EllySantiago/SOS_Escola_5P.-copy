import { describe, expect, it } from "vitest";
import { BAIRROS_RECIFE as BACKEND_BAIRROS } from "../../backend/src/constants/bairros";
import { BAIRROS_RECIFE as FRONTEND_BAIRROS } from "../src/constants/bairros";
import { BAIRROS_RECIFE as MOBILE_BAIRROS } from "../../mobile/src/constants/bairros";

describe("contrato cross-platform de bairros", () => {
  it("mantém as listas iguais, únicas e em ordem alfabética", () => {
    expect(FRONTEND_BAIRROS).toEqual(BACKEND_BAIRROS);
    expect(MOBILE_BAIRROS).toEqual(BACKEND_BAIRROS);
    expect(new Set(BACKEND_BAIRROS).size).toBe(BACKEND_BAIRROS.length);

    const sortKey = (value: string) =>
      value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
    const sorted = [...BACKEND_BAIRROS].sort((a, b) =>
      sortKey(a).localeCompare(sortKey(b), "pt-BR"),
    );
    expect(BACKEND_BAIRROS).toEqual(sorted);
  });
});
