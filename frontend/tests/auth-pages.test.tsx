import type { ReactNode, AnchorHTMLAttributes } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LoginForm } from "@/src/components/login-form";
import { RegisterForm } from "@/src/components/register-form";
import LoginPage from "@/src/app/login/page";
import CadastroPage from "@/src/app/cadastro/page";
import { useAuthStore } from "@/src/store/useAuthStore";
import { toast } from "sonner";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

vi.mock("@/src/components/auth-page-shell", () => ({
  AuthPageShell: ({ children, footer }: { children: ReactNode; footer: ReactNode }) => (
    <main>{children}<footer>{footer}</footer></main>
  ),
}));

function expectFieldOrder(fields: HTMLElement[]) {
  for (let index = 0; index < fields.length - 1; index += 1) {
    expect(fields[index]!.compareDocumentPosition(fields[index + 1]!))
      .toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  }
}

function setFetchResponse(response: Response) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
}

beforeEach(() => {
  localStorage.removeItem("auth-storage");
  useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
  mocks.replace.mockReset();
  vi.mocked(toast.error).mockReset();
  vi.mocked(toast.success).mockReset();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("autenticação Web", () => {
  it("renderiza login e cadastro em rotas separadas com links entre elas", () => {
    const { unmount } = render(<LoginPage />);
    expect(screen.getByRole("heading", { name: "Entrar" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cadastre-se" })).toHaveAttribute("href", "/cadastro");
    unmount();

    render(<CadastroPage />);
    expect(screen.getByRole("heading", { name: "Cadastro" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Faça login" })).toHaveAttribute("href", "/login");
  });

  it("ordena os campos do login com o aceite legal após Senha", () => {
    render(<LoginForm />);
    expectFieldOrder([
      screen.getByLabelText("Email"),
      screen.getByLabelText("Senha"),
      screen.getByRole("checkbox", {
        name: "Li e concordo com os Termos de Uso e a Política de Privacidade",
      }),
    ]);
  });

  it("impede submissão do login sem aceitar os termos", async () => {
    setFetchResponse(new Response(JSON.stringify({ user: { role: "DENUNCIANTE" } }), { status: 200 }));
    render(<LoginForm />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "cidadao@example.com" } });
    fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "Senha123" } });
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByText("Confirme a leitura e aceite os documentos para continuar."))
      .toBeInTheDocument();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it.each([
    ["DENUNCIANTE", "/homepage-denunciante"],
    ["GESTOR", "/dashboard"],
  ])("envia login e redireciona %s para %s", async (role, destination) => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      user: { id: 8, email: "user@example.com", name: "Usuário", role },
    }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<LoginForm />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "user@example.com" } });
    fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "Senha123" } });
    fireEvent.click(screen.getByRole("checkbox", {
      name: "Li e concordo com os Termos de Uso e a Política de Privacidade",
    }));
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith(destination));
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/backend/auth/login",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        body: JSON.stringify({
          email: "user@example.com",
          password: "Senha123",
          acceptedTerms: true,
          acceptedPrivacy: true,
        }),
      }),
    );
  });

  it.each([
    [401, "Unauthorized"],
    [400, "Bad Request"],
  ])("exibe erro HTTP %s sem redirecionar", async (status, statusText) => {
    setFetchResponse(new Response(JSON.stringify({ error: statusText }), { status, statusText }));
    render(<LoginForm />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "user@example.com" } });
    fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "Senha123" } });
    fireEvent.click(screen.getByRole("checkbox", {
      name: "Li e concordo com os Termos de Uso e a Política de Privacidade",
    }));
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("ordena campos do cadastro e valida valores obrigatórios", async () => {
    render(<RegisterForm />);
    expectFieldOrder([
      screen.getByLabelText("Nome Completo"),
      screen.getByLabelText("Email"),
      screen.getByLabelText("Senha"),
      screen.getByRole("checkbox", {
        name: "Li e concordo com os Termos de Uso e a Política de Privacidade",
      }),
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Cadastrar" }));

    expect(await screen.findByText("O nome deve ter no mínimo 2 caracteres.")).toBeInTheDocument();
    expect(screen.getByText("Por favor, insira um email válido.")).toBeInTheDocument();
    expect(screen.getByText("A senha deve ter no mínimo 6 caracteres.")).toBeInTheDocument();
    expect(screen.getByText("Confirme a leitura e aceite os documentos para continuar."))
      .toBeInTheDocument();
  });
});
