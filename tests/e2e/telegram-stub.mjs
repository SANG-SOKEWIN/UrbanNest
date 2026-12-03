// Stand-in for the Telegram Bot API during browser tests. Records messages; sends nothing.
import { createServer } from "node:http";

const messages = [];

createServer((request, response) => {
  let body = "";
  request.on("data", (chunk) => (body += chunk));
  request.on("end", () => {
    if (request.method === "POST") messages.push(JSON.parse(body).text);
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify(request.method === "POST" ? { ok: true } : messages));
  });
}).listen(Number(process.argv[2]), "127.0.0.1");
