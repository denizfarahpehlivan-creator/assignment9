import { request } from "./request.js";

export async function getAuthors(signal) {
  const { data } = await request("/authors", { signal });
  return data;
}