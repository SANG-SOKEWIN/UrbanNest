// Stand-in for the Gemini API in browser tests. Records requests; contacts nobody.
import { createServer } from "node:http";

const requests = [];

createServer((request, response) => {
  let body = "";
  request.on("data", (chunk) => (body += chunk));
  request.on("end", () => {
    if (request.method !== "POST") return response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(requests));
    const { latestMessage } = JSON.parse(JSON.parse(body).contents[0].parts[0].text);
    requests.push(latestMessage);
    if (latestMessage.includes("outage")) return response.writeHead(503).end("{}");
    const khmer = /[ក-៿]/.test(latestMessage);
    const answer = latestMessage.includes("garbled") ? "not json" : JSON.stringify({
      lang: khmer ? "km" : "en",
      intent: "search",
      status: "sale",
      location: "Phnom Penh",
      type: "Villa",
      maxPrice: 700000,
    });
    response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ candidates: [{ content: { parts: [{ text: answer }] } }] }));
  });
}).listen(Number(process.argv[2]), "127.0.0.1");
