import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { FileDropZone } from "@/components/ui/FileDropZone";
import { Pagination } from "@/components/ui/Pagination";
import { ProgressBar } from "@/components/ui/ProgressBar";

const file = new File(["item"], "sample.csv", { type: "text/csv" });

it("opens the file input from the keyboard and allows the same file twice", async () => {
  const user = userEvent.setup();
  const onFileSelect = vi.fn();
  render(
    <FileDropZone
      label="Source file"
      description="CSV only. Files stay in this browser."
      accept=".csv"
      onFileSelect={onFileSelect}
    />,
  );
  const input = screen.getByLabelText("Source file", { selector: "input" });
  const button = screen.getByRole("button", { name: "Choose file" });
  const openPicker = vi.spyOn(input, "click");
  expect(button).toHaveAccessibleDescription(/CSV only/);
  expect(input).toHaveAttribute("accept", ".csv");

  await user.tab();
  expect(button).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(openPicker).toHaveBeenCalledOnce();
  await user.upload(input, file);
  await user.upload(input, file);
  expect(onFileSelect.mock.calls).toEqual([[file], [file]]);
});

it("takes the first dropped file and blocks picker and drop during inspection or disablement", async () => {
  const user = userEvent.setup();
  const onFileSelect = vi.fn();
  const props = { label: "Source file", onFileSelect };
  const { rerender } = render(<FileDropZone {...props} />);
  const zone = screen.getByRole("group", { name: "Source file" });
  const input = screen.getByLabelText("Source file", { selector: "input" });
  const dataTransfer = { files: [file, new File([], "another.csv")] };

  fireEvent.drop(zone, { dataTransfer });
  expect(onFileSelect).toHaveBeenCalledExactlyOnceWith(file);

  for (const state of [{ status: "inspecting" as const }, { disabled: true }]) {
    rerender(<FileDropZone {...props} {...state} />);
    expect(screen.getByRole("button")).toBeDisabled();
    expect(input).toBeDisabled();
    await user.upload(input, file);
    fireEvent.drop(zone, { dataTransfer });
    expect(onFileSelect).toHaveBeenCalledTimes(1);
  }
});

it("shows the accepted summary and links a rejected file error to the picker", () => {
  const props = { label: "Source file", onFileSelect: vi.fn() };
  const { rerender } = render(
    <FileDropZone {...props} status="accepted" acceptedSummary="sample.csv" />,
  );
  expect(screen.getByRole("status")).toHaveTextContent("sample.csv");
  expect(screen.getByRole("button", { name: "Replace file" })).toBeEnabled();

  rerender(<FileDropZone {...props} status="rejected" error="Choose a CSV." />);
  expect(screen.getByRole("alert")).toHaveTextContent("Choose a CSV.");
  expect(
    screen.getByRole("button", { name: "Choose file" }),
  ).toHaveAccessibleDescription("Choose a CSV.");
});

it("shows page ranges and only requests available pages after clamping", async () => {
  const user = userEvent.setup();
  const onPageChange = vi.fn();
  const props = { pageSize: 50, totalItems: 120, onPageChange };
  const { rerender } = render(<Pagination {...props} page={1} />);
  const previous = screen.getByRole("button", { name: "Previous" });
  const next = screen.getByRole("button", { name: "Next" });

  expect(screen.getByRole("navigation", { name: "Pagination" })).toBeVisible();
  expect(screen.getByText("Showing 1–50 of 120")).toBeVisible();
  expect(screen.getByText("Page 1 of 3")).toBeVisible();
  expect(previous).toBeDisabled();
  await user.click(previous);
  await user.click(next);

  rerender(<Pagination {...props} page={99} />);
  expect(screen.getByText("Showing 101–120 of 120")).toBeVisible();
  expect(screen.getByText("Page 3 of 3")).toBeVisible();
  expect(next).toBeDisabled();
  await user.click(next);
  await user.click(previous);
  expect(onPageChange.mock.calls).toEqual([[2], [2]]);
});

it("disables both pagination actions for an empty result or disabled control", () => {
  const props = { page: 2, pageSize: 50, onPageChange: vi.fn() };
  const { rerender } = render(<Pagination {...props} totalItems={0} />);
  expect(screen.getByText("No items")).toBeVisible();
  expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();

  rerender(<Pagination {...props} totalItems={120} disabled />);
  expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
});

it("exposes real counts and keeps count updates out of the live phase announcement", () => {
  const { rerender } = render(<ProgressBar phaseLabel="Preparing" />);
  const progress = screen.getByRole("progressbar", { name: "Preparing" });
  expect(progress).not.toHaveAttribute("aria-valuemin");
  expect(progress).not.toHaveAttribute("aria-valuenow");
  expect(progress).not.toHaveAttribute("aria-valuemax");

  rerender(<ProgressBar phaseLabel="Generating" value={12} max={100} />);
  expect(progress).toHaveAccessibleName("Generating");
  expect(progress).toHaveAttribute("aria-valuemin", "0");
  expect(progress).toHaveAttribute("aria-valuenow", "12");
  expect(progress).toHaveAttribute("aria-valuemax", "100");
  expect(screen.getByRole("status")).toHaveTextContent(/^Generating$/);
  expect(screen.getByText("12 of 100")).toBeVisible();

  rerender(<ProgressBar phaseLabel="Generating" value={13} max={100} />);
  expect(screen.getByRole("status")).toHaveTextContent(/^Generating$/);
  expect(screen.getByText("13 of 100")).toBeVisible();
});

it("calls Cancel once and blocks further clicks while canceling", async () => {
  const user = userEvent.setup();
  const props = { phaseLabel: "Packaging ZIP", onCancel: vi.fn() };
  const { rerender } = render(<ProgressBar {...props} />);
  await user.click(screen.getByRole("button", { name: "Cancel" }));

  rerender(<ProgressBar {...props} canceling />);
  const canceling = screen.getByRole("button", { name: "Canceling…" });
  expect(canceling).toHaveAttribute("aria-busy", "true");
  expect(screen.getByRole("status")).toHaveTextContent("Canceling…");
  await user.click(canceling);
  expect(props.onCancel).toHaveBeenCalledOnce();
});
