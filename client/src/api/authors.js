import { request } from "./request.js";

export async function getAuthors(signal) {
  const { data } = await request("/authors", { signal });
  return data;
}
export async function createAuthor(author) {
  const { data } = await request("/authors", {
    method: "POST",
    body: JSON.stringify(author),
  });

  return data;
}

export async function deleteAuthor(id) {
  await request(`/authors/${id}`, { method: "DELETE" });
}