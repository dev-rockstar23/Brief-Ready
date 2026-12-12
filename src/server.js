import { createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";

// TanStack Start dev-server plugin expects: export default { fetch(req) }
// createStartHandler(defaultStreamHandler) returns the Cloudflare Worker fetch handler.
export default {
  fetch: createStartHandler(defaultStreamHandler),
};
