import { request } from "./request.js";

export async function getBooks(params, signal) {
  const { data, headers } = await request(`/books?${params.toString()}`, { signal });

  return {
    books: data,
    total: Number(headers.get("X-Total-Count")),
  };
}

export async function getStats() {
  const { data } = await request("/stats");
  return data;
}

export async function createBook(book) {
  const { data } = await request("/books", {
    method: "POST",
    body: JSON.stringify(book),
  });
  return data;
}

export async function updateBook(id, book) {
  const { data } = await request(`/books/${id}`, {
    method: "PUT",
    body: JSON.stringify(book),
  });
  return data;
}

export async function patchBook(id, changes) {
  const { data } = await request(`/books/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
  return data;
}

export async function deleteBook(id) {
  await request(`/books/${id}`, { method: "DELETE" });
}
