import { useEffect, useState } from "react";
import AuthorManager from "./components/AuthorManager.jsx";
import {
  getBooks,
  getStats,
  createBook,
  updateBook,
  patchBook,
  deleteBook,
} from "./api/books.js";
import { getAuthors } from "./api/authors.js";
import "./App.css";

const PAGE_SIZE = 5;

const genres = [
  ["fiction", "Fiction"],
  ["non-fiction", "Non-fiction"],
  ["science", "Science"],
  ["history", "History"],
  ["fantasy", "Fantasy"],
  ["other", "Other"],
];

const emptyForm = {
  title: "",
  author: "",
  year: "",
  genre: "fiction",
  tags: "",
};

function App() {
  const [books, setBooks] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [stats, setStats] = useState(null);

  const [form, setForm] = useState(emptyForm);
  const [editingBook, setEditingBook] = useState(null);

  const [search, setSearch] = useState("");
  const [filterGenre, setFilterGenre] = useState("");
  const [filterRead, setFilterRead] = useState("");
  const [filterAuthor, setFilterAuthor] = useState("");
  const [sort, setSort] = useState("title");
  const [sortDirection, setSortDirection] = useState("asc");

  const [page, setPage] = useState(1);
  const [totalBooks, setTotalBooks] = useState(0);
  const [listVersion, setListVersion] = useState(0);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const totalPages = Math.max(1, Math.ceil(totalBooks / PAGE_SIZE));

  async function loadStats() {
    try {
      setStats(await getStats());
    } catch (err) {
      setError(err);
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadBooks() {
      setLoading(true);

      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        page: String(page),
        sort,
        order: sortDirection,
      });

      if (search.trim()) params.set("q", search.trim());
      if (filterGenre) params.set("genre", filterGenre);
      if (filterRead) params.set("read", filterRead);
      if (filterAuthor) params.set("author", filterAuthor);

      try {
        const data = await getBooks(params, controller.signal);

        if (controller.signal.aborted) return;

        setTotalBooks(data.total);
        const lastPage = Math.max(1, Math.ceil(data.total / PAGE_SIZE));

        if (page > lastPage) {
          setPage(lastPage);
          return;
        }

        setBooks(data.books);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadBooks();
    return () => controller.abort();
  }, [search, filterGenre, filterRead, filterAuthor, sort, sortDirection, page, listVersion]);

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    getAuthors(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setAuthors(data);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err);
      });

    return () => controller.abort();
  }, []);

  function changeFilter(setValue, value) {
    setError("");
    setValue(value);
    setPage(1);
  }

  function handleFormChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function startEditing(book) {
    setError("");
    setEditingBook(book);
    setForm({
      title: book.title,
      author: book.author?.id ?? "",
      year: String(book.year),
      genre: book.genre,
      tags: (book.tags ?? []).join(", "),
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEditing() {
    setEditingBook(null);
    setForm(emptyForm);
  }
  function handleAuthorAdded(author) {
  setAuthors((previous) =>
    [...previous, author].sort((first, second) =>
      first.name.localeCompare(second.name)
    )
  );
}

function handleAuthorDeleted(id) {
  setAuthors((previous) => previous.filter((author) => author.id !== id));

  if (filterAuthor === id) {
    changeFilter(setFilterAuthor, "");
  }

  setForm((previous) =>
    previous.author === id ? { ...previous, author: "" } : previous
  );
}

  async function refreshData() {
    setListVersion((previous) => previous + 1);
    await loadStats();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    setError("");
    setSubmitting(true);

    const bookData = {
      title: form.title.trim(),
      author: form.author,
      year: Number(form.year),
      genre: form.genre,
      tags: form.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
    };

    try {
      if (editingBook) {
        const currentBook = books.find((book) => book.id === editingBook.id)
          ?? editingBook;

        await updateBook(editingBook.id, {
          ...bookData,
          read: currentBook.read,
          rating: currentBook.rating,
        });
      } else {
        await createBook(bookData);
      }

      cancelEditing();
      await refreshData();
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleRead(book) {
    setError("");

    try {
      const changes = book.read
        ? { read: false, rating: null }
        : { read: true };

      const updatedBook = await patchBook(book.id, changes);
      setEditingBook((current) => current?.id === book.id ? updatedBook : current);
      await refreshData();
    } catch (err) {
      setError(err);
    }
  }

  async function rateBook(book, rating) {
    if (!rating) return;
    setError("");

    try {
      const updatedBook = await patchBook(book.id, { rating: Number(rating) });
      setEditingBook((current) => current?.id === book.id ? updatedBook : current);
      await refreshData();
    } catch (err) {
      setError(err);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Are you sure you want to delete this book?")) return;
    setError("");

    try {
      await deleteBook(id);

      if (editingBook?.id === id) {
        cancelEditing();
      }

      await refreshData();
    } catch (err) {
      setError(err);
    }
  }

  return (
    <main className="container">
      <header className="header">
        <p className="eyebrow">YOUR PERSONAL LIBRARY</p>
        <h1>My Reading List</h1>
        <p>Keep track of the books you love.</p>
      </header>

      {stats && (
        <section className="stats-grid">
          <div className="stat-card">
            <h3>Total Books</h3>
            <p>{stats.total}</p>
          </div>
          <div className="stat-card">
            <h3>Read</h3>
            <p>{stats.read}</p>
          </div>
          <div className="stat-card">
            <h3>Unread</h3>
            <p>{stats.unread}</p>
          </div>
          <div className="stat-card">
            <h3>Average Rating</h3>
            <p>{stats.averageRating ?? "N/A"}</p>
          </div>
          <div className="stat-card">
            <h3>Books by Genre</h3>
            {Object.entries(stats.byGenre ?? {}).map(([genre, count]) => (
              <p key={genre}>{genre}: {count}</p>
            ))}
          </div>
        </section>
      )}

      <section className="panel">
        <h2>{editingBook ? "Edit Book" : "Add a New Book"}</h2>

        <form className="book-form" onSubmit={handleSubmit}>
          <input
            name="title"
            aria-label="Book title"
            placeholder="Book title"
            value={form.title}
            onChange={handleFormChange}
            required
          />

          <select
            name="author"
            aria-label="Author"
            value={form.author}
            onChange={handleFormChange}
            required
          >
            <option value="">Select an author</option>
            {authors.map((author) => (
              <option key={author.id} value={author.id}>{author.name}</option>
            ))}
          </select>

          <input
            name="year"
            type="number"
            aria-label="Publication year"
            placeholder="Publication year"
            value={form.year}
            onChange={handleFormChange}
            min="1"
            max="9999"
            required
          />

          <select
            name="genre"
            aria-label="Genre"
            value={form.genre}
            onChange={handleFormChange}
          >
            {genres.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>

          <input
            name="tags"
            aria-label="Tags"
            placeholder="Tags, comma-separated"
            value={form.tags}
            onChange={handleFormChange}
          />

          <button type="submit" disabled={submitting}>
            {submitting ? "Saving..." : editingBook ? "Save Changes" : "Add Book"}
          </button>

          {editingBook && (
            <button type="button" className="secondary" onClick={cancelEditing}>
              Cancel
            </button>
          )}
        </form>
      </section>
      <AuthorManager
        authors={authors}
        onAdd={handleAuthorAdded}
        onDelete={handleAuthorDeleted}
      />

      <section className="library">
        <div className="section-heading">
          <div>
            <h2>Your Books</h2>
            <p>{totalBooks} books found</p>
          </div>
        </div>

        <div className="filters">
          <input
            aria-label="Search by title"
            placeholder="Search by title..."
            value={search}
            onChange={(event) => changeFilter(setSearch, event.target.value)}
          />

          <select
            aria-label="Filter by genre"
            value={filterGenre}
            onChange={(event) => changeFilter(setFilterGenre, event.target.value)}
          >
            <option value="">All genres</option>
            {genres.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>

          <select
            aria-label="Filter by author"
            value={filterAuthor}
            onChange={(event) => changeFilter(setFilterAuthor, event.target.value)}
          >
            <option value="">All authors</option>
            {authors.map((author) => (
              <option key={author.id} value={author.id}>{author.name}</option>
            ))}
          </select>

          <select
            aria-label="Filter by reading status"
            value={filterRead}
            onChange={(event) => changeFilter(setFilterRead, event.target.value)}
          >
            <option value="">All statuses</option>
            <option value="true">Read</option>
            <option value="false">Unread</option>
          </select>

          <select
            aria-label="Sort books"
            value={sort}
            onChange={(event) => changeFilter(setSort, event.target.value)}
          >
            <option value="title">Sort by title</option>
            <option value="year">Sort by year</option>
            <option value="rating">Sort by rating</option>
            <option value="createdAt">Sort by date added</option>
          </select>

          <select
            aria-label="Sort direction"
            value={sortDirection}
            onChange={(event) => changeFilter(setSortDirection, event.target.value)}
          >
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
        </div>

        {error && (
          <div className="error" role="alert">
            <p>{error.message}</p>

            {error.details?.length > 0 && (
              <ul>
                {error.details.map((detail, index) => (
                  <li key={index}>{detail}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        {loading && <p>Loading books...</p>}

        {!loading && !error && books.length === 0 && (
          <p className="empty">No books found.</p>
        )}

        <div className="book-grid">
          {books.map((book) => (
            <article className="book-card" key={book.id}>
              <div className="book-top">
                <span className="genre">{book.genre}</span>
                <span className={book.read ? "status read" : "status unread"}>
                  {book.read ? "Read" : "Unread"}
                </span>
              </div>

              <h3>{book.title}</h3>
              <p className="author">by {book.author?.name ?? "Unknown author"}</p>
              <p className="details">Published: {book.year}</p>
              <p className="details">Rating: {book.rating ?? "Not rated"}</p>

              {book.tags?.length > 0 && (
                <p className="details">Tags: {book.tags.join(", ")}</p>
              )}

              <select
                aria-label={`Rate ${book.title}`}
                disabled={!book.read}
                value={book.rating ?? ""}
                onChange={(event) => rateBook(book, event.target.value)}
              >
                <option value="" disabled>
                  {book.read ? "Give a rating" : "Mark as read to rate"}
                </option>
                <option value="1">1 Star</option>
                <option value="2">2 Stars</option>
                <option value="3">3 Stars</option>
                <option value="4">4 Stars</option>
                <option value="5">5 Stars</option>
              </select>

              <div className="actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => toggleRead(book)}
                >
                  Mark as {book.read ? "Unread" : "Read"}
                </button>

                <button
                  type="button"
                  className="secondary"
                  onClick={() => startEditing(book)}
                >
                  Edit
                </button>

                <button
                  type="button"
                  className="delete"
                  onClick={() => handleDelete(book.id)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>

        <nav aria-label="Book pages">
          <button
            type="button"
            disabled={loading || page <= 1}
            onClick={() => {
              setError("");
              setPage((previous) => previous - 1);
            }}
          >
            Previous
          </button>

          <span> Page {page} of {totalPages} </span>

          <button
            type="button"
            disabled={loading || page >= totalPages}
            onClick={() => {
              setError("");
              setPage((previous) => previous + 1);
            }}
          >
            Next
          </button>
        </nav>
      </section>
    </main>
  );
}

export default App;