import { Award } from "lucide-react";

export default function App() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-16 text-slate-900">
      <section className="w-full max-w-xl border-t-4 border-orange-500 bg-white p-8 shadow-sm sm:p-12">
        <Award aria-hidden="true" className="mb-8 size-10 text-orange-600" />
        <p className="text-sm font-medium text-slate-600">
          AWS Student Builder Groups–Hugo
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          Certificate Generator
        </h1>
        <p className="mt-4 leading-relaxed text-slate-600">
          The development setup is ready. Certificate generation and organizer
          sign-in will be built next.
        </p>
        <p className="mt-8 border-t border-slate-100 pt-5 text-xs font-medium text-slate-500">
          React · TypeScript · Tailwind CSS · Lucide
        </p>
      </section>
    </main>
  );
}
