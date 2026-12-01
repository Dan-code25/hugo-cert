import type { CertificateFont } from "@/features/certificates/types/certificate-font.types";

const baseUrl = import.meta.env.BASE_URL;
const separator = baseUrl && !baseUrl.endsWith("/") ? "/" : "";
const fontBaseUrl = `${baseUrl}${separator}fonts/`;

export const CERTIFICATE_FONTS = [
  {
    id: "montserrat",
    label: "Montserrat",
    faces: [
      {
        weight: 400,
        assetUrl: `${fontBaseUrl}montserrat/Montserrat-Regular.ttf`,
      },
      { weight: 700, assetUrl: `${fontBaseUrl}montserrat/Montserrat-Bold.ttf` },
    ],
  },
  {
    id: "open-sans",
    label: "Open Sans",
    faces: [
      { weight: 400, assetUrl: `${fontBaseUrl}open-sans/OpenSans-Regular.ttf` },
      { weight: 700, assetUrl: `${fontBaseUrl}open-sans/OpenSans-Bold.ttf` },
    ],
  },
  {
    id: "playfair-display",
    label: "Playfair Display",
    faces: [
      {
        weight: 400,
        assetUrl: `${fontBaseUrl}playfair-display/PlayfairDisplay-Regular.ttf`,
      },
      {
        weight: 700,
        assetUrl: `${fontBaseUrl}playfair-display/PlayfairDisplay-Bold.ttf`,
      },
    ],
  },
  {
    id: "lora",
    label: "Lora",
    faces: [
      { weight: 400, assetUrl: `${fontBaseUrl}lora/Lora-Regular.ttf` },
      { weight: 700, assetUrl: `${fontBaseUrl}lora/Lora-Bold.ttf` },
    ],
  },
  {
    id: "great-vibes",
    label: "Great Vibes",
    faces: [
      {
        weight: 400,
        assetUrl: `${fontBaseUrl}great-vibes/GreatVibes-Regular.ttf`,
      },
    ],
  },
] as const satisfies readonly CertificateFont[];
