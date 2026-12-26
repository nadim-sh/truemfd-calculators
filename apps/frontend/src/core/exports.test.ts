import { describe, expect, it } from "vitest";
import { pdfText, wrapParts } from "./exports";

describe("PDF export text", () => {
  it("writes Rs, because the PDF font has no rupee sign", () => {
    expect(pdfText("Extra gain vs Flat SIP: \u20B93,38,445")).toBe("Extra gain vs Flat SIP: Rs 3,38,445");
  });

  it("breaks long rows between fields and keeps every figure whole", () => {
    const parts = ["Year: 1", "Monthly SIP: Rs 10,000", "Annual investment: Rs 1,20,000", "Cumulative invested: Rs 1,20,000", "Gain: Rs 8,093"];
    const lines = wrapParts(parts, 85);
    expect(lines).toHaveLength(2);
    expect(lines.join(" | ")).toBe(parts.join(" | "));
  });
});
