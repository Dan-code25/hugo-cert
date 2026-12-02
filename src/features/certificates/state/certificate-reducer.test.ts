import { expect, it } from "vitest";
import {
  certificateReducer,
  initialCertificateSessionState as initial,
  resolveAccessibleStep,
} from "@/features/certificates/state/certificate-reducer";

it("locks ownership on first work and increases revisions through reset", () => {
  const claimed = certificateReducer(initial, {
    type: "record_work",
    userId: "organizer-a",
  });
  const edited = certificateReducer(claimed, {
    type: "record_work",
    userId: "organizer-b",
  });
  const ready = certificateReducer(edited, {
    type: "set_step_readiness",
    step: "names",
    ready: true,
  });
  const reset = certificateReducer(ready, { type: "reset_session" });
  const newWork = certificateReducer(reset, {
    type: "record_work",
    userId: "organizer-b",
  });

  expect(
    [initial, claimed, edited, ready, reset, newWork].map((s) => s.revision),
  ).toEqual([0, 1, 2, 3, 4, 5]);
  expect(claimed.ownerUserId).toBe("organizer-a");
  expect(edited.ownerUserId).toBe("organizer-a");
  expect(edited.hasWork).toBe(true);
  expect(newWork.ownerUserId).toBe("organizer-b");
});

it.each(["layout", "preview"] as const)(
  "redirects a direct jump to %s to the first unmet prerequisite",
  (requestedStep) => {
    const setupReady = certificateReducer(initial, {
      type: "set_step_readiness",
      step: "setup",
      ready: true,
    });

    expect(resolveAccessibleStep(initial, requestedStep)).toEqual({
      step: "setup",
      redirectedFrom: requestedStep,
      reason: expect.stringContaining("Setup"),
    });
    expect(resolveAccessibleStep(setupReady, requestedStep)).toEqual({
      step: "names",
      redirectedFrom: requestedStep,
      reason: expect.stringContaining("Names"),
    });
    expect(
      certificateReducer(setupReady, { type: "set_step", step: requestedStep })
        .activeStep,
    ).toBe("names");
  },
);

it("allows Back to completed steps and Setup without changing work or revision", () => {
  const edited = certificateReducer(initial, {
    type: "record_work",
    userId: "organizer-a",
    stepReadiness: { setup: true, names: true, layout: true },
  });
  const preview = certificateReducer(edited, {
    type: "set_step",
    step: "preview",
  });
  const layout = certificateReducer(preview, {
    type: "set_step",
    step: "layout",
  });
  const setup = certificateReducer(layout, { type: "set_step", step: "setup" });

  expect(preview.activeStep).toBe("preview");
  expect(layout.activeStep).toBe("layout");
  expect(setup).toEqual(edited);
  expect(resolveAccessibleStep(setup, "preview")).toEqual({
    step: "preview",
    redirectedFrom: null,
    reason: null,
  });
});
