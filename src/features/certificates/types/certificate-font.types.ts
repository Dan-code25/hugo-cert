export interface CertificateFont {
  readonly id: string;
  readonly label: string;
  readonly faces: readonly {
    readonly weight: 400 | 700;
    readonly assetUrl: string;
  }[];
}
