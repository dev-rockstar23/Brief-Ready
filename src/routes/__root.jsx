import { createRootRouteWithContext, HeadContent, Outlet, Scripts, ScrollRestoration } from "@tanstack/react-router";
import { Toaster } from "sonner";
import { AuthProvider } from "@/lib/AuthContext";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { NotFound } from "@/components/NotFound";
import PageTransition from "@/components/PageTransition";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";

export const Route = createRootRouteWithContext()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "BriefReady" },
      { name: "description", content: "Turn vague client messages into verified project scopes." },
      { name: "theme-color", content: "#ff6b35" },
    ],
    links: [
      { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16x16.png" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter+Tight:ital,wght@0,100..900;1,100..900&family=JetBrains+Mono:ital,wght@0,100..800;1,100..800&family=Playfair+Display:ital,wght@0,400..900;1,400..900&display=swap",
      },
    ],
  }),
  errorComponent: (props) => (
    <RootDocument><DefaultCatchBoundary {...props} /></RootDocument>
  ),
  notFoundComponent: () => <NotFound />,
  component: RootComponent,
});

function RootComponent() {
  useKeyboardShortcuts();

  return (
    <RootDocument>
      <AuthProvider>
        <Outlet />
        <PageTransition />
      </AuthProvider>
    </RootDocument>
  );
}

function RootDocument({ children }) {
  return (
    <html lang="en">
      <head><HeadContent /></head>
      <body data-react-root>
        {children}
        <Toaster theme="dark" richColors position="bottom-right" />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}
