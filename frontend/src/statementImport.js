export function parseCsvText(text) {
  const source = String(text || "").replace(/^\uFEFF/, "");
  const firstLine = source.split(/\r?\n/, 1)[0] || "";
  const delimiter = [";", ",", "\t"].sort((first, second) => (
    firstLine.split(second).length - firstLine.split(first).length
  ))[0];
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (quoted) {
      if (character === '"' && source[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        cell += character;
      }
    } else if (character === '"' && cell.length === 0) {
      quoted = true;
    } else if (character === delimiter) {
      row.push(cell);
      cell = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && source[index + 1] === "\n") index += 1;
      row.push(cell);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }
  row.push(cell);
  if (row.some((value) => value.trim())) rows.push(row);
  return { delimiter, rows };
}

export function parseOfxText(text) {
  const source = String(text || "");
  const blocks = [...source.matchAll(/<STMTTRN>([\s\S]*?)(?=<STMTTRN>|<\/BANKTRANLIST>|<\/STMTTRN>|$)/gi)];
  return blocks.map(([, block]) => {
    const field = (name) => {
      const match = block.match(new RegExp(`<${name}>([^\\r\\n<]*)`, "i"));
      return match?.[1]?.trim() || "";
    };
    const rawDate = field("DTPOSTED").slice(0, 8);
    const date = /^\d{8}$/.test(rawDate)
      ? `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`
      : "";
    const amount = Number(field("TRNAMT").replace(",", "."));
    const description = [field("NAME"), field("MEMO")].filter(Boolean).join(" · ");
    const type = inferStatementType(field("TRNTYPE")) || (amount < 0 ? "expense" : "income");
    return {
      date,
      description,
      amount: Number.isFinite(amount) ? amount : null,
      type,
      reference: field("FITID"),
    };
  });
}

export function parseStatementDate(value) {
  const input = String(value || "").trim();
  let year;
  let month;
  let day;
  let match = input.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (match) {
    [, year, month, day] = match;
  } else {
    match = input.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
    if (!match) return "";
    [, day, month, year] = match;
    if (year.length === 2) year = `20${year}`;
  }
  const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const parsed = new Date(`${iso}T12:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === iso ? iso : "";
}

export function parseStatementAmount(value) {
  let input = String(value ?? "").trim().replace(/[\s\u00a0]/g, "").replace(/[R$€£]/gi, "");
  if (!input) return null;
  let negative = false;
  if (input.startsWith("(") && input.endsWith(")")) {
    negative = true;
    input = input.slice(1, -1);
  }
  if (input.endsWith("-")) {
    negative = true;
    input = input.slice(0, -1);
  }
  if (input.startsWith("-")) {
    negative = true;
    input = input.slice(1);
  } else if (input.startsWith("+")) {
    input = input.slice(1);
  }
  const comma = input.lastIndexOf(",");
  const dot = input.lastIndexOf(".");
  if (comma >= 0 && dot >= 0) {
    const decimal = comma > dot ? "," : ".";
    const grouping = decimal === "," ? "." : ",";
    input = input.split(grouping).join("");
    if (decimal === ",") input = input.replace(",", ".");
  } else if (comma >= 0) {
    const decimalDigits = input.length - comma - 1;
    input = decimalDigits > 0 && decimalDigits <= 2
      ? input.replace(",", ".")
      : input.replace(/,/g, "");
  } else if (dot >= 0) {
    const decimalDigits = input.length - dot - 1;
    input = decimalDigits > 0 && decimalDigits <= 2
      ? input
      : input.replace(/\./g, "");
  }
  const amount = Number(input);
  return Number.isFinite(amount) ? (negative ? -Math.abs(amount) : amount) : null;
}

export function inferStatementType(value) {
  const normalized = String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
  if (/(cr[eé]d|credit|receb|entrada|income|deposit)/.test(normalized)) return "income";
  if (/(deb|debit|desp|sa[ií]da|pag|expense|withdraw)/.test(normalized)) return "expense";
  return "";
}
