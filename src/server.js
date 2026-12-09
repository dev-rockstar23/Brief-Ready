// Base44 managed file: Cloudflare Worker entry point. Keep as `main` in wrangler.jsonc.
// Base44 replaces this with newer versions. Never edit, move or delete it.
import { createServerEntry, createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";

const fetch = createStartHandler(defaultStreamHandler);

export default createServerEntry({ fetch });
