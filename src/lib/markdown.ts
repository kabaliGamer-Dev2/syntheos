import { Fragment, createElement, type ReactNode } from "react";

/**
 * Hand-written, dependency-free Markdown renderer that returns React nodes.
 *
 * Safety model: every character of model output is rendered as a React text
 * node — there is no `dangerouslySetInnerHTML` path anywhere, so raw HTML in a
 * document (including event-handler payloads) displays as literal text instead
 * of executing. Link targets are scheme-whitelisted (http/https/mailto); any
 * other scheme is rendered as plain text with the URL visible.
 *
 * Supported: headings (#…######), paragraphs, ordered/unordered lists with one
 * nesting level, tables (GFM separator row), fenced code, inline code, bold,
 * italic, links, blockquotes and horizontal rules.
 */

/**
 * Inline token pattern. Underscore emphasis requires word boundaries so that
 * code identifiers in generated documents (`session_id`, `duration_weeks`,
 * `why_fits`) survive verbatim instead of collapsing their underscores.
 * Both `__bold__` and `_italic_` use the same boundary rule; `*` emphasis does
 * not need it (no identifier uses asterisks).
 */
// Link target allowing one level of parentheses (e.g. Wikipedia URLs).
const URL_INNER = String.raw`[^()\s]*(?:\([^()\s]*\)[^()\s]*)*`;
const INLINE_PATTERN =
  /(\*\*[^*\n]+\*\*|(?<![A-Za-z0-9_])__[^_\n]+__(?![A-Za-z0-9_])|\*[^*\n]+\*|(?<![A-Za-z0-9_])_[^_\n]+_(?![A-Za-z0-9_])|`[^`\n]+`|!\[[^\]\n]*\]\([^()\s]*(?:\([^()\s]*\)[^()\s]*)*\)|\[[^\]\n]+\]\([^()\s]*(?:\([^()\s]*\)[^()\s]*)*\))/g;
const IMAGE_TOKEN = new RegExp(String.raw`^!\[([^\]]*)\]\((${URL_INNER})\)$`);
const LINK_TOKEN = new RegExp(String.raw`^\[([^\]]+)\]\((${URL_INNER})\)$`);
const SAFE_SCHEME = /^(https?:\/\/|mailto:)/i;

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = new RegExp(INLINE_PATTERN.source, "g");
  let lastIndex = 0;
  let tokenIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index));
    const token = match[0];
    const tokenKey = `${keyPrefix}-${tokenIndex}`;
    tokenIndex += 1;

    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      nodes.push(createElement("strong", { key: tokenKey }, renderInline(token.slice(2, -2), tokenKey)));
    } else if (token.startsWith("__") && token.endsWith("__") && token.length > 4) {
      nodes.push(createElement("strong", { key: tokenKey }, renderInline(token.slice(2, -2), tokenKey)));
    } else if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      nodes.push(createElement("code", { key: tokenKey }, token.slice(1, -1)));
    } else if (token.startsWith("_") && token.endsWith("_") && token.length > 2) {
      nodes.push(createElement("em", { key: tokenKey }, renderInline(token.slice(1, -1), tokenKey)));
    } else if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
      nodes.push(createElement("em", { key: tokenKey }, renderInline(token.slice(1, -1), tokenKey)));
    } else if (token.startsWith("![")) {
      const image = IMAGE_TOKEN.exec(token);
      nodes.push(image ? `${image[1]} (${image[2]})` : token);
    } else if (token.startsWith("[")) {
      const link = LINK_TOKEN.exec(token);
      if (link && SAFE_SCHEME.test(link[2])) {
        const external = /^https?:\/\//i.test(link[2]);
        nodes.push(
          createElement(
            "a",
            {
              key: tokenKey,
              href: link[2],
              target: external ? "_blank" : undefined,
              rel: external ? "noreferrer noopener" : undefined,
            },
            renderInline(link[1], tokenKey),
          ),
        );
      } else if (link) {
        nodes.push(`${link[1]} (${link[2]})`);
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(token);
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

const HEADING_TAGS = { 2: "h2", 3: "h3", 4: "h4", 5: "h5", 6: "h6" } as const;

function isHr(line: string): boolean {
  const compact = line.trim().replace(/\s/g, "");
  return /^(-{3,}|\*{3,}|_{3,})$/.test(compact);
}

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const cells = splitRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{1,}:?$/.test(cell));
}

function startsBlock(lines: string[], index: number): boolean {
  const line = lines[index];
  if (/^\s*```/.test(line)) return true;
  if (/^\s{0,3}#{1,6}\s/.test(line)) return true;
  if (isHr(line)) return true;
  if (/^\s{0,3}>/.test(line)) return true;
  if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) return true;
  if (line.includes("|") && index + 1 < lines.length && isTableSeparator(lines[index + 1])) return true;
  return false;
}

interface ListItem {
  text: string;
  children: string[];
}

function parseList(lines: string[], start: number): { node: ReactNode; next: number } {
  const ordered = /^\s*\d+[.)]\s+/.test(lines[start]);
  const items: ListItem[] = [];
  let index = start;
  while (index < lines.length) {
    const match = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(lines[index]);
    if (!match) break;
    const indent = match[1].replace(/\t/g, "  ").length;
    const markerOrdered = /^\d/.test(match[2]);
    if (indent === 0 && markerOrdered !== ordered) break;
    if (indent >= 2 && items.length > 0) {
      items[items.length - 1].children.push(match[3]);
    } else {
      items.push({ text: match[3], children: [] });
    }
    index += 1;
  }

  const listKey = `list-${start}`;
  const children = items.map((item, itemIndex) => {
    const itemKey = `${listKey}-${itemIndex}`;
    const nested =
      item.children.length > 0
        ? createElement(
            "ul",
            { key: `${itemKey}-nested`, className: "if-md__nested" },
            item.children.map((child, childIndex) => {
              const childKey = `${itemKey}-n${childIndex}`;
              return createElement("li", { key: childKey }, renderInline(child, childKey));
            }),
          )
        : null;
    return createElement(
      "li",
      { key: itemKey },
      renderInline(item.text, itemKey),
      nested,
    );
  });

  return {
    node: createElement(ordered ? "ol" : "ul", { key: listKey, className: "if-md__list" }, children),
    next: index,
  };
}

export function renderMarkdown(source: string): ReactNode {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let index = 0;
  let blockIndex = 0;
  const nextKey = (): string => {
    blockIndex += 1;
    return `md-${blockIndex}`;
  };

  while (index < lines.length) {
    const line = lines[index];
    if (line.trim() === "") {
      index += 1;
      continue;
    }

    // Fenced code block — rendered verbatim, no inline parsing inside.
    if (/^\s*```/.test(line)) {
      const language = /^\s*```([\w+#.-]*)/.exec(line)?.[1] ?? "";
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !/^\s*```/.test(lines[index])) {
        codeLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push(
        createElement(
          "pre",
          { key: nextKey(), className: "if-md__code" },
          createElement("code", language ? { className: `language-${language}` } : null, codeLines.join("\n")),
        ),
      );
      continue;
    }

    if (isHr(line)) {
      blocks.push(createElement("hr", { key: nextKey() }));
      index += 1;
      continue;
    }

    const heading = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (heading) {
      // Shift levels down: the view owns the single h1, so # maps to h2.
      const level = Math.min(heading[1].length + 1, 6) as keyof typeof HEADING_TAGS;
      const key = nextKey();
      blocks.push(createElement(HEADING_TAGS[level], { key }, renderInline(heading[2], key)));
      index += 1;
      continue;
    }

    if (line.includes("|") && index + 1 < lines.length && isTableSeparator(lines[index + 1])) {
      const header = splitRow(line);
      index += 2;
      const rows: string[][] = [];
      while (index < lines.length && lines[index].trim() !== "" && lines[index].includes("|")) {
        rows.push(splitRow(lines[index]));
        index += 1;
      }
      const tableKey = nextKey();
      blocks.push(
        createElement(
          "div",
          {
            key: tableKey,
            className: "if-md__table-wrap",
            tabIndex: 0,
            role: "group",
            "aria-label": "Table, scrollable",
          },
          createElement(
            "table",
            null,
            createElement(
              "thead",
              null,
              createElement(
                "tr",
                null,
                header.map((cell, cellIndex) =>
                  createElement(
                    "th",
                    { key: `${tableKey}-h${cellIndex}`, scope: "col" },
                    renderInline(cell, `${tableKey}-h${cellIndex}`),
                  ),
                ),
              ),
            ),
            createElement(
              "tbody",
              null,
              rows.map((row, rowIndex) =>
                createElement(
                  "tr",
                  { key: `${tableKey}-r${rowIndex}` },
                  row.map((cell, cellIndex) =>
                    createElement(
                      "td",
                      { key: `${tableKey}-r${rowIndex}c${cellIndex}` },
                      renderInline(cell, `${tableKey}-r${rowIndex}c${cellIndex}`),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
      continue;
    }

    if (/^\s{0,3}>/.test(line)) {
      const quoteLines: string[] = [];
      while (index < lines.length && /^\s{0,3}>/.test(lines[index])) {
        quoteLines.push(lines[index].replace(/^\s{0,3}>\s?/, ""));
        index += 1;
      }
      const key = nextKey();
      blocks.push(
        createElement("blockquote", { key }, renderInline(quoteLines.join(" "), key)),
      );
      continue;
    }

    if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) {
      const parsed = parseList(lines, index);
      blocks.push(parsed.node);
      index = parsed.next;
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length && lines[index].trim() !== "") {
      if (paragraph.length > 0 && startsBlock(lines, index)) break;
      paragraph.push(lines[index].trim());
      index += 1;
    }
    if (paragraph.length > 0) {
      const key = nextKey();
      blocks.push(createElement("p", { key }, renderInline(paragraph.join(" "), key)));
    } else {
      index += 1;
    }
  }

  return createElement(Fragment, null, ...blocks);
}
