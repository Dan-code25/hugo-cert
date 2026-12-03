import { expect, it } from "vitest";
import {
  certificateReducer,
  initialCertificateSessionState as initial,
  resolveAccessibleStep,
} from "@/features/certificates/state/certificate-reducer";

it.each(["", " \t "])("ignores an empty owner ID (%j)", (userId) => {
  const state = certificateReducer(initial, { type: "record_work", userId });
  expect(state).toBe(initial);
  expect(state).toMatchObject({
    ownerUserId: null,
    hasWork: false,
    revision: 0,
  });
});

it("locks ownership on first work and increases revisions through reset", () => {
  const claimed = certificateReducer(initial, {
    type: "record_work",
    userId: " organizer-a \t",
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

it.each([
  ["names", "setup"],
  ["layout", "setup"],
  ["preview", "setup"],
  ["layout", "names"],
  ["preview", "names"],
] as const)("redirects %s to unmet %s", (step, prerequisite) => {
  const state = certificateReducer(initial, {
    type: "set_step_readiness",
    step: "setup",
    ready: prerequisite === "names",
  });
  expect(resolveAccessibleStep(state, step)).toEqual({
    step: prerequisite,
    redirectedFrom: step,
    reason: expect.stringMatching(new RegExp(prerequisite, "i")),
  });
  expect(certificateReducer(state, { type: "set_step", step }).activeStep).toBe(
    prerequisite,
  );
});

it("retains work on Back and blocks forward entry when layout becomes unready", () => {
  const edited = certificateReducer(initial, {
    type: "record_work",
    userId: "organizer-a",
    stepReadiness: { setup: true, names: true, layout: true },
  });
  const preview = certificateReducer(edited, {
    type: "set_step",
    step: "preview",
  });
  const blocked = certificateReducer(preview, {
    type: "set_step_readiness",
    step: "layout",
    ready: false,
  });
  expect(blocked).toEqual({
    ...preview,
    stepReadiness: { ...preview.stepReadiness, layout: false },
    revision: preview.revision + 1,
  });
  expect(resolveAccessibleStep(blocked, "preview").step).toBe("layout");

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
