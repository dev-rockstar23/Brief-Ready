// Vercel serverless entry — wraps the TanStack Start SSR handler
// The build puts the SSR bundle at dist/server/server.js which exports a fetch handler.

import { createServer } from "node:http";

// Dynamically import the built SSR bundle
const { default: fetchHandler } = await import("../dist/server/server.js");

// Vercel serverless function signature
export default async function handler(req, res) {
  const protocol = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost";
  const url = new URL(req.url, `${protocol}://${host}`);

  // Build headers from Node IncomingMessage
  const headers = new Headers();
  for (const [key, val] of Object.entries(req.headers)) {
    if (Array.isArray(val)) val.forEach((v) => headers.append(key, v));
    else if (val) headers.append(key, val);
  }

  // Read body for non-GET/HEAD
  let body = undefined;
  if (req.method !== "GET" && req.method !== "HEAD") {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    body = Buffer.concat(chunks);
  }

  const request = new Request(url.toString(), {
    method: req.method,
    headers,
    body,
    duplex: "half",
  });

  // Call the TanStack Start fetch handler
  const response = await fetchHandler(request);

  res.statusCode = response.status;
  for (const [key, val] of response.headers.entries()) {
    res.setHeader(key, val);
  }

  if (response.body) {
    const reader = response.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(value);
    }
  }
  res.end();
}
