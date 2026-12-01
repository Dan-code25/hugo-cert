import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
});

it.each([
  ["/", "/fonts/"],
  ["/hugo-cert", "/hugo-cert/fonts/"],
  ["/hugo-cert/", "/hugo-cert/fonts/"],
  ["./", "./fonts/"],
  ["", "fonts/"],
])(
  "resolves certificate font URLs for base %j",
  async (base, fontDirectory) => {
    vi.stubEnv("BASE_URL", base);
    vi.resetModules();
    const { CERTIFICATE_FONTS } = await import("@/features/certificates/fonts");
    const montserrat = CERTIFICATE_FONTS.find(({ id }) => id === "montserrat");
    const regular = montserrat?.faces.find(({ weight }) => weight === 400);

    expect(regular?.assetUrl).toBe(
      `${fontDirectory}montserrat/Montserrat-Regular.ttf`,
    );
  },
);
