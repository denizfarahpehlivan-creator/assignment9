# Assignment 10 — Reading List

This project extends Assignment 9 with persistent storage in MongoDB. Express 5 and Mongoose manage books and authors, and the React client supports book editing, reading status, ratings, tags, author management, filtering, sorting, pagination, and collection statistics.

## Setup

Use Node.js LTS, npm, and Docker with Compose. In the repository root, start MongoDB:

```powershell
docker compose up -d
docker compose exec mongo mongosh --quiet --eval "db.runCommand({ ping: 1 })"
```

In a server terminal:

```powershell
cd server
npm.cmd ci
Copy-Item .env.example .env
npm.cmd run seed
npm.cmd start
```

Copy the example only on first setup, or if you intend to replace your local settings. The seed command replaces the contents of the configured database's books and authors collections with four authors and eight sample books. For server development with automatic restart, use `npm.cmd run dev`.

In a second terminal starting from the repository root:

```powershell
cd client
npm.cmd ci
npm.cmd run dev
```

Open [http://localhost:5173](http://localhost:5173). The client uses the default API URL below. To override it, set `VITE_API_URL` in `client/.env.local` and restart Vite. On other operating systems use `npm` in place of `npm.cmd`.

| File | Setting | Local value |
|---|---|---|
| `server/.env` | `PORT` | `3000` |
| `server/.env` | `CLIENT_ORIGIN` | `http://localhost:5173` |
| `server/.env` | `MONGODB_URI` | `mongodb://127.0.0.1:27017/readinglist` |
| `client/.env.local` | `VITE_API_URL` | `http://localhost:3000/api` |

The server connects to MongoDB and waits for the model indexes before starting Express. Compose uses `mongo:8`, binds port 27017 to localhost, and mounts the named `mongo-data` volume at `/data/db`.

## Project Structure

```text
assignment9/
├── compose.yaml
├── README.md
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   ├── server.js
│   ├── seed.js
│   └── models/
│       ├── Author.js
│       ├── Book.js
│       └── toJSON.js
└── client/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── App.css
        ├── index.css
        ├── api/
        │   ├── authors.js
        │   ├── books.js
        │   └── request.js
        └── components/
            └── AuthorManager.jsx
```

| Path | Purpose |
|---|---|
| `compose.yaml` | MongoDB service and data volume |
| `server/server.js` | Express startup, routes, CORS, and error handling |
| `server/models/Author.js`, `server/models/Book.js` | Schemas, validation, references, and indexes |
| `server/models/toJSON.js` | Shared JSON transformation |
| `server/seed.js` | Repeatable sample data setup |
| `client/src/App.jsx` | Reading list, book form, filters, and page controls |
| `client/src/components/AuthorManager.jsx` | Author creation and deletion |
| `client/src/api/` | Book and author requests and the shared request helper |

## API

| Method | Path | Behavior |
|---|---|---|
| GET | `/api/authors` | List authors by name |
| GET, PATCH, DELETE | `/api/authors/:id` | Read, update, or delete an author. Deletion returns 409 when books reference the author. |
| POST | `/api/authors` | Create an author |
| GET | `/api/books` | List books with populated authors and an `X-Total-Count` header |
| GET, PUT, PATCH, DELETE | `/api/books/:id` | Read, replace, partially update, or delete a book |
| POST | `/api/books` | Create a book and return its `Location` |
| GET | `/api/stats` | Count all, read, and unread books and summarize ratings and genres |

The list accepts `genre`, `read`, `author`, `tag`, `q`, `sort`, `order`, `page`, and `limit`. Search matches the title case-insensitively and treats regex metacharacters as literal text. Sorting supports `title`, `year`, `rating`, and `createdAt`. The API defaults to 10 items per page and the React client requests 5. Null ratings appear first in ascending order and last in descending order because MongoDB sorts null before numbers.

## HTTP test evidence

These PowerShell commands were tested against the development API on port 3001. The responses below are from the recorded test session. IDs and timestamps reflect that session and can change after running the seed.

### 1. Filtered list

```powershell
curl.exe --include "http://localhost:3001/api/books?author=6b0aa9bd0c0d48ea17107636&sort=title&limit=1&page=1"
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
X-Total-Count: 2
Content-Type: application/json; charset=utf-8
Content-Length: 259
ETag: W/"103-lcFzW7U91uN0Hd0ShT51I0i7lVo"
Date: Sat, 28 Nov 2026 13:08:05 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"title":"Emma","author":{"name":"Jane Austen","id":"6b0aa9bd0c0d48ea17107636"},"year":1815,"genre":"fiction","read":false,"rating":null,"tags":[],"createdAt":"2026-11-28T10:15:25.133Z","updatedAt":"2026-11-28T10:15:25.133Z","id":"6b0aa9bd0c0d48ea1710763b"}]
```

### 2. Book with populated author

```powershell
curl.exe --include "http://localhost:3001/api/books/6b0aa9bd0c0d48ea1710763a"
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 287
ETag: W/"11f-2N9uBvjopiokpyi1FDwImfqLwsU"
Date: Sat, 28 Nov 2026 11:42:28 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Pride and Prejudice","author":{"name":"Jane Austen","id":"6b0aa9bd0c0d48ea17107636"},"year":1813,"genre":"fiction","read":true,"rating":5,"tags":["classic","romance"],"createdAt":"2026-11-28T10:15:25.132Z","updatedAt":"2026-11-28T10:15:25.132Z","id":"6b0aa9bd0c0d48ea1710763a"}
```

### 3. Create a book

```powershell
'{"title":"Persuasion","author":"6b0aa9bd0c0d48ea17107636","year":1817,"genre":"fiction"}' | curl.exe --include -H "Content-Type: application/json" --data-binary '@-' "http://localhost:3001/api/books"
```

```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Location: /api/books/6b0abfa3e605d329be2c2a52
Content-Type: application/json; charset=utf-8
Content-Length: 263
ETag: W/"107-xpFe/DGDakfTM8DCErjDUuzn4vg"
Date: Sat, 28 Nov 2026 11:48:51 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Persuasion","author":{"name":"Jane Austen","id":"6b0aa9bd0c0d48ea17107636"},"year":1817,"genre":"fiction","read":false,"rating":null,"tags":[],"createdAt":"2026-11-28T11:48:51.846Z","updatedAt":"2026-11-28T11:48:51.846Z","id":"6b0abfa3e605d329be2c2a52"}
```

### 4. Invalid body

```powershell
'{"title":"Pride and Prejudice","author":"6b0aa9bd0c0d48ea17107636"}' | curl.exe --include -X PUT -H "Content-Type: application/json" --data-binary '@-' "http://localhost:3001/api/books/6b0aa9bd0c0d48ea1710763a"
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 68
ETag: W/"44-eOqNIbhYXYnnYC5cD7QhQ89X74"
Date: Sat, 28 Nov 2026 12:50:24 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Path `year` is required."]}
```

### 5. Rating an unread book

```powershell
'{"title":"Test Book","author":"6b0aa9bd0c0d48ea17107636","year":2020,"read":false,"rating":5}' | curl.exe --include -H "Content-Type: application/json" --data-binary '@-' "http://localhost:3001/api/books"
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 106
ETag: W/"6a-/vZRfubZo+IvT2hFfyqhru7YZi4"
Date: Sat, 28 Nov 2026 11:48:51 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Rating must be an integer and can only be set for a read book."]}
```

### 6. Malformed ID

```powershell
curl.exe --include "http://localhost:3001/api/books/abc"
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 27
ETag: W/"1b-b8Y5Y6vo6qbQane07iHn5KJzZdY"
Date: Sat, 28 Nov 2026 11:42:29 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid book ID"}
```

### 7. Well-formed ID with no matching book

```powershell
curl.exe --include "http://localhost:3001/api/books/000000000000000000000000"
```

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Sat, 28 Nov 2026 11:42:29 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

### 8. Missing author reference

```powershell
'{"title":"Test Book","author":"000000000000000000000000","year":2020}' | curl.exe --include -H "Content-Type: application/json" --data-binary '@-' "http://localhost:3001/api/books"
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 33
ETag: W/"21-jqjIm7gflH5qz/cWGbdYXRXiACw"
Date: Sat, 28 Nov 2026 11:48:52 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Author does not exist"}
```

### 9. Duplicate title for the same author

```powershell
'{"title":"PERSUASION","author":"6b0aa9bd0c0d48ea17107636","year":1817,"genre":"fiction"}' | curl.exe --include -H "Content-Type: application/json" --data-binary '@-' "http://localhost:3001/api/books"
```

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 60
ETag: W/"3c-YJy0XpDp5agPe/8cl8QkvyagI8A"
Date: Sat, 28 Nov 2026 11:48:51 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"A book with this title and author already exists"}
```

### 10. Delete an author who has books

```powershell
curl.exe --include -X DELETE "http://localhost:3001/api/authors/6b0aa9bd0c0d48ea17107636"
```

```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 49
ETag: W/"31-FpMRCQXCtdZb55WYkRs0W17wb+o"
Date: Sat, 28 Nov 2026 11:32:48 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Cannot delete an author who has books"}
```

### 11. Delete a book

```powershell
curl.exe --include -X DELETE "http://localhost:3001/api/books/6b0abfa3e605d329be2c2a52"
```

```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Date: Sat, 28 Nov 2026 11:58:33 GMT
Connection: keep-alive
Keep-Alive: timeout=5

```

### 12. Repeat the same delete

```powershell
curl.exe --include -X DELETE "http://localhost:3001/api/books/6b0abfa3e605d329be2c2a52"
```

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Sat, 28 Nov 2026 11:58:33 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

### 13. Statistics before marking Emma as read

```powershell
curl.exe --include "http://localhost:3001/api/stats"
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 109
ETag: W/"6d-a5G1wEsdiY2CZAow36cJWByMjl0"
Date: Sat, 28 Nov 2026 13:26:01 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":8,"read":2,"unread":6,"averageRating":4.5,"byGenre":{"other":1,"fiction":3,"fantasy":2,"science":2}}
```

### 14. Statistics after marking Emma as read

Between the two measurements:

```powershell
'{"read":true}' | curl.exe --include -X PATCH -H "Content-Type: application/json" --data-binary '@-' "http://localhost:3001/api/books/6b0aa9bd0c0d48ea1710763b"
```

```powershell
curl.exe --include "http://localhost:3001/api/stats"
```

```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 109
ETag: W/"6d-qfsNOvThDtbeKNru79oyr2y57rc"
Date: Sat, 28 Nov 2026 13:26:17 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":8,"read":3,"unread":5,"averageRating":4.5,"byGenre":{"other":1,"fiction":3,"fantasy":2,"science":2}}
```

## MongoDB evidence

From the repository root:

```powershell
docker compose exec mongo mongosh readinglist --quiet --eval "printjson(db.authors.findOne()); printjson(db.books.findOne()); printjson(db.books.getIndexes())"
```

`db.authors.findOne()` returned:

```javascript
{
  _id: ObjectId('6b0aa9bd0c0d48ea17107636'),
  name: 'Jane Austen',
  born: 1775,
  __v: 0,
  createdAt: ISODate('2026-11-28T10:15:25.117Z'),
  updatedAt: ISODate('2026-11-28T10:15:25.117Z')
}
```

`db.books.findOne()` returned:

```javascript
{
  _id: ObjectId('6b0aa9bd0c0d48ea1710763a'),
  title: 'Pride and Prejudice',
  author: ObjectId('6b0aa9bd0c0d48ea17107636'),
  year: 1813,
  genre: 'fiction',
  read: true,
  rating: 5,
  tags: [ 'classic', 'romance' ],
  __v: 0,
  createdAt: ISODate('2026-11-28T10:15:25.132Z'),
  updatedAt: ISODate('2026-11-28T10:15:25.132Z')
}
```

The book stores the author's ObjectId. It matches Jane Austen's `_id`. Tags are stored as an array on the book document.

`db.books.getIndexes()` returned:

```javascript
[
  { v: 2, key: { _id: 1 }, name: '_id_' },
  {
    v: 2,
    key: { title: 1, author: 1 },
    name: 'title_1_author_1',
    unique: true,
    collation: {
      locale: 'en',
      caseLevel: false,
      caseFirst: 'off',
      strength: 2,
      numericOrdering: false,
      alternate: 'non-ignorable',
      maxVariable: 'punct',
      normalization: false,
      backwards: false,
      version: '57.1'
    }
  }
]
```

The compound `title_1_author_1` index enforces uniqueness per author. Its collation ignores case when comparing titles.

## Reasoning questions

1.  **Persistence.** After restarting Express, the API still reported 8 books. After `docker compose down` followed by `docker compose up -d`, MongoDB also reported 8 books because the named `mongo-data` volume mounted at `/data/db` was preserved. After `docker compose down -v` and another `up -d`, the count was 0 because the test volume had been removed and I did not reseed.
2. **Unique index.** I created `Persuasion` and got 201, then sent `PERSUASION` for the same author and got 409. The database reports a duplicate as `MongoServerError` with code `11000`, which the API translates into a 409 response. Mongoose's `unique` option declares an index. The database enforces the constraint when it writes the document.
3. **Update validators.** With no options, `findByIdAndUpdate()` saved the future year 2036. With `runValidators: true`, an attempt to save 2037 returned a `ValidationError` for `year`, and the stored year stayed 2036. The book update routes load the document and call `save()` so validation checks the resulting `read` and `rating` values together.
4. **Invalid vs. not found.** A malformed ID cannot be cast to an ObjectId by Mongoose and would cause a `CastError` if passed to the query. My API checks its format before querying and returns 400. If the format is valid and no book matches, `findById()` returns `null` and the API returns 404.
5. **Embedding vs. referencing.** Tags are short, belong to one book, and normally get read or changed with that book, so I embedded them. Authors are shared and managed separately, so books store their IDs. If tags gained shared descriptions or global rename operations, I would consider giving them their own collection.
6. **Referential integrity and populate.** In a temporary server copy connected to a separate test database, I first confirmed that deleting Jane Austen through the API returned `409 Conflict` while she had books. I removed the deletion guard in that copy and repeated the same API request, which returned `204 No Content`; requesting *Pride and Prejudice* then returned `200 OK` with `author: null`. For a list of ten books, Mongoose fetches the books in one query and batches their authors into a second query. The pagination count is a separate query.
7. **Configuration.** My private connection string goes in `server/.env`. The committed `server/.env.example` contains the local example URI. A classmate can copy the example and edit `MONGODB_URI` locally or set it in the process environment without editing the application.

## Self-study

- I used collation strength 2 on the compound unique index so different capitalization of the same title still conflicts for the same author. [MongoDB collation](https://www.mongodb.com/docs/manual/reference/collation/)
- I computed statistics in JavaScript after selecting only the relevant fields. For a larger dataset, a MongoDB aggregation using `$group` could compute the totals and averages on the server without sending every matching document to Express. [MongoDB grouping](https://www.mongodb.com/docs/manual/reference/operator/aggregation/group/)
- I used `isObjectIdOrHexString()` for URL parameters because it accepts ObjectIds and 24-character hexadecimal strings. `isValidObjectId()` also accepts values that Mongoose can cast. [Mongoose API](https://mongoosejs.com/docs/api/mongoose.html)
- Mongoose debug logging can show the book, author, and count queries separately. `lean()` returns plain objects and therefore skips the document JSON transform that this API uses to expose `id`. [Populate](https://mongoosejs.com/docs/populate.html) · [Lean](https://mongoosejs.com/docs/tutorials/lean.html) · [Mongoose API](https://mongoosejs.com/docs/api/mongoose.html)
- `docker compose logs mongo` shows the database service logs, which can help diagnose startup and connection problems. [Docker Compose logs](https://docs.docker.com/reference/cli/docker/compose/logs/)
- The unique constraint and update validator rules are documented separately. [Mongoose validation](https://mongoosejs.com/docs/validation.html)

## Challenges and build

An older Express process answered on port 3000 during development. Running the current server on 3001 and pointing the Vite client to that port made it possible to test the updated routes. Another issue was that React previously rendered the author as text. Once the API returned a populated author object, the book card had to render the author's `name` field.

The Vite production build completed successfully with 21 modules transformed.

