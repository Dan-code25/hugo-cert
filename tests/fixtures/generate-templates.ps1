#Requires -Version 5.1
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Drawing.Drawing2D;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;

public static class SyntheticTemplates {
  public static void Generate(string directory) {
    SaveTemplate(Path.Combine(directory, "template-a4-landscape.png"), 3508, 2480, ImageFormat.Png);
    SaveTemplate(Path.Combine(directory, "template-a4-portrait.jpg"), 2480, 3508, ImageFormat.Jpeg);
  }

  private static void SaveTemplate(string path, int width, int height, ImageFormat format) {
    using (var bitmap = new Bitmap(width, height, PixelFormat.Format24bppRgb)) {
      bitmap.SetResolution(300, 300);
      AddPaperTexture(bitmap);
      DrawOrnaments(bitmap);
      if (format.Equals(ImageFormat.Jpeg)) {
        var encoder = ImageCodecInfo.GetImageEncoders().Single(codec => codec.FormatID == format.Guid);
        using (var parameters = new EncoderParameters(1)) {
          parameters.Param[0] = new EncoderParameter(Encoder.Quality, 97L);
          bitmap.Save(path, encoder, parameters);
        }
      } else {
        bitmap.Save(path, format);
      }
    }
  }

  private static void AddPaperTexture(Bitmap bitmap) {
    var bounds = new Rectangle(0, 0, bitmap.Width, bitmap.Height);
    var data = bitmap.LockBits(bounds, ImageLockMode.WriteOnly, bitmap.PixelFormat);
    try {
      var pixels = new byte[data.Stride * bounds.Height];
      // A fixed paper grain gives the benchmark a realistic compressed PNG size.
      var random = new Random(1205);
      for (int y = 0; y < bounds.Height; y++) {
        for (int x = 0; x < bounds.Width; x++) {
          int offset = y * data.Stride + x * 3;
          int grain = random.Next(8);
          pixels[offset] = (byte)(225 + grain);
          pixels[offset + 1] = (byte)(237 + grain);
          pixels[offset + 2] = (byte)(245 + grain);
        }
      }
      Marshal.Copy(pixels, 0, data.Scan0, pixels.Length);
    } finally {
      bitmap.UnlockBits(data);
    }
  }

  private static void DrawOrnaments(Bitmap bitmap) {
    int width = bitmap.Width;
    int height = bitmap.Height;
    using (var canvas = Graphics.FromImage(bitmap))
    using (var navy = new Pen(Color.FromArgb(38, 52, 77), 26))
    using (var gold = new Pen(Color.FromArgb(165, 111, 46), 5))
    using (var ink = new SolidBrush(navy.Color))
    using (var accent = new SolidBrush(gold.Color)) {
      canvas.SmoothingMode = SmoothingMode.AntiAlias;
      canvas.DrawRectangle(navy, 75, 75, width - 150, height - 150);
      canvas.DrawRectangle(gold, 111, 111, width - 222, height - 222);
      foreach (int x in new[] { 132, width - 222 }) {
        foreach (int y in new[] { 132, height - 222 }) {
          canvas.FillRectangle(ink, x, y, 90, 90);
          canvas.FillEllipse(accent, x + 27, y + 27, 36, 36);
        }
      }

      // Leave the central area open for the name overlay.
      canvas.FillEllipse(ink, width / 2 - 86, height / 4 - 86, 172, 172);
      canvas.DrawEllipse(gold, width / 2 - 68, height / 4 - 68, 136, 136);
      canvas.DrawLine(gold, width / 5, height * 2 / 3, width * 4 / 5, height * 2 / 3);
      canvas.DrawLine(gold, width / 4, height * 4 / 5, width * 2 / 5, height * 4 / 5);
      canvas.DrawLine(gold, width * 3 / 5, height * 4 / 5, width * 3 / 4, height * 4 / 5);
    }
  }
}
'@

[SyntheticTemplates]::Generate($PSScriptRoot)
