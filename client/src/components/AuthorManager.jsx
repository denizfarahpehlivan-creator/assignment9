import { useState } from "react";
import { createAuthor, deleteAuthor } from "../api/authors.js";

export default function AuthorManager({ authors, onAdd, onDelete }) {
  const [name, setName] = useState("");
  const [born, setBorn] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function handleAdd(event) {
    event.preventDefault();
    setError(null);
    setBusy(true);

    try {
      const data = { name: name.trim() };

      if (born !== "") {
        data.born = Number(born);
      }

      const author = await createAuthor(data);
      onAdd(author);
      setName("");
      setBorn("");
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(author) {
    if (!window.confirm(`Delete ${author.name}?`)) return;

    setError(null);
    setBusy(true);

    try {
      await deleteAuthor(author.id);
      onDelete(author.id);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <h2>Manage Authors</h2>

      <form className="book-form" onSubmit={handleAdd}>
        <input
          aria-label="Author name"
          placeholder="Author name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
        <input
          type="number"
          aria-label="Birth year"
          placeholder="Birth year (optional)"
          value={born}
          onChange={(event) => setBorn(event.target.value)}
        />
        <button type="submit" disabled={busy}>Add Author</button>
      </form>

      {error && (
        <div className="error" role="alert">
          <p>{error.message}</p>
          {error.details?.length > 0 && (
            <ul>
              {error.details.map((detail) => <li key={detail}>{detail}</li>)}
            </ul>
          )}
        </div>
      )}

      <ul>
        {authors.map((author) => (
          <li key={author.id}>
            {author.name}{" "}
            <button
              type="button"
              className="delete"
              aria-label={`Delete ${author.name}`}
              disabled={busy}
              onClick={() => handleDelete(author)}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}