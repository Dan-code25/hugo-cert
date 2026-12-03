import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { CertificateWorkspace } from "@/features/certificates/CertificateWorkspace";
import type { CertificateWorkspaceProps } from "@/features/certificates/types/certificate-workspace.types";

const { getByRole, getByText } = screen;
const button = (name: string) => getByRole("button", { name });
const heading = (name: string) => getByRole("heading", { level: 1, name });

const props = {
  organizerEmail: "organizer@example.test",
  activeStep: "setup",
  stepReadiness: { setup: false, names: false, layout: false, preview: false },
  redirectNotice: null,
  onSelectStep: vi.fn(),
  onSignOut: vi.fn(),
} satisfies CertificateWorkspaceProps;

const setupReady = { ...props.stepReadiness, setup: true };
beforeEach(() => vi.clearAllMocks());

it("provides a keyboard skip link, workspace landmarks, and the organizer's sign-out action", async () => {
  const user = userEvent.setup();
  render(<CertificateWorkspace {...props} />);

  const main = getByRole("main");
  const banner = getByRole("banner");
  const skipLink = getByRole("link", { name: "Skip to main content" });
  expect(skipLink).toHaveAttribute("href", `#${main.id}`);
  expect(main).toHaveAttribute("id", "workspace-main");
  expect(banner.parentElement).toBe(main.parentElement);
  await user.tab();
  expect(skipLink).toHaveFocus();
  expect(within(banner).getByText(props.organizerEmail)).toBeVisible();
  await user.click(within(banner).getByRole("button", { name: "Sign out" }));
  expect(props.onSignOut).toHaveBeenCalledOnce();
  expect(getByText(/1024px/)).toBeVisible();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(getByText(/refreshing clears your work/i)).toBeVisible();
});

it("announces and focuses each new step heading only after navigation", () => {
  const { container, rerender } = render(<CertificateWorkspace {...props} />);
  const announcement = container.querySelector('[aria-live="polite"]');
  const setup = heading("Setup");
  expect(setup).not.toHaveFocus();
  expect(announcement).toBeEmptyDOMElement();

  rerender(
    <CertificateWorkspace
      {...props}
      activeStep="names"
      stepReadiness={setupReady}
    />,
  );
  expect(heading("Names")).toHaveFocus();
  expect(announcement).toHaveTextContent("Step 2 of 4: Names");
});

it("locks later steps and explains why Continue is disabled until Setup is ready", async () => {
  const user = userEvent.setup();
  const { rerender } = render(<CertificateWorkspace {...props} />);
  const steps = within(
    getByRole("navigation", { name: "Certificate workflow steps" }),
  );
  expect(
    steps.getByRole("button", { name: "Setup", current: "step" }),
  ).toBeEnabled();
  for (const name of ["Names", "Layout", "Preview & Download"]) {
    expect(steps.getByRole("button", { name })).toBeDisabled();
  }
  const next = button("Continue to names");
  const reason = "Complete Setup before continuing to Names.";
  expect(next).toBeDisabled();
  expect(next).toHaveAccessibleDescription(reason);
  expect(getByText(reason)).toBeVisible();

  rerender(<CertificateWorkspace {...props} stepReadiness={setupReady} />);
  expect(next).toBeEnabled();
  expect(screen.queryByText(reason)).not.toBeInTheDocument();
  await user.click(next);
  const names = steps.getByRole("button", { name: "Names" });
  await user.click(names);
  expect(props.onSelectStep.mock.calls).toEqual([["names"], ["names"]]);
});

it("offers Back from preview while generation remains unavailable in the shell", async () => {
  const user = userEvent.setup();
  render(
    <CertificateWorkspace
      {...props}
      activeStep="preview"
      stepReadiness={{ ...setupReady, names: true, layout: true }}
    >
      <p>Certificate review content</p>
    </CertificateWorkspace>,
  );
  expect(getByText("Certificate review content")).toBeVisible();
  const generate = button("Generate certificates");
  expect(generate).toBeDisabled();
  expect(generate).toHaveAccessibleDescription(/validated preview/i);
  await user.click(button("Back"));
  expect(props.onSelectStep).toHaveBeenCalledExactlyOnceWith("layout");
});
