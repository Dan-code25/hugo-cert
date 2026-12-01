import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { SelectField } from "@/components/ui/SelectField";
import { TextField } from "@/components/ui/TextField";

it("keeps the busy action named and prevents clicks and form submission", async () => {
  const user = userEvent.setup();
  const onClick = vi.fn();
  const onSubmit = vi.fn((event) => event.preventDefault());
  render(
    <form onSubmit={onSubmit}>
      <Button type="submit" busy onClick={onClick}>
        Save changes
      </Button>
    </form>,
  );

  const button = screen.getByRole("button", { name: "Save changes" });
  expect(button).toHaveAttribute("aria-busy", "true");
  await user.click(button);
  await user.keyboard("{Enter}");
  expect(onClick).not.toHaveBeenCalled();
  expect(onSubmit).not.toHaveBeenCalled();
});

it("prevents disabled button clicks and invokes the action when enabled", async () => {
  const user = userEvent.setup();
  const onClick = vi.fn();
  const { rerender } = render(
    <Button disabled onClick={onClick}>
      Save
    </Button>,
  );
  const button = screen.getByRole("button", { name: "Save" });

  expect(button).toBeDisabled();
  await user.click(button);
  expect(onClick).not.toHaveBeenCalled();
  rerender(<Button onClick={onClick}>Save</Button>);
  await user.click(button);
  expect(onClick).toHaveBeenCalledTimes(1);
});

it("associates text field help and adds or removes the error as invalidity changes", () => {
  const { rerender } = render(
    <TextField label="Width" helpText="Use a whole number." />,
  );
  const input = screen.getByLabelText("Width");
  expect(input).toHaveAccessibleDescription("Use a whole number.");
  expect(input).not.toBeInvalid();

  rerender(
    <TextField
      label="Width"
      helpText="Use a whole number."
      error="Enter a positive width."
    />,
  );
  expect(input).toBeInvalid();
  expect(input).toHaveAccessibleDescription(
    "Enter a positive width. Use a whole number.",
  );

  rerender(<TextField label="Width" />);
  expect(input).not.toBeInvalid();
  expect(input).not.toHaveAttribute("aria-describedby");
});

it("leaves a select unset until a choice is made and exposes its error", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn((event) => event.currentTarget.value);
  render(
    <SelectField
      label="Format"
      placeholder="Choose a format"
      error="Choose a format to continue."
      onChange={onChange}
    >
      <option value="pdf">PDF</option>
    </SelectField>,
  );
  const select = screen.getByRole("combobox", { name: "Format" });
  expect(select).toHaveValue("");
  expect(select).toHaveDisplayValue("Choose a format");
  expect(select).toBeInvalid();
  expect(select).toHaveAccessibleDescription("Choose a format to continue.");

  await user.selectOptions(select, "pdf");
  expect(select).toHaveValue("pdf");
  expect(onChange).toHaveReturnedWith("pdf");
});

it("toggles a checkbox through its visible label and Space using a custom accessible name", async () => {
  const user = userEvent.setup();
  render(
    <Checkbox
      label="Include"
      ariaLabel="Include sample row"
      description="Adds this row."
      error="Review this row."
    />,
  );
  const checkbox = screen.getByRole("checkbox", { name: "Include sample row" });
  expect(checkbox).toBeInvalid();
  expect(checkbox).toHaveAccessibleDescription(
    "Review this row. Adds this row.",
  );
  expect(checkbox).not.toBeChecked();

  await user.click(screen.getByText("Include"));
  expect(checkbox).toBeChecked();
  expect(checkbox).toHaveFocus();
  await user.keyboard(" ");
  expect(checkbox).not.toBeChecked();
});
