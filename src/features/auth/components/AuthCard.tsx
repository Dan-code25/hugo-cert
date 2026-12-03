import { Award, Files, ScanLine, ShieldCheck } from "lucide-react";
import type { AuthCardProps } from "@/features/auth/types/auth-views.types";

const organization = "AWS Student Builder Groups–Hugo";
const assurances = [
  { icon: ShieldCheck, label: "Browser-only processing" },
  { icon: Files, label: "Up to 500 PDFs per batch" },
  { icon: ScanLine, label: "Exact Canva artwork fidelity" },
];

function CertificateShowcase() {
  return (
    <div className="relative isolate col-start-1 row-start-1 hidden content-between gap-8 overflow-hidden bg-ink p-10 text-inverse lg:grid">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_105%_0%,var(--color-action),transparent_66%),radial-gradient(ellipse_at_0%_100%,var(--color-brand-tint),transparent_56%)] opacity-15"
      />
      <p className="w-fit rounded-full bg-brand-tint px-3 py-1 text-sm font-semibold text-ink">
        {organization}
      </p>

      <div className="rounded-xl bg-surface p-3 text-ink shadow-lg shadow-ink/20">
        <div
          aria-hidden="true"
          className="relative grid min-h-40 place-items-center overflow-hidden rounded-lg bg-brand-tint p-4"
        >
          <span className="absolute -top-24 -right-14 size-52 rounded-full border border-ink/15" />
          <span className="absolute -bottom-28 -left-16 size-52 rounded-full border border-ink/15" />
          <div className="relative grid w-52 justify-items-center gap-2 rounded-sm border border-ink/20 bg-surface px-4 py-3 ring-4 ring-ink/5">
            <Award className="size-5 text-ink" />
            <span className="font-serif text-lg leading-tight">
              Certificate
            </span>
            <span className="h-px w-12 bg-action" />
            <span className="text-sm text-muted">Participant name</span>
          </div>
        </div>
        <ul className="grid gap-2 px-2 pt-3 pb-1 text-sm font-medium">
          {assurances.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-2">
              <Icon aria-hidden="true" className="size-4 shrink-0 text-muted" />
              {label}
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-2">
        <h2 className="text-page text-balance tracking-tight">
          Issue event certificates in minutes.
        </h2>
        <p className="text-brand-tint">
          Upload artwork, review names, and export exact PDFs right in your
          browser.
        </p>
      </div>
    </div>
  );
}

export function AuthCard(props: AuthCardProps) {
  const { title, description, children, onSubmit, busy } = props;
  const formPanel = {
    "aria-label": title,
    className:
      "grid min-w-0 content-center gap-6 p-6 wrap-anywhere sm:p-10 lg:col-start-2 lg:row-start-1",
    children: (
      <>
        <p className="flex items-center gap-3 text-sm font-semibold">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-tint">
            <Award aria-hidden="true" className="size-5" />
          </span>
          Hugo Certificate Generator
        </p>
        <div className="grid gap-2">
          <h1 className="text-page tracking-tight">{title}</h1>
          <p className="text-muted">{description}</p>
        </div>
        <div className="grid min-w-0 gap-4">{children}</div>
        <p className="border-t border-divider pt-4 text-sm text-pretty text-muted">
          {organization} · Approved organizer access
        </p>
      </>
    ),
  };
  return (
    <div className="mx-auto grid w-full max-w-md min-w-0 overflow-hidden rounded-2xl border border-divider bg-surface shadow-lg shadow-ink/5 lg:max-w-5xl lg:grid-cols-[1.05fr_1fr]">
      {onSubmit ? (
        <form
          {...formPanel}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (!busy) onSubmit();
          }}
        />
      ) : (
        <section {...formPanel} />
      )}
      <CertificateShowcase />
    </div>
  );
}
