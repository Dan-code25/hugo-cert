import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useCertificateSession } from "@/features/certificates/hooks/use-certificate-session";
import { CertificateSessionProvider } from "@/features/certificates/state/CertificateSessionProvider";

const revokeObjectURL = vi.fn();

beforeEach(() => {
  revokeObjectURL.mockClear();
  vi.stubGlobal(
    "URL",
    class extends URL {
      static revokeObjectURL = revokeObjectURL;
    },
  );
});

afterEach(() => vi.unstubAllGlobals());

const renderSession = () =>
  renderHook(useCertificateSession, { wrapper: CertificateSessionProvider });

it("revokes each registered URL at most once and ignores unregistered URLs", () => {
  const { result, unmount } = renderSession();
  const { registerObjectUrl, revokeObjectUrl } = result.current;

  revokeObjectUrl("blob:unregistered");
  registerObjectUrl("blob:template");
  registerObjectUrl("blob:template");
  revokeObjectUrl("blob:template");
  revokeObjectUrl("blob:template");
  unmount();

  expect(revokeObjectURL.mock.calls).toEqual([["blob:template"]]);
});

it("synchronously revokes all URLs on reset and clears work without reusing a revision", () => {
  const { result, unmount } = renderSession();
  const { state: initial } = result.current;
  act(() => {
    result.current.recordWork("organizer-a", { setup: true });
    result.current.setStepReadiness("names", true);
    result.current.setStep("layout");
  });
  expect(result.current.state.activeStep).toBe("layout");
  expect(result.current.resolveStep("layout").step).toBe("layout");
  const revision = result.current.state.revision;

  result.current.registerObjectUrl("blob:template");
  result.current.registerObjectUrl("blob:output");
  act(() => {
    result.current.resetSession();
    expect(revokeObjectURL).toHaveBeenCalledTimes(2);
  });

  expect(result.current.state).toEqual({
    ...initial,
    ownerUserId: null,
    activeStep: "setup",
    hasWork: false,
    revision: revision + 1,
  });
  expect(result.current.resolveStep("layout").step).toBe("setup");
  unmount();
  expect(revokeObjectURL.mock.calls).toEqual([
    ["blob:template"],
    ["blob:output"],
  ]);
});

it("keeps the session and registered URLs across StrictMode rerenders", () => {
  const { result, rerender, unmount } = renderHook(useCertificateSession, {
    wrapper: CertificateSessionProvider,
    reactStrictMode: true,
  });
  const session = result.current;
  session.registerObjectUrl("blob:template");
  rerender();
  expect(result.current).toBe(session);
  expect(revokeObjectURL).not.toHaveBeenCalled();

  unmount();

  expect(revokeObjectURL.mock.calls).toEqual([["blob:template"]]);
});

it("throws a clear error when the hook is used outside the provider", () => {
  expect(() => renderHook(useCertificateSession)).toThrow(
    /useCertificateSession.*CertificateSessionProvider/,
  );
});
