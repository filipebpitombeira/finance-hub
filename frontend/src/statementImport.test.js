import { inferStatementType, parseCsvText, parseOfxText, parseStatementAmount, parseStatementDate } from "./statementImport";

test("parses quoted CSV columns and escaped quote characters", () => {
  const parsed = parseCsvText('\uFEFFData;Descrição;Valor\r\n01/11/2026;"Compra; ""especial""";-12,50');
  expect(parsed.delimiter).toBe(";");
  expect(parsed.rows).toEqual([
    ["Data", "Descrição", "Valor"],
    ["01/11/2026", 'Compra; "especial"', "-12,50"],
  ]);
});

test("parses OFX statement records and their dates and signed amounts", () => {
  const rows = parseOfxText([
    "<OFX><BANKTRANLIST>",
    "<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261104120000<TRNAMT>-45.70<FITID>TX-1<NAME>Farmácia</STMTTRN>",
    "<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261105120000<TRNAMT>120.00<FITID>TX-2<MEMO>Reembolso</STMTTRN>",
    "<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261106120000<TRNAMT>3.00<FITID>TX-3<NAME>Tarifa</STMTTRN>",
    "</BANKTRANLIST></OFX>",
  ].join(""));
  expect(rows).toEqual([
    { date: "2026-11-04", description: "Farmácia", amount: -45.7, type: "expense", reference: "TX-1" },
    { date: "2026-11-05", description: "Reembolso", amount: 120, type: "income", reference: "TX-2" },
    { date: "2026-11-06", description: "Tarifa", amount: 3, type: "expense", reference: "TX-3" },
  ]);
});

test("normalizes Brazilian and international amounts and validates dates", () => {
  expect(parseStatementAmount("R$ 1.234,56")).toBe(1234.56);
  expect(parseStatementAmount("(1,234.56)")).toBe(-1234.56);
  expect(parseStatementAmount("12,50-")).toBe(-12.5);
  expect(parseStatementDate("2026-11-04")).toBe("2026-11-04");
  expect(parseStatementDate("04/11/2026")).toBe("2026-11-04");
  expect(parseStatementDate("31/02/2026")).toBe("");
  expect(inferStatementType("Crédito")).toBe("income");
  expect(inferStatementType("Débito")).toBe("expense");
});
