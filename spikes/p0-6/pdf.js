import {
  PDFArray,
  PDFDict,
  PDFHexString,
  PDFName,
  PDFOperator,
  PDFOperatorNames,
  beginText,
  endMarkedContent,
  endText,
  setFillingRgbColor,
  setFontAndSize,
  setTextMatrix,
  showText,
} from "pdf-lib";

export function drawShapedName(page, { embedded, codes }, name, layout, x, y) {
  const { run, size, unit, display, glyphText } = layout;
  // Use the same whole-run shaping for encoding. Raw fontkit IDs are not subset CIDs.
  const gids = embedded
    .encodeText(display)
    .asString()
    .toLowerCase()
    .match(/.{4}/g);
  if (gids?.length !== run.glyphs.length || gids.includes("0000"))
    throw new Error("Subset encoding did not match the shaped run");

  const key = page.node.newFontDictionary(embedded.name, embedded.ref);
  page.pushOperators(
    // Different inputs can share a subset CID (for example fi and ﬁ).
    PDFOperator.of(PDFOperatorNames.BeginMarkedContentSequence, [
      PDFName.of("Span"),
      page.doc.context.obj({ ActualText: PDFHexString.fromText(name) }),
    ]),
    beginText(),
    setFontAndSize(key, size),
    setFillingRgbColor(176 / 255, 0, 224 / 255),
  );
  const glyphs = run.positions.map((position, index) => {
    const glyphX = x + position.xOffset * unit;
    const glyphY = y + position.yOffset * unit;
    const gid = gids[index];
    const text = glyphText[index];
    const key = `${gid}:${text}`;
    if (!codes.has(key)) {
      if (codes.size === 0xffff) throw new Error("Too many logical glyphs");
      codes.set(key, {
        id: codes.size + 1,
        gid,
        text,
        width: (run.glyphs[index].advanceWidth * unit * 1000) / size,
      });
    }
    const cid = hex16(codes.get(key).id);
    page.pushOperators(
      setTextMatrix(1, 0, 0, 1, glyphX, glyphY),
      showText(PDFHexString.of(cid)),
    );
    x += position.xAdvance * unit;
    y += position.yAdvance * unit;
    return { cid, gid, x: glyphX, y: glyphY };
  });
  page.pushOperators(endText(), endMarkedContent());
  return glyphs;
}

const hex16 = (value) => value.toString(16).padStart(4, "0");

export async function finishNameFont({ embedded, codes }) {
  await embedded.embed();
  const { context } = embedded.doc;
  const type0 = context.lookup(embedded.ref, PDFDict);
  const descendant = type0
    .lookup(PDFName.of("DescendantFonts"), PDFArray)
    .lookup(0, PDFDict);
  if (descendant.get(PDFName.of("Subtype")).toString() !== "/CIDFontType2")
    throw new Error("The fidelity spike expects TrueType subsets");

  const gidMap = new DataView(new ArrayBuffer((codes.size + 1) * 2));
  const widths = [];
  const mappings = [];
  for (const { id, gid, text, width } of codes.values()) {
    gidMap.setUint16(id * 2, Number.parseInt(gid, 16));
    widths.push(width);
    mappings.push(
      `<${hex16(id)}> <${PDFHexString.fromText(text).asString().slice(4)}>`,
    );
  }
  descendant.set(
    PDFName.of("CIDToGIDMap"),
    context.register(context.flateStream(new Uint8Array(gidMap.buffer))),
  );
  descendant.set(PDFName.of("W"), context.obj([1, widths]));

  const sections = [];
  for (let i = 0; i < mappings.length; i += 100) {
    const section = mappings.slice(i, i + 100);
    sections.push(
      `${section.length} beginbfchar\n${section.join("\n")}\nendbfchar`,
    );
  }
  const cmap = `/CIDInit /ProcSet findresource begin
12 dict begin
begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /Adobe-Identity-UCS def
/CMapType 2 def
1 begincodespacerange
<0000> <FFFF>
endcodespacerange
${sections.join("\n")}
endcmap
CMapName currentdict /CMap defineresource pop
end
end`;
  context.assign(type0.get(PDFName.of("ToUnicode")), context.flateStream(cmap));
}
