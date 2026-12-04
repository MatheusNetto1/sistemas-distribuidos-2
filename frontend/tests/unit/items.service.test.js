import { afterEach, describe, expect, it, vi } from "vitest";
import { createItem, listItems } from "../../src/services/items";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("services/items", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("listItems faz GET em /items/ e devolve o JSON", async () => {
    const data = [{ id: 1, name: "Notebook", description: null }];
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(data));
    vi.stubGlobal("fetch", fetchMock);

    await expect(listItems()).resolves.toEqual(data);
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/items\/$/);
  });

  it("createItem faz POST com JSON e descrição vazia vira null", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ id: 1, name: "Mouse" }, 201));
    vi.stubGlobal("fetch", fetchMock);

    await createItem({ name: "Mouse", description: "" });

    const [, options] = fetchMock.mock.calls[0];
    expect(options.method).toBe("POST");
    expect(options.headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(options.body)).toEqual({
      name: "Mouse",
      description: null,
    });
  });

  it("usa o detail da API quando for texto (409)", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse({ detail: "Já existe um item com esse nome" }, 409),
        ),
    );

    await expect(
      createItem({ name: "Mouse", description: "" }),
    ).rejects.toThrow("Já existe um item com esse nome");
  });

  it("usa a mensagem padrão quando o detail não é texto (422)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ detail: [{ msg: "x" }] }, 422)),
    );

    await expect(listItems()).rejects.toThrow("Erro ao carregar os itens.");
  });

  it("informa falha de conexão quando o fetch rejeita", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fail")));

    await expect(listItems()).rejects.toThrow(
      "Não foi possível conectar à API.",
    );
  });
});
