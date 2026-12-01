import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, expect, it, vi } from "vitest";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { InlineAlert } from "@/components/ui/InlineAlert";
import { StatusBadge } from "@/components/ui/StatusBadge";

beforeAll(() => {
  // jsdom lacks the native dialog methods. Model visibility, leaving focus to the component.
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      value(this: HTMLDialogElement) {
        if (this.open)
          throw new DOMException("Already open", "InvalidStateError");
        this.open = true;
      },
    },
    close: {
      value(this: HTMLDialogElement) {
        this.open = false;
        const focused = document.activeElement;
        if (focused instanceof HTMLElement && this.contains(focused))
          focused.blur();
      },
    },
  });
});

it("announces errors urgently and renders a message with a corrective action", () => {
  const { rerender } = render(
    <InlineAlert
      severity="error"
      title="Import failed"
      action={<button>Retry import</button>}
    >
      Choose a valid file.
    </InlineAlert>,
  );

  const alert = screen.getByRole("alert");
  expect(alert).toHaveTextContent("Import failed");
  expect(alert).toHaveTextContent("Choose a valid file.");
  expect(
    within(alert).getByRole("button", { name: "Retry import" }),
  ).toBeVisible();
  expect(alert.querySelector("svg")).toHaveAttribute("aria-hidden", "true");

  rerender(<InlineAlert severity="success">Imported.</InlineAlert>);
  expect(screen.getByRole("status")).toHaveTextContent("Imported.");

  rerender(
    <InlineAlert severity="info" role={undefined}>
      File instructions
    </InlineAlert>,
  );
  expect(screen.getByText("File instructions")).toBeVisible();
  expect(screen.queryByRole("status")).toBeNull();
});

it("shows a readable label for every badge status and keeps the icon decorative", () => {
  const statuses = [
    "neutral",
    "checking",
    "ready",
    "warning",
    "blocked",
    "excluded",
  ] as const;
  const { rerender, container } = render(
    statuses.map((status) => (
      <StatusBadge key={status} status={status}>
        {status}
      </StatusBadge>
    )),
  );
  for (const status of statuses) {
    const label = screen.getByText(status);
    expect(label).toBeVisible();
    expect(label.parentElement?.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  }

  rerender(
    <StatusBadge status="ready" showIcon={false}>
      All set
    </StatusBadge>,
  );
  expect(screen.getByText("All set")).toBeVisible();
  expect(container.querySelector("svg")).toBeNull();
});

const dialogProps = {
  title: "Discard draft?",
  lossSummary: "Draft edits will be lost.",
  retainedSummary: "The original file will be kept.",
  confirmLabel: "Discard draft",
};

it("names and describes the dialog, starts on Cancel, and restores focus on close", async () => {
  const user = userEvent.setup();
  const onCancel = vi.fn();
  const onConfirm = vi.fn();
  const props = { ...dialogProps, onCancel, onConfirm };
  const view = (open: boolean) => (
    <>
      <button>Review changes</button>
      <ConfirmDialog {...props} open={open} />
    </>
  );
  const { rerender } = render(view(false));
  const trigger = screen.getByRole("button", { name: "Review changes" });
  trigger.focus();
  rerender(view(true));

  const dialog = screen.getByRole("dialog", { name: "Discard draft?" });
  expect(dialog).toHaveAccessibleDescription(
    "Draft edits will be lost. The original file will be kept.",
  );
  expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(onCancel).toHaveBeenCalledOnce();
  expect(onConfirm).not.toHaveBeenCalled();

  rerender(view(false));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(trigger).toHaveFocus();
});

it.each([true, false])(
  "cleans up when the open dialog or its trigger is removed (trigger survives: %s)",
  (survives) => {
    const props = { ...dialogProps, onCancel: vi.fn(), onConfirm: vi.fn() };
    const view = (open: boolean, mounted = true, keepTrigger = true) => (
      <>
        {keepTrigger && <button>Review changes</button>}
        {mounted && <ConfirmDialog {...props} open={open} />}
      </>
    );
    const { rerender } = render(view(false));
    const trigger = screen.getByRole("button", { name: "Review changes" });
    trigger.focus();
    rerender(view(true));
    const dialog = screen.getByRole("dialog");
    rerender(view(false, !survives, survives));
    expect(dialog).not.toHaveAttribute("open");
    expect(document.activeElement).toBe(survives ? trigger : document.body);
  },
);

it("routes button clicks and Escape to their callbacks and blocks both actions while busy", async () => {
  const user = userEvent.setup();
  const onCancel = vi.fn();
  const onConfirm = vi.fn();
  const props = { ...dialogProps, onCancel, onConfirm };
  const view = (busy = false) => <ConfirmDialog {...props} open busy={busy} />;
  const { rerender } = render(view());
  const dialog = screen.getByRole<HTMLDialogElement>("dialog");
  const cancel = within(dialog).getByRole("button", { name: "Cancel" });
  const confirm = within(dialog).getByRole("button", { name: "Discard draft" });
  const escape = () =>
    fireEvent(dialog, new Event("cancel", { cancelable: true }));

  await user.click(cancel);
  expect(onCancel).toHaveBeenCalledOnce();
  expect(escape()).toBe(false);
  expect(onCancel).toHaveBeenCalledTimes(2);
  await user.click(confirm);
  expect(onConfirm).toHaveBeenCalledOnce();

  rerender(view(true));
  expect(cancel).toBeDisabled();
  await user.click(confirm);
  await user.click(cancel);
  expect(escape()).toBe(false);
  expect(onConfirm).toHaveBeenCalledOnce();
  expect(onCancel).toHaveBeenCalledTimes(2);
  expect(dialog).toBeVisible();

  dialog.close();
  fireEvent(dialog, new Event("close"));
  expect(dialog).toBeVisible();
  expect(within(dialog).getByRole("heading")).toHaveFocus();
  expect(onCancel).toHaveBeenCalledTimes(2);

  rerender(view());
  fireEvent(dialog, new Event("close"));
  expect(onCancel).toHaveBeenCalledTimes(2);
  dialog.close();
  fireEvent(dialog, new Event("close"));
  expect(onCancel).toHaveBeenCalledTimes(3);
});
