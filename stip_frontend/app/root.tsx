// Outlet is a special React router component --> "Render the child route here"
import { Outlet, Scripts, ScrollRestoration, Meta, Links } from "react-router";
// Shared layout components
import { Footer } from "./components/layout/Footer";
import { Navbar } from "./components/layout/Navbar";
import { AuthProvider } from "~/auth/AuthContext";

// Layout defines the HTML document shell in React Router framework.
// React Router wraps the whole app (children) with this <html>/<head>/<body> output
// and injects route meta/links. <Scripts /> is crucial as it loads the client bundle
// so the app loads in the browser and event handlers (onClick/onSubmit) work.
// Without Layout/Scripts, pages render but behave like plain HTML (full reloads).
// Inspired by below:
// https://reactrouter.com/tutorials/address-book
export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta /> {/* Inserts page title + meta tags from route modules */}
        <Links /> {/* Inserts <link> tags (CSS, icons, etc) that routes declare */}
      </head>
      <body>
        {children} {/* The actual app */}
        <ScrollRestoration /> {/* Remembers/restores scroll position on navigation */}
        <Scripts /> {/* Loads the client JS bundle, boots reacts in the browser */}
      </body>
    </html>
  );
}

// Root route component
export default function Root() {
  return (
      <AuthProvider>
        <div className="flex min-h-screen flex-col bg-slate-50">
          <Navbar />
          {/* Main content area where child routes will render*/}
          <main className="flex-1">
            <Outlet />
          </main>
          <Footer />
        </div>
      </AuthProvider>
  );
}
