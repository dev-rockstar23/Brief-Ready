import { createRootRouteWithContext, Outlet, ScrollRestoration } from "@tanstack/react-router";
import { HeadContent, Scripts } from "@tanstack/react-start";
import { lazy, Suspense } from "react";
// base44:document is a virtual module served by the Base44 Vite plugin.
import { Base44Scripts } from "base44:document";
import { Toaster } from "sonner";
import { AuthProvider } from "@/lib/AuthContext";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { NotFound } from "@/components/NotFound";

// Router devtools are dev-only: code-split so they never land in the production bundle.
const TanStackRouterDevtools =
  import.meta.env.DEV
    ? lazy(() =>
        import("@tanstack/react-router-devtools").then((m) => ({
          default: m.TanStackRouterDevtools,
        })),
      )
    : null;

export const Route = createRootRouteWithContext()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "BriefReady" },
      {
        name: "description",
        content: "Turn vague client messages into verified project scopes.",
      },
    ],
    links: [
      {
        rel: "preconnect",
        href: "https://fonts.googleapis.com",
      },
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossOrigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter+Tight:ital,wght@0,100..900;1,100..900&family=JetBrains+Mono:ital,wght@0,100..800;1,100..800&display=swap",
      },
    ],
  }),
  errorComponent: (props) => {
    return (
      <RootDocument>
        <DefaultCatchBoundary {...props} />
      </RootDocument>
    );
  },
  notFoundComponent: () => <NotFound />,
  component: RootComponent,
});

function RootComponent() {
  return (
    <RootDocument>
      <AuthProvider>
        <Outlet />
      </AuthProvider>
    </RootDocument>
  );
}

function RootDocument({ children }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body data-react-root>
        {children}
        <Toaster theme="dark" richColors position="bottom-right" />
        <ScrollRestoration />
        {TanStackRouterDevtools && (
          <Suspense>
            <TanStackRouterDevtools position="bottom-left" />
          </Suspense>
        )}
        <Base44Scripts />
        <Scripts />
      </body>
    </html>
  );
}
