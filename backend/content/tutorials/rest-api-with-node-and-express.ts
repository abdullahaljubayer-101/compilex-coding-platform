import type { Tutorial } from "./tutorial.ts";

export const restApiWithNodeAndExpress: Tutorial = {
  slug: "rest-api-with-node-and-express",
  title: "Building a REST API with Node.js and Express",
  summary: "From an empty folder to an API with a Postgres database, checked input and clear errors.",
  tags: ["Node.js", "Express", "API"],
  result:
    "An API for a reading list. It adds, shows, changes and deletes books, keeps them in a real database, and answers wrong requests with a clear message.",
  writtenIn: "December 2026",
  versions: [
    { name: "Node.js", version: "26" },
    { name: "Express", version: "5.3.0" },
    { name: "pg", version: "8.23.1" },
    { name: "Zod", version: "4.6.7" },
    { name: "PostgreSQL", version: "19" },
  ],
  needs: [
    "Node.js 26. Version 24 works too.",
    "Docker, because the database runs in it. Start it before you begin.",
    "A terminal. On Windows, use Git Bash, so all commands work as they stand here.",
    "Some JavaScript: functions, objects and `await`.",
  ],
  sections: [
    {
      title: "1. Make the project",
      content: [
        "A REST API is a program that other programs talk to over HTTP. The address says which thing you mean, like `/books/3`. The method says what should happen to it: `GET` reads, `POST` adds, `PATCH` changes and `DELETE` removes.",
        "Make a folder and install three packages. **Express** receives the requests, **pg** talks to the database, and **Zod** checks what people send.",
        {
          language: "shell",
          code: `mkdir reading-list
cd reading-list
npm init --yes
npm pkg set type=module
npm pkg set "scripts.dev=node --env-file=.env --watch src/server.js"
npm install express@5.3.0 pg@8.23.1 zod@4.6.7`,
        },
        "`type=module` lets you write `import`. The script `dev` starts the program, reads settings from the file `.env`, and starts again whenever you save a file.",
        "The file `.env` will hold a password soon. So tell Git now that it must never store this file:",
        { file: ".gitignore", language: "text", code: "node_modules\n.env" },
      ],
    },
    {
      title: "2. Start the database",
      content: [
        "You need a password for the database, but you do not have to think of one. These commands make a random one, write it into `.env`, and start Postgres with it:",
        {
          language: "shell",
          code: `PASSWORD=$(node -p "crypto.randomUUID()")
echo "DATABASE_URL=postgresql://postgres:$PASSWORD@localhost:5433/postgres" > .env
docker run --name reading-list-db -e POSTGRES_PASSWORD=$PASSWORD -p 127.0.0.1:5433:5432 -d postgres:19`,
        },
        "`127.0.0.1` means that only your own computer can reach the database. It uses port 5433, so it does not get in the way of another Postgres on the usual port 5432.",
        "Now describe the table. The database keeps these rules too, so not even a mistake in your program can store a book without a title:",
        {
          file: "schema.sql",
          language: "sql",
          code: `CREATE TABLE books (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL,
  author text NOT NULL,
  pages integer NOT NULL CHECK (pages > 0),
  is_read boolean NOT NULL DEFAULT false
);`,
        },
        "The first line waits until the database is ready. The second one makes the table:",
        {
          language: "shell",
          code: `until docker exec reading-list-db pg_isready -h localhost; do sleep 1; done
docker exec -i reading-list-db psql -U postgres < schema.sql`,
          prints: "CREATE TABLE",
        },
      ],
    },
    {
      title: "3. Get a first answer",
      content: [
        "Start small, and see that it works before you add more:",
        {
          file: "src/server.js",
          language: "javascript",
          code: `import express from "express";

const app = express();
const port = process.env.PORT ?? 3000;

app.get("/", (request, response) => {
  response.json({ message: "The reading list is running" });
});

app.listen(port, "127.0.0.1", (error) => {
  if (error) throw error;
  console.log(\`Listening on http://localhost:\${port}\`);
});`,
        },
        "`127.0.0.1` means the same as for the database: only your own computer can reach the API, and nobody else in the same Wi-Fi.",
        { language: "shell", code: "npm run dev", prints: "Listening on http://localhost:3000", keepsRunning: true },
        "Leave it running. Open a second terminal in the same folder and ask it something:",
        { language: "shell", code: "curl -s localhost:3000", prints: '{"message":"The reading list is running"}' },
      ],
    },
    {
      title: "4. Talk to the database",
      content: [
        "One file knows how to reach the database. It takes the address from the environment, so the password never stands in the code:",
        {
          file: "src/db.js",
          language: "javascript",
          code: `import pg from "pg";

export const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });

// Without this, a lost connection would end the whole program.
db.on("error", (error) => console.error("Lost a connection:", error.message));`,
        },
        "A pool keeps some connections open and lends them to your queries. That is faster than a new connection for each request.",
        "A second file holds every query. The rest of the program only calls its functions:",
        {
          file: "src/books.js",
          language: "javascript",
          code: `import { db } from "./db.js";

const columns = 'id, title, author, pages, is_read AS "isRead"';

export async function listBooks() {
  const { rows } = await db.query(\`SELECT \${columns} FROM books ORDER BY id\`);
  return rows;
}

export async function findBook(id) {
  const { rows } = await db.query(\`SELECT \${columns} FROM books WHERE id = $1\`, [id]);
  return rows[0];
}

export async function addBook({ title, author, pages }) {
  const { rows } = await db.query(
    \`INSERT INTO books (title, author, pages) VALUES ($1, $2, $3) RETURNING \${columns}\`,
    [title, author, pages],
  );
  return rows[0];
}

export async function markBook(id, isRead) {
  const { rows } = await db.query(
    \`UPDATE books SET is_read = $2 WHERE id = $1 RETURNING \${columns}\`,
    [id, isRead],
  );
  return rows[0];
}

export async function deleteBook(id) {
  const { rowCount } = await db.query("DELETE FROM books WHERE id = $1", [id]);
  return rowCount > 0;
}`,
        },
        "Look at `$1` and `$2`. The text of the query and the values travel separately, and the database never reads a value as a command. **Never put something that a person has sent into the text of a query**, or a stranger can write queries for you. This attack is called SQL injection. `columns` is different: you wrote it yourself.",
      ],
    },
    {
      title: "5. Check everything that comes in",
      content: [
        "People will send wrong things: no title, a word in place of a number, an address that does not exist. Each time, the answer needs a number that says what kind of problem it is, and a message that helps:",
        "- **400**: the request is wrong, so change it",
        "- **404**: there is nothing at this address",
        "- **500**: the request may be fine, but the program has a problem",
        {
          file: "src/errors.js",
          language: "javascript",
          code: `export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/** Gives back the checked value, or stops with an error that says what is wrong. */
export function check(schema, value) {
  const { success, data, error } = schema.safeParse(value);
  if (success) return data;
  const details = error.issues.map(({ path, message }) => [...path, message].join(": "));
  throw new HttpError(400, "Please check what you have sent", details);
}

// Express knows by the four parameters that this function handles errors.
export function handleError(error, request, response, next) {
  if (response.headersSent) return next(error);
  if (error instanceof HttpError) {
    return response.status(error.status).json({ error: error.message, details: error.details });
  }
  // Express has found the mistake itself, for example a body that is not JSON.
  if (error.status >= 400 && error.status < 500) {
    return response.status(error.status).json({ error: "The body of the request cannot be read" });
  }
  console.error(error);
  response.status(500).json({ error: "Something went wrong" });
}`,
        },
        "The last two lines matter. You see the whole error in your terminal, but the person outside learns nothing about your database or your code.",
        "Now the addresses. Zod describes what is allowed, and `check` compares:",
        {
          file: "src/routes.js",
          language: "javascript",
          code: `import { Router } from "express";
import { z } from "zod";
import { addBook, deleteBook, findBook, listBooks, markBook } from "./books.js";
import { check, HttpError } from "./errors.js";

const idSchema = z.coerce.number().int().min(1).max(2_147_483_647);
const newBookSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  author: z.string().trim().min(1).max(200),
  pages: z.int().min(1).max(10_000),
});
const changeSchema = z.strictObject({ isRead: z.boolean() });

function found(book) {
  if (!book) throw new HttpError(404, "This book does not exist");
  return book;
}

export const books = Router();

books.get("/", async (request, response) => {
  response.json(await listBooks());
});

books.get("/:id", async (request, response) => {
  const id = check(idSchema, request.params.id);
  response.json(found(await findBook(id)));
});

books.post("/", async (request, response) => {
  const book = await addBook(check(newBookSchema, request.body));
  response.status(201).location(\`/books/\${book.id}\`).json(book);
});

books.patch("/:id", async (request, response) => {
  const id = check(idSchema, request.params.id);
  const { isRead } = check(changeSchema, request.body);
  response.json(found(await markBook(id, isRead)));
});

books.delete("/:id", async (request, response) => {
  const id = check(idSchema, request.params.id);
  found(await deleteBook(id));
  response.status(204).end();
});`,
        },
        "There is no `try` and no `catch` here. In Express 5, an error in an `async` function goes to your error handler by itself.",
        "The highest `id` is the largest number that fits into the `integer` column. A larger one would be an error of the database, and so a wrong 500.",
        "At last, put everything together. The order counts: Express asks from top to bottom, so the error handler comes last.",
        {
          file: "src/server.js",
          language: "javascript",
          code: `import express from "express";
import { handleError, HttpError } from "./errors.js";
import { books } from "./routes.js";

const app = express();
const port = process.env.PORT ?? 3000;

app.use(express.json());
app.use("/books", books);
app.use(() => {
  throw new HttpError(404, "There is nothing at this address");
});
app.use(handleError);

app.listen(port, "127.0.0.1", (error) => {
  if (error) throw error;
  console.log(\`Listening on http://localhost:\${port}\`);
});`,
        },
        "Save it, and look at the first terminal. The program has started again by itself.",
      ],
    },
    {
      title: "6. Use it",
      content: [
        "Add a book. `-d` is the body of the request, and `-H` says that it is JSON:",
        {
          language: "shell",
          code: `curl -s localhost:3000/books -H "Content-Type: application/json" \\
  -d '{"title": "Rain on the River", "author": "S. Karim", "pages": 212}'`,
          prints: '{"id":1,"title":"Rain on the River","author":"S. Karim","pages":212,"isRead":false}',
        },
        "The second one is an attack. In a query that is glued together from texts, this title would end the `INSERT` and then delete your table:",
        { file: "attack.json", language: "json", code: `{ "title": "x', 'y', 1); DROP TABLE books; --", "author": "A stranger", "pages": 1 }` },
        {
          language: "shell",
          code: 'curl -s localhost:3000/books -H "Content-Type: application/json" -d @attack.json',
          prints: `{"id":2,"title":"x', 'y', 1); DROP TABLE books; --","author":"A stranger","pages":1,"isRead":false}`,
        },
        "Nothing happened to the table. It is only a book with a strange title, because the value never became a part of the query.",
        "You have finished the first book, and nobody needs the second one:",
        {
          language: "shell",
          code: `curl -s -X PATCH localhost:3000/books/1 -H "Content-Type: application/json" -d '{"isRead": true}'
curl -s -X DELETE localhost:3000/books/2`,
          prints: '{"id":1,"title":"Rain on the River","author":"S. Karim","pages":212,"isRead":true}',
        },
        { language: "shell", code: "curl -s localhost:3000/books", prints: '[{"id":1,"title":"Rain on the River","author":"S. Karim","pages":212,"isRead":true}]' },
        "Now try to break it. `-w` also prints the number of the answer:",
        {
          language: "shell",
          code: `curl -s -w " %{http_code}" localhost:3000/books -H "Content-Type: application/json" -d '{"title": " ", "pages": "many"}'`,
          prints:
            '{"error":"Please check what you have sent","details":["title: Too small: expected string to have >=1 characters","author: Invalid input: expected string, received undefined","pages: Invalid input: expected number, received string"]} 400',
        },
        {
          language: "shell",
          code: `curl -s -w " %{http_code}" localhost:3000/books -H "Content-Type: application/json" -d 'hello'`,
          prints: '{"error":"The body of the request cannot be read"} 400',
        },
        { language: "shell", code: 'curl -s -w " %{http_code}" localhost:3000/books/99', prints: '{"error":"This book does not exist"} 404' },
        { language: "shell", code: 'curl -s -w " %{http_code}" localhost:3000/films', prints: '{"error":"There is nothing at this address"} 404' },
        "Every wrong request got a clear answer, and the program is still running.",
      ],
    },
    {
      title: "7. Stop, and go on another day",
      content: [
        "Press Ctrl+C in the first terminal to stop the API. The database is a program of its own:",
        { language: "shell", code: "docker stop reading-list-db" },
        "Your books are still there. `docker start reading-list-db` and `npm run dev` bring everything back. If you never need it again, `docker rm --volumes reading-list-db` deletes the stopped database with all its books.",
        "This API has no accounts yet, so everybody who reaches it can change the list. That is fine as long as it listens on `127.0.0.1`, because then only your own computer reaches it.",
        "On the internet, this address has to change, or nobody can reach the API there. Many hosts ask for `0.0.0.0`, which means all network addresses. Before you change it, add a sign-in, and a limit for how many requests one person can send.",
        "Some ideas for going on:",
        "- let `PATCH` also change the title",
        "- add `GET /books?isRead=false` for the books that are still waiting",
        "- write a test that does the steps of part 6 with `fetch`",
      ],
    },
  ],
};
