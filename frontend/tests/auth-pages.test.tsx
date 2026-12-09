import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LoginForm } from "@/src/components/login-form";
import { RegisterForm } from "@/src/components/register-form";
import LoginPage from "@/src/app/login/page";
import CadastroPage from "@/src/app/cadastro/page";
import { toast } from "sonner";

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  create: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("@/src/store/useAuthStore", () => ({
  useAuthStore: () => ({ login: mocks.login }),
}));

vi.mock("@/src/lib/api", () => ({
  usersAPI: { create: mocks.create },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

vi.mock("next/image", () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img {...props} />,
}));

vi.mock("@/src/components/auth-page-shell", () => ({
  AuthPageShell: ({ children, footer }: { children: React.ReactNode; footer: React.ReactNode }) => (
    <main>{children}<footer>{footer}</footer></main>
  ),
}));

function expectFieldOrder(labels: HTMLElement[]) {
  for (let index = 0; index < labels.length - 1; index += 1) {
    expect(labels[index]!.compareDocumentPosition(labels[index + 1]!))
      .toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  }
}

beforeEach(() => {
  mocks.login.mockReset();
  mocks.create.mockReset();
  mocks.replace.mockReset();
  vi.mocked(toast.error).mockReset();
  vi.mocked(toast.success).mockReset();
});

describe("autenticação Web", () => {
  it("apresenta login e cadastro em rotas separadas com links entre elas", () => {
    const { unmount } = render(<LoginPage />);
    expect(screen.getByRole("heading", { name: "Entrar" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cadastre-se" })).toHaveAttribute("href", "/cadastro");
    unmount();

    render(<CadastroPage />);
    expect(screen.getByRole("heading", { name: "Cadastro" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Faça login" })).toHaveAttribute("href", "/login");
  });

  it("exibe os campos de login e o aceite legal depois da senha", () => {
    render(<LoginForm />);

    expectFieldOrder([
      screen.getByLabelText("Email"),
      screen.getByLabelText("Senha"),
      screen.getByRole("checkbox", {
        name: "Li e concordo com os Termos de Uso e a Política de Privacidade",
      }),
    ]);
  });

  it("não envia o login quando o aceite legal não está marcado", async () => {
    render(<LoginForm />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "cidadao@example.com" } });
    fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "Senha123" } });
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByText("Confirme a leitura e aceite os documentos para continuar."))
      .toBeInTheDocument();
    expect(mocks.login).not.toHaveBeenCalled();
  });

  it.each([
    ["DENUNCIANTE", "/homepage-denunciante"],
    ["GESTOR", "/dashboard"],
  ])("redireciona login bem-sucedido de %s para %s", async (role, destination) => {
    mocks.login.mockResolvedValue({ success: true, role });
    render(<LoginForm />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "user@example.com" } });
    fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "Senha123" } });
    fireEvent.click(screen.getByRole("checkbox", {
      name: "Li e concordo com os Termos de Uso e a Política de Privacidade",
    }));
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith(destination));
    expect(mocks.login).toHaveBeenCalledWith("user@example.com", "Senha123", true);
  });

  it.each([
    ["401", "API Error: 401 Unauthorized"],
    ["400", "API Error: 400 Bad Request"],
  ])("exibe erro %s de autenticação sem redirecionar", async (_status, error) => {
    mocks.login.mockResolvedValue({ success: false, error });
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

  it("ordena os campos do cadastro e valida os campos obrigatórios", async () => {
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
    expect(screen.getByText("Confirme a leitura e aceite os documentos para continuar.")).toBeInTheDocument();
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
