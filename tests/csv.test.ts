import { describe, expect, it } from "vitest";
import { escapeCsvCell, toCsv } from "../src/lib/csv";

describe("CSV escaping", () => {
  it("neutralizes formula-injection prefixes", () => {
    expect(escapeCsvCell("=CMD()")).toBe("'=CMD()");
    expect(escapeCsvCell("+1+1")).toBe("'+1+1");
    expect(escapeCsvCell("-2+3")).toBe("'-2+3");
    expect(escapeCsvCell("@SUM(A1)")).toBe("'@SUM(A1)");
  });

  it("quotes commas and quotes, and writes a UTF-8 BOM", () => {
    expect(escapeCsvCell('Padaria "Central", loja 2')).toBe('"Padaria ""Central"", loja 2"');
    const csv = toCsv(["Descrição"], [["Salário"]]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("Descrição");
  });
});
