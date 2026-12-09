import { createFileRoute } from "@tanstack/react-router";

const BASE = "https://briefready2.vercel.app";

// All static pages in the app
const PAGES = [
  { url: "/",                 priority: "1.0",  changefreq: "weekly"  },
  { url: "/login",            priority: "0.6",  changefreq: "monthly" },
  { url: "/register",         priority: "0.6",  changefreq: "monthly" },
  { url: "/forgot-password",  priority: "0.3",  changefreq: "yearly"  },
  { url: "/reset-password",   priority: "0.3",  changefreq: "yearly"  },
  { url: "/dashboard",        priority: "0.8",  changefreq: "weekly"  },
  { url: "/questions",        priority: "0.7",  changefreq: "weekly"  },
  { url: "/guide",            priority: "0.7",  changefreq: "monthly" },
  { url: "/clients",          priority: "0.6",  changefreq: "weekly"  },
  { url: "/risk-reports",     priority: "0.6",  changefreq: "weekly"  },
  { url: "/settings",         priority: "0.4",  changefreq: "monthly" },
  { url: "/templates",        priority: "0.5",  changefreq: "monthly" },
];

function buildXml() {
  const today = new Date().toISOString().split("T")[0];
  const urls = PAGES.map(
    ({ url, priority, changefreq }) => `
  <url>
    <loc>${BASE}${url}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`,
  ).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}\n</urlset>`;
}

export const Route = createFileRoute("/api/sitemap/xml")({
  server: {
    handlers: {
      GET: async () =>
        new Response(buildXml(), {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=86400",
          },
        }),
    },
  },
});
