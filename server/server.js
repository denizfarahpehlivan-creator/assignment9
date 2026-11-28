import { validateBook } from "./validate.js";
import mongoose from "mongoose";
import Author from "./models/Author.js";
import Book from "./models/Book.js";
import {
  addBook,
  getAllBooks,
  getBookById,
  updateBook,
  patchBook,
  deleteBook,
  getStats
} from "./booksStore.js";

import express from "express";
import cors from "cors";

const app = express();

const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

// Middleware
app.use(cors({
  origin: CLIENT_ORIGIN,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type"],
  exposedHeaders: ["X-Total-Count"]
}));

app.use(express.json());

// Async error handler (works with Express 4 and 5)
const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

// GET /api/hello
app.get("/api/hello", (req, res) => {
  res.status(200).json({
    message: "Hello from Express API!"
  });
});

// GET /api/books
app.get("/api/books", async (req, res) => {
  const query = req.query;

  if (Object.values(query).some((value) => typeof value !== "string")) {
    return res.status(400).json({ error: "Query parameters must be provided once" });
  }

  const {
    genre,
    read,
    author,
    tag,
    q,
    sort = "createdAt",
    order = "asc",
    limit = "10",
    page = "1",
  } = query;

  const genres = ["fiction", "non-fiction", "science", "history", "fantasy", "other"];
  const sortFields = ["title", "year", "rating", "createdAt"];
  const pageSize = Number(limit);
  const pageNumber = Number(page);
  const offset = (pageNumber - 1) * pageSize;

  if (
    (genre !== undefined && !genres.includes(genre)) ||
    (read !== undefined && !["true", "false"].includes(read)) ||
    (author !== undefined && !mongoose.isObjectIdOrHexString(author)) ||
    (tag !== undefined && (tag.trim().length < 1 || tag.trim().length > 20)) ||
    !sortFields.includes(sort) ||
    !["asc", "desc"].includes(order) ||
    !/^\d+$/.test(limit) || pageSize < 1 || pageSize > 50 ||
    !/^\d+$/.test(page) || pageNumber < 1 || !Number.isSafeInteger(offset)
  ) {
    return res.status(400).json({ error: "Invalid book query parameter" });
  }

  const filter = {};

  if (genre !== undefined) filter.genre = genre;
  if (read !== undefined) filter.read = read === "true";
  if (author !== undefined) filter.author = author;
  if (tag !== undefined) filter.tags = tag.trim().toLowerCase();

  if (q?.trim()) {
    const text = q.trim();
    const escaped = text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.title = new RegExp(escaped, "i");
  }

  const direction = order === "asc" ? 1 : -1;

  const [books, total] = await Promise.all([
    Book.find(filter)
      .sort({ [sort]: direction, _id: 1 })
      .skip(offset)
      .limit(pageSize)
      .populate("author", "name"),
    Book.countDocuments(filter),
  ]);

  return res.set("X-Total-Count", String(total)).status(200).json(books);
});

// GET /api/books/:id
app.get("/api/books/:id", async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ error: "Invalid book ID" });
  }

  const book = await Book.findById(id).populate("author", "name");

  if (!book) {
    return res.status(404).json({ error: "Book not found" });
  }

  return res.status(200).json(book);
});

// POST /api/books
app.post("/api/books", async (req, res) => {
  const { title, author, year, genre, read, rating, tags } = req.body ?? {};
  const book = new Book({ title, author, year, genre, read, rating, tags });

  await book.validate();

  const authorExists = await Author.exists({ _id: book.author });

  if (!authorExists) {
    return res.status(400).json({ error: "Author does not exist" });
  }

  await book.save();
  await book.populate("author", "name");

  return res
    .location(`/api/books/${book.id}`)
    .status(201)
    .json(book);
});

// PUT /api/books/:id
app.put("/api/books/:id", async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ error: "Invalid book ID" });
  }

  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ error: "Request body must be an object" });
  }

  const book = await Book.findById(id);

  if (!book) {
    return res.status(404).json({ error: "Book not found" });
  }

  const {
    title,
    author,
    year,
    genre = "other",
    read = false,
    rating = null,
    tags = [],
  } = body;

  book.set({ title, author, year, genre, read, rating, tags });
  await book.validate();

  const authorExists = await Author.exists({ _id: book.author });

  if (!authorExists) {
    return res.status(400).json({ error: "Author does not exist" });
  }

  await book.save();
  await book.populate("author", "name");

  return res.status(200).json(book);
});

// PATCH /api/books/:id
app.patch("/api/books/:id", async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ error: "Invalid book ID" });
  }

  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ error: "Request body must be an object" });
  }

  const book = await Book.findById(id);

  if (!book) {
    return res.status(404).json({ error: "Book not found" });
  }

  const fields = ["title", "author", "year", "genre", "read", "rating", "tags"];

  for (const field of fields) {
    if (Object.hasOwn(body, field)) {
      book[field] = body[field];
    }
  }

  await book.validate();

  const authorExists = await Author.exists({ _id: book.author });

  if (!authorExists) {
    return res.status(400).json({ error: "Author does not exist" });
  }

  await book.save();
  await book.populate("author", "name");

  return res.status(200).json(book);
});

// DELETE /api/books/:id
app.delete("/api/books/:id", async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ error: "Invalid book ID" });
  }

  const result = await Book.deleteOne({ _id: id });

  if (result.deletedCount === 0) {
    return res.status(404).json({ error: "Book not found" });
  }

  return res.status(204).end();
});

// GET /api/stats
app.get("/api/stats", async (req, res) => {
  const books = await Book.find().select("genre read rating");

  let read = 0;
  let ratingSum = 0;
  let ratedCount = 0;
  const byGenre = {};

  for (const book of books) {
    if (book.read) {
      read += 1;
    }

    if (typeof book.rating === "number") {
      ratingSum += book.rating;
      ratedCount += 1;
    }

    byGenre[book.genre] = (byGenre[book.genre] ?? 0) + 1;
  }

  const total = books.length;

  return res.status(200).json({
    total,
    read,
    unread: total - read,
    averageRating: ratedCount === 0 ? null : ratingSum / ratedCount,
    byGenre,
  });
});

// Deliberate async error test
app.get("/api/crash", asyncHandler(async (req, res) => {
  throw new Error("Deliberate async error test");
}));

app.get("/api/authors", async (req, res) => {
  const authors = await Author.find().sort({ name: 1 });
  return res.status(200).json(authors);
});

app.get("/api/authors/:id", async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ error: "Invalid author ID" });
  }

  const author = await Author.findById(id);

  if (!author) {
    return res.status(404).json({ error: "Author not found" });
  }

  return res.status(200).json(author);
});

app.post("/api/authors", async (req, res) => {
  const { name, born } = req.body ?? {};
  const author = await Author.create({ name, born });

  return res
    .location(`/api/authors/${author.id}`)
    .status(201)
    .json(author);
});

app.patch("/api/authors/:id", async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ error: "Invalid author ID" });
  }

  const author = await Author.findById(id);

  if (!author) {
    return res.status(404).json({ error: "Author not found" });
  }

  const { name, born } = req.body ?? {};

  if (name !== undefined) author.name = name;
  if (born !== undefined) author.born = born;

  await author.save();
  return res.status(200).json(author);
});

app.delete("/api/authors/:id", async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ error: "Invalid author ID" });
  }

  const author = await Author.findById(id);

  if (!author) {
    return res.status(404).json({ error: "Author not found" });
  }

  const hasBooks = await Book.exists({ author: author._id });

  if (hasBooks) {
    return res.status(409).json({ error: "Cannot delete an author who has books" });
  }

  await author.deleteOne();
  return res.status(204).end();
});

// Unknown API routes
app.use("/api", (req, res) => {
  return res.status(404).json({
    error: "Not found"
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      error: "Invalid JSON body"
    });
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((fieldError) => fieldError.message);
    return res.status(400).json({ error: "Validation failed", details });
  }

  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: `Invalid value for ${err.path}` });
  }

  if (err.code === 11000) {
    const message = err.keyPattern?.name
      ? "An author with this name already exists"
      : "A book with this title and author already exists";

    return res.status(409).json({ error: message });
  }
  console.error(err);

  return res.status(500).json({
    error: "Something went wrong"
  });
});

try {
  await mongoose.connect(MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });

  console.log("Connected to MongoDB");

  await Promise.all([Author.init(), Book.init()]);
  console.log("MongoDB indexes are ready");

  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
} catch (error) {
  console.error(`Server startup failed: ${error.message}`);
  process.exit(1);
}


