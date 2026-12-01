import { Award } from "lucide-react";

export default function App() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <section className="w-full max-w-xl rounded-(--panel-radius) border-t-4 border-action bg-(--panel-background) p-8 shadow-sm sm:p-12">
        <Award aria-hidden="true" className="mb-8 size-10 text-action" />
        <p className="text-sm font-medium text-muted">
          AWS Student Builder Groups–Hugo
        </p>
        <h1 className="mt-3 text-page tracking-tight">Certificate Generator</h1>
        <p className="mt-4 text-muted">
          The development setup is ready. Certificate generation and organizer
          sign-in will be built next.
        </p>
        <p className="mt-8 border-t border-(--panel-border) pt-4 text-sm font-medium text-muted">
          React · TypeScript · Tailwind CSS · Lucide
        </p>
      </section>
    </main>
  );
}
