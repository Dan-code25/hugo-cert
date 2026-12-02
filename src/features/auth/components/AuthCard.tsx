import type { AuthCardProps } from "@/features/auth/types/auth-views.types";

export function AuthCard(props: AuthCardProps) {
  const { title, description, children, onSubmit, busy } = props;
  const card = {
    "aria-label": title,
    className:
      "mx-auto grid w-full max-w-md min-w-0 gap-4 rounded-surface border border-divider bg-surface p-4 wrap-anywhere shadow-sm sm:p-6",
    children: (
      <>
        <div className="grid gap-2">
          <p className="text-sm text-muted">Hugo Certificate Generator</p>
          <h1 className="text-page">{title}</h1>
          <p className="text-muted">{description}</p>
        </div>
        {children}
      </>
    ),
  };
  if (!onSubmit) return <section {...card} />;
  return (
    <form
      {...card}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) onSubmit();
      }}
    />
  );
}
