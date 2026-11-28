import mongoose from "mongoose";
import Author from "./models/Author.js";
import Book from "./models/Book.js";

const mongoUri =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";

try {
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([Author.init(), Book.init()]);

  await Book.deleteMany({});
  await Author.deleteMany({});

  const [austen, orwell, tolkien, hawking] = await Author.insertMany([
    { name: "Jane Austen", born: 1775 },
    { name: "George Orwell", born: 1903 },
    { name: "J.R.R. Tolkien", born: 1892 },
    { name: "Stephen Hawking", born: 1942 },
  ]);

  const books = await Book.insertMany([
    {
      title: "Pride and Prejudice",
      author: austen._id,
      year: 1813,
      genre: "fiction",
      read: true,
      rating: 5,
      tags: ["classic", "romance"],
    },
    {
      title: "Emma",
      author: austen._id,
      year: 1815,
      genre: "fiction",
    },
    {
      title: "1984",
      author: orwell._id,
      year: 1949,
      genre: "fiction",
      read: true,
      rating: 5,
      tags: ["dystopia"],
    },
    {
      title: "Animal Farm",
      author: orwell._id,
      year: 1945,
      genre: "fiction",
    },
    {
      title: "The Hobbit",
      author: tolkien._id,
      year: 1937,
      genre: "fantasy",
      read: true,
      rating: 4,
      tags: ["adventure", "classic"],
    },
    {
      title: "The Fellowship of the Ring",
      author: tolkien._id,
      year: 1954,
      genre: "fantasy",
    },
    {
      title: "A Brief History of Time",
      author: hawking._id,
      year: 1988,
      genre: "science",
    },
    {
      title: "The Universe in a Nutshell",
      author: hawking._id,
      year: 2001,
      genre: "science",
    },
  ]);

  console.log(`Seed complete: 4 authors and ${books.length} books.`);
} catch (error) {
  console.error(`Seed failed: ${error.message}`);
  process.exitCode = 1;

//even if we got an error or we complete truly it close mongodb connection  
} finally {
  await mongoose.disconnect();
}