import type { AnchorHTMLAttributes, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AppSidebarGestor } from "@/src/components/app-sidebar-gestor";
import { DenunciasDataTable, type DenunciaRow } from "@/src/components/gestor-data-table";
import { UserNav } from "@/src/components/user-nav";
import PerfilPage from "@/src/app/perfil/page";
import GestoresPage from "@/src/app/(gestor)/gestores/page";
import { useAuthStore } from "@/src/store/useAuthStore";
import { useDenunciasStore } from "@/src/store/useDenunciasStore";
import { toast } from "sonner";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  me: vi.fn(),
  deleteMe: vi.fn(),
  listUsers: vi.fn(),
  createGestor: vi.fn(),
  listDenuncias: vi.fn(),
  updateDenuncia: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, refresh: vi.fn() }),
  usePathname: () => "/dashboard",
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
  Toaster: () => null,
}));

vi.mock("@/src/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/src/lib/api")>();
  return {
    ...actual,
    usersAPI: {
      ...actual.usersAPI,
      me: mocks.me,
      deleteMe: mocks.deleteMe,
      list: mocks.listUsers,
      createGestor: mocks.createGestor,
    },
    denunciasAPI: {
      ...actual.denunciasAPI,
      list: mocks.listDenuncias,
      update: mocks.updateDenuncia,
    },
  };
});

vi.mock("@/src/components/ui/sidebar", () => ({
  Sidebar: ({ children }: { children: ReactNode }) => <aside>{children}</aside>,
  SidebarContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SidebarFooter: ({ children }: { children: ReactNode }) => <footer>{children}</footer>,
  SidebarHeader: ({ children }: { children: ReactNode }) => <header>{children}</header>,
  SidebarMenu: ({ children }: { children: ReactNode }) => <nav>{children}</nav>,
  SidebarMenuItem: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

const profile = {
  id: 1,
  name: "Denunciante Teste",
  email: "denunciante@example.com",
  role: "DENUNCIANTE",
  termsAcceptedAt: null,
  privacyAcceptedAt: null,
  termsVersion: null,
  privacyVersion: null,
};

const denuncia: DenunciaRow = {
  id: 12,
  tipoDenuncia: "Buraco na Via",
  identificacao: true,
  nomeDenunciante: "Pessoa Teste",
  bairroOcorrencia: "Boa Viagem",
  descricaoOcorrencia: "Descrição da ocorrência",
  dataOcorrencia: "08/12/2026",
  protocolo: "SOS-2026-TEST0001",
  situacao: "Em Andamento",
  prioritaria: false,
  imagens: ["https://example.com/ocorrencia.jpg"],
};

function denunciaApiRecord() {
  return {
    ...denuncia,
    createdAt: "2026-12-08T12:00:00.000Z",
    updatedAt: "2026-12-08T12:00:00.000Z",
  };
}

beforeEach(() => {
  localStorage.clear();
  mocks.replace.mockReset();
  mocks.me.mockReset().mockResolvedValue({ success: true, data: profile });
  mocks.deleteMe.mockReset().mockResolvedValue({ success: true, data: { success: true } });
  mocks.listUsers.mockReset().mockResolvedValue({ success: true, data: [] });
  mocks.createGestor.mockReset();
  mocks.listDenuncias.mockReset().mockResolvedValue({
    success: true,
    data: { data: [denunciaApiRecord()], meta: { total: 1, page: 1, limit: 100 } },
  });
  mocks.updateDenuncia.mockReset().mockResolvedValue({
    success: true,
    data: { ...denunciaApiRecord(), prioritaria: true },
  });
  useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
  useDenunciasStore.setState({
    denuncias: [],
    loading: false,
    error: null,
    page: 1,
    limit: 50,
    total: undefined,
  });
});

afterEach(() => {
  cleanup();
});

describe("perfil e exclusão LGPD", () => {
  it("mostra o link para Meu Perfil e Dados (LGPD) no menu do usuário", async () => {
    useAuthStore.setState({
      user: { name: "Denunciante Teste", email: profile.email, role: "DENUNCIANTE", id: profile.id },
      isAuthenticated: true,
      isLoading: false,
    });
    render(<UserNav />);

    fireEvent.keyDown(screen.getByRole("button", { name: "Menu do usuário" }), {
      key: "Enter",
      code: "Enter",
    });

    expect(await screen.findByRole("menuitem", { name: "Meu Perfil e Dados (LGPD)" }))
      .toHaveAttribute("href", "/perfil");
  });

  it("confirma exclusão, chama DELETE /users/me, limpa sessão e redireciona", async () => {
    useAuthStore.setState({
      user: { name: profile.name, email: profile.email, role: "DENUNCIANTE", id: profile.id },
      isAuthenticated: true,
      isLoading: false,
    });
    render(<PerfilPage />);

    expect(await screen.findByText(profile.name)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Excluir Minha Conta e Meus Dados" }));
    expect(await screen.findByRole("dialog", { name: "Confirmar exclusão da conta" }))
      .toBeInTheDocument();
    const confirmation = screen.getByLabelText("Confirmação explícita");
    fireEvent.change(confirmation, { target: { value: "EXCLUIR" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmar exclusão" }));

    await waitFor(() => expect(mocks.deleteMe).toHaveBeenCalledOnce());
    await waitFor(() => expect(useAuthStore.getState().user).toBeNull());
    expect(mocks.replace).toHaveBeenCalledWith("/login");
  });
});

describe("criação e listagem de gestores", () => {
  it("cria gestor pelo modal e o apresenta na listagem atualizada", async () => {
    const gestores = [{ id: 2, name: "Gestor Atual", email: "atual@example.com", role: "GESTOR" }];
    mocks.listUsers.mockImplementation(async () => ({
      success: true,
      data: [...gestores],
    }));
    mocks.createGestor.mockImplementation(async (data: { name: string; email: string }) => {
      gestores.push({ id: 3, ...data, role: "GESTOR" });
      return { success: true, data: gestores[gestores.length - 1] };
    });
    render(<GestoresPage />);

    expect(await screen.findByText("Gestor Atual")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Criar Usuário Gestor" }));
    fireEvent.change(screen.getByLabelText("Nome Completo"), {
      target: { value: "Novo Gestor" },
    });
    fireEvent.change(screen.getByLabelText("E-mail"), {
      target: { value: "novo.gestor@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "Senha123" } });
    fireEvent.change(screen.getByLabelText("Confirmação de Senha"), {
      target: { value: "Senha123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cadastrar" }));

    expect(await screen.findByRole("dialog", { name: "Confirmar Cadastro" }))
      .toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() => expect(mocks.createGestor).toHaveBeenCalledWith({
      name: "Novo Gestor",
      email: "novo.gestor@example.com",
      password: "Senha123",
    }));
    expect(await screen.findByText("Novo Gestor")).toBeInTheDocument();
    expect(mocks.listUsers).toHaveBeenCalledWith("GESTOR");
  });
});

describe("imagens e prioridade das denúncias", () => {
  it("abre o lightbox da miniatura e fecha com Escape", async () => {
    render(<DenunciasDataTable data={[denuncia]} />);
    fireEvent.click(screen.getByRole("button", { name: "Ver" }));
    fireEvent.click(await screen.findByRole("button", { name: "Ampliar foto 1" }));

    const lightbox = await screen.findByRole("dialog", { name: "Fotos da ocorrência" });
    expect(within(lightbox).getByRole("img", { name: "Foto ampliada 1" }))
      .toHaveAttribute("src", "https://example.com/ocorrencia.jpg");
    fireEvent.keyDown(document, { key: "Escape", code: "Escape" });

    await waitFor(() => expect(
      screen.queryByRole("dialog", { name: "Fotos da ocorrência" }),
    ).not.toBeInTheDocument());
  });

  it("fecha o lightbox pelo botão de fechar", async () => {
    render(<DenunciasDataTable data={[denuncia]} />);
    fireEvent.click(screen.getByRole("button", { name: "Ver" }));
    fireEvent.click(await screen.findByRole("button", { name: "Ampliar foto 1" }));
    const lightbox = await screen.findByRole("dialog", { name: "Fotos da ocorrência" });

    fireEvent.click(within(lightbox).getByRole("button", { name: "Close" }));

    await waitFor(() => expect(
      screen.queryByRole("dialog", { name: "Fotos da ocorrência" }),
    ).not.toBeInTheDocument());
  });

  it("marca denúncia como prioritária e destaca protocolo na seção prioritária", async () => {
    useAuthStore.setState({
      user: { name: "Gestor", email: "gestor@example.com", role: "GESTOR", id: 7 },
      isAuthenticated: true,
      isLoading: false,
    });
    const { unmount } = render(
      <>
        <AppSidebarGestor />
        <DenunciasDataTable data={[denuncia]} />
      </>,
    );

    expect(await screen.findByText("Sem ocorrências prioritárias")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("button", { name: "Editar" }), {
      key: "Enter",
      code: "Enter",
    });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Marcar como prioritária" }));

    await waitFor(() => expect(mocks.updateDenuncia).toHaveBeenCalledWith(
      denuncia.id,
      { prioritaria: true },
    ));
    expect(within(screen.getByRole("complementary")).getByText(denuncia.protocolo))
      .toBeInTheDocument();
    unmount();
  });
});
