// URL da API definida no build/dev do Vite (variáveis VITE_* ficam públicas).
export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

// As rotas do backend terminam com "/" (FastAPI redireciona sem a barra).
const ITEMS_URL = `${API_URL}/items/`;

async function request(url, options, fallbackMessage) {
  let response;
  try {
    response = await fetch(url, options);
  } catch {
    throw new Error("Não foi possível conectar à API.");
  }

  if (!response.ok) {
    throw new Error(await errorMessage(response, fallbackMessage));
  }
  return response.json();
}

// 409 traz `detail` como texto; 422 traz uma lista (usamos a mensagem padrão).
async function errorMessage(response, fallbackMessage) {
  try {
    const body = await response.json();
    if (typeof body.detail === "string") return body.detail;
  } catch {
    // corpo sem JSON: usa a mensagem padrão
  }
  return fallbackMessage;
}

export function listItems() {
  return request(ITEMS_URL, undefined, "Erro ao carregar os itens.");
}

export function createItem({ name, description }) {
  return request(
    ITEMS_URL,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description: description || null }),
    },
    "Erro ao cadastrar o item.",
  );
}
