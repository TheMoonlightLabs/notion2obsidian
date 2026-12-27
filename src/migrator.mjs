// Notion2Obsidian — Pure Zero-Dependency Notion Export -> Clean Obsidian Vault Engine

const NOTION_UUID_RE = /\s+[0-9a-f]{32}(?=\.[^./\\]+$|[/\\]|$)/gi;

export function stripNotionUuid(pathOrName) {
  return String(pathOrName || "").replace(NOTION_UUID_RE, "").trim();
}

export function rewriteNotionLinks(markdown) {
  let text = String(markdown || "").replace(/\[([^\]]+)\]\(([^)]+)\)/g, (full, label, rawTarget) => {
    const target = rawTarget.trim();
    if (/^(https?:|mailto:|#)/i.test(target)) return full;
    if (!/\.md($|#)/i.test(target)) return full;

    const [filePart, anchorPart] = target.split("#");
    let decoded = filePart;
    try {
      decoded = decodeURIComponent(filePart);
    } catch {
      decoded = filePart;
    }
    const baseName = decoded.split("/").pop().replace(/\.md$/i, "");
    const cleanName = stripNotionUuid(baseName);
    const anchor = anchorPart ? `#${anchorPart}` : "";
    const cleanLabel = label.trim();

    if (cleanLabel === cleanName || !cleanLabel) {
      return `[[${cleanName}${anchor}]]`;
    }
    return `[[${cleanName}${anchor}|${cleanLabel}]]`;
  });

  // Clean Notion UUIDs from local image embeds: ![alt](path/name UUID.ext)
  text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (full, alt, rawTarget) => {
    const target = rawTarget.trim();
    if (/^(https?:|data:)/i.test(target)) return full;
    let decoded = target;
    try {
      decoded = decodeURIComponent(target);
    } catch {
      decoded = target;
    }
    const cleanTarget = stripNotionUuid(decoded);
    return `![${alt}](${cleanTarget})`;
  });

  return text;
}

export function parseCsvRows(csvText) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  const text = String(csvText || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) rows.push(row);
  }
  return rows;
}

function yamlEscape(val) {
  const s = String(val ?? "");
  if (/[:#\n"'[\]{},&*!?|<>=%@`]/.test(s) || s.trim() !== s || s === "") {
    return JSON.stringify(s);
  }
  return s;
}

export function csvToObsidianNotes(csvText) {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "field");

  return rows.slice(1).map((cols, idx) => {
    const title = stripNotionUuid(cols[0] || `Untitled ${idx + 1}`) || `Untitled ${idx + 1}`;
    const filename = `${title.replace(/[<>:"/\\|?*]+/g, "-").trim()}.md`;
    const fmLines = ["---"];
    headers.forEach((key, colIdx) => {
      fmLines.push(`${key}: ${yamlEscape(cols[colIdx] ?? "")}`);
    });
    fmLines.push("---", "", `# ${title}`, "");
    return { title, filename, content: fmLines.join("\n") };
  });
}
