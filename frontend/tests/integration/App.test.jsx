import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../../src/App";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// Simula a API em memória: GET lista, POST cria (sem rede real).
function mockApi(initial = []) {
  const items = [...initial];
  const fetchMock = vi.fn(async (_url, options = {}) => {
    if (options.method === "POST") {
      const body = JSON.parse(options.body);
      const created = { id: items.length + 1, ...body };
      items.push(created);
      return jsonResponse(created, 201);
    }
    return jsonResponse(items);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("App", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("mostra o carregamento e depois a lista vazia", async () => {
    mockApi();
    render(<App />);

    expect(screen.getByText("Carregando itens...")).toBeInTheDocument();
    expect(
      await screen.findByText("Nenhum item cadastrado."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Carregando itens...")).not.toBeInTheDocument();
  });

  it("exibe os itens retornados pela API", async () => {
    mockApi([{ id: 1, name: "Notebook", description: "14 polegadas" }]);
    render(<App />);

    expect(await screen.findByText("Notebook")).toBeInTheDocument();
    expect(screen.getByText("14 polegadas")).toBeInTheDocument();
  });

  it("mostra erro quando a listagem falha", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fail")));
    render(<App />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível conectar à API.",
    );
    expect(
      screen.queryByText("Nenhum item cadastrado."),
    ).not.toBeInTheDocument();
  });

  it("cadastra um item via POST e o exibe na lista", async () => {
    const fetchMock = mockApi();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Nenhum item cadastrado.");

    await user.type(screen.getByLabelText("Nome"), "Notebook");
    await user.type(screen.getByLabelText("Descrição"), "14 polegadas");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(await screen.findByText("14 polegadas")).toBeInTheDocument();
    expect(screen.getByText("Notebook")).toBeInTheDocument();
    expect(screen.getByLabelText("Nome")).toHaveValue("");
    const post = fetchMock.mock.calls.find(([, o]) => o?.method === "POST");
    expect(JSON.parse(post[1].body)).toEqual({
      name: "Notebook",
      description: "14 polegadas",
    });
  });

  it("não chama a API com nome inválido", async () => {
    const fetchMock = mockApi();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Nenhum item cadastrado.");

    await user.type(screen.getByLabelText("Nome"), "   ");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "O nome é obrigatório.",
    );
    expect(fetchMock).toHaveBeenCalledTimes(1); // só o GET inicial
  });

  it("mostra o erro do backend (409) e mantém o que foi digitado", async () => {
    const fetchMock = vi.fn(async (_url, options = {}) =>
      options.method === "POST"
        ? jsonResponse({ detail: "Já existe um item com esse nome" }, 409)
        : jsonResponse([]),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Nenhum item cadastrado.");

    await user.type(screen.getByLabelText("Nome"), "Notebook");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Já existe um item com esse nome",
    );
    expect(screen.getByLabelText("Nome")).toHaveValue("Notebook");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Adicionar" })).toBeEnabled(),
    );
  });
});
