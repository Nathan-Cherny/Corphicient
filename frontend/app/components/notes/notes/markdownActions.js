// Pure text helpers behind the note editor toolbar.
//
// Every function takes the textarea state `{ value, start, end }` (the text and
// the selection range) and returns the next state in the same shape, or `null`
// when there is nothing to do. They never touch the DOM, so the component only
// has to apply the result and restore the selection.

// ---------------------------------------------------------------------------
// Line helpers
// ---------------------------------------------------------------------------

// Start/end index of every line touched by the selection.
function lineRange(value, start, end) {
  const lineStart = value.lastIndexOf("\n", start - 1) + 1;
  // A selection that ends right after a newline shouldn't pull in the next line.
  const searchFrom = end > start && value[end - 1] === "\n" ? end - 1 : end;
  let lineEnd = value.indexOf("\n", searchFrom);
  if (lineEnd === -1) lineEnd = value.length;
  return [lineStart, lineEnd];
}

// ---------------------------------------------------------------------------
// Inline formatting (bold, italic, strikethrough, inline code)
// ---------------------------------------------------------------------------

// Characters used by inline formatting markers.
const MARKER_CHAR = /[*_~`]/;

// Wraps the selection in `before`/`after`. If it is already wrapped (markers
// inside or just outside the selection) the markers are removed instead.
// With no selection a placeholder is inserted and selected, ready to type over.
export function wrapSelection(
  { value, start, end },
  before,
  after = before,
  placeholder = "text",
) {
  const selected = value.slice(start, end);

  // Markers are part of the selection: "**bold**" -> "bold"
  if (
    selected.length >= before.length + after.length &&
    selected.startsWith(before) &&
    selected.endsWith(after)
  ) {
    const inner = selected.slice(before.length, selected.length - after.length);
    return {
      value: value.slice(0, start) + inner + value.slice(end),
      start,
      end: start + inner.length,
    };
  }

  // Markers sit just outside the selection: **|bold|** -> |bold|
  // Other formatting markers may sit between them and the selection, so
  // "bold" inside **_bold_** can still be un-bolded to get _bold_.
  let runStart = start;
  while (runStart > 0 && MARKER_CHAR.test(value[runStart - 1])) runStart--;
  let runEnd = end;
  while (runEnd < value.length && MARKER_CHAR.test(value[runEnd])) runEnd++;

  const left = value.slice(runStart, start);
  const right = value.slice(end, runEnd);
  const leftAt = left.indexOf(before);
  const rightAt = right.lastIndexOf(after);

  if (leftAt !== -1 && rightAt !== -1) {
    const newLeft = left.slice(0, leftAt) + left.slice(leftAt + before.length);
    const newRight =
      right.slice(0, rightAt) + right.slice(rightAt + after.length);
    return {
      value:
        value.slice(0, runStart) +
        newLeft +
        selected +
        newRight +
        value.slice(runEnd),
      start: runStart + newLeft.length,
      end: runStart + newLeft.length + selected.length,
    };
  }

  const inner = selected || placeholder;
  return {
    value: value.slice(0, start) + before + inner + after + value.slice(end),
    start: start + before.length,
    end: start + before.length + inner.length,
  };
}

// Inline code for a single line, a fenced block when the selection spans lines.
export function toggleCode(state) {
  const { value, start, end } = state;
  const selected = value.slice(start, end);

  // Single line (or nothing selected): plain inline code.
  if (!selected.includes("\n")) {
    return wrapSelection(state, "`");
  }

  if (selected.startsWith("```\n") && selected.endsWith("\n```")) {
    const inner = selected.slice(4, selected.length - 4);
    return {
      value: value.slice(0, start) + inner + value.slice(end),
      start,
      end: start + inner.length,
    };
  }

  const fenced = "```\n" + selected + "\n```";
  return {
    value: value.slice(0, start) + fenced + value.slice(end),
    start: start + 4,
    end: start + 4 + selected.length,
  };
}

// ---------------------------------------------------------------------------
// Line prefixes (lists, quotes, headings)
// ---------------------------------------------------------------------------

const BLOCK_PREFIXES = {
  bullet: { test: /^[-*+] (?!\[[ xX]\] )/, make: () => "- " },
  ordered: { test: /^\d+[.)] /, make: (i) => `${i + 1}. ` },
  task: { test: /^[-*+] \[[ xX]\] /, make: () => "- [ ] " },
  quote: { test: /^> ?/, make: () => "> " },
};

// Any of the prefixes above; used to swap one list type for another.
const ANY_BLOCK_PREFIX = /^(?:[-*+] \[[ xX]\] |[-*+] |\d+[.)] |> ?)/;

// Toggles a bullet / numbered / task / quote prefix on every selected line.
// If all lines already have it, it is removed; otherwise it is added (replacing
// any other list or quote prefix so "bullet -> numbered" just works).
export function toggleLinePrefix({ value, start, end }, type) {
  const spec = BLOCK_PREFIXES[type];
  if (!spec) return null;

  const [lineStart, lineEnd] = lineRange(value, start, end);
  const oldText = value.slice(lineStart, lineEnd);
  const lines = oldText.split("\n");
  const multi = lines.length > 1;

  const content = lines.filter((l) => l.trim() !== "");
  const allHave =
    content.length > 0 && content.every((l) => spec.test.test(l.trimStart()));

  let n = 0;
  const newText = lines
    .map((line) => {
      if (multi && line.trim() === "") return line;
      const indent = line.match(/^\s*/)[0];
      let rest = line.slice(indent.length);
      if (allHave) {
        rest = rest.replace(spec.test, "");
      } else {
        rest = spec.make(n++) + rest.replace(ANY_BLOCK_PREFIX, "");
      }
      return indent + rest;
    })
    .join("\n");

  const next = value.slice(0, lineStart) + newText + value.slice(lineEnd);

  if (multi || start !== end) {
    return { value: next, start: lineStart, end: lineStart + newText.length };
  }

  // Collapsed caret: keep it where it was, shifted by the prefix change.
  const caret = Math.max(lineStart, start + (newText.length - oldText.length));
  return { value: next, start: caret, end: caret };
}

// Cycles the current line through H1 -> H2 -> H3 -> no heading.
export function cycleHeading({ value, start, end }) {
  const [lineStart, lineEnd] = lineRange(value, start, start);
  const line = value.slice(lineStart, lineEnd);

  const match = line.match(/^(#{1,6}) ?/);
  const level = match ? match[1].length : 0;
  const nextLevel = level >= 1 && level < 3 ? level + 1 : level === 0 ? 1 : 0;

  const body = line.replace(/^#{1,6} ?/, "");
  const newLine = nextLevel ? "#".repeat(nextLevel) + " " + body : body;

  const caret = Math.max(
    lineStart,
    start + (newLine.length - line.length),
  );
  const selEnd = Math.max(caret, end + (newLine.length - line.length));
  return {
    value: value.slice(0, lineStart) + newLine + value.slice(lineEnd),
    start: caret,
    end: selEnd,
  };
}

// ---------------------------------------------------------------------------
// Inserts (link, horizontal rule)
// ---------------------------------------------------------------------------

// Turns the selection into a link. A selected URL becomes the link target
// (and "link text" is selected); otherwise the selection becomes the link
// text and "url" is selected so a pasted address replaces it.
export function insertLink({ value, start, end }) {
  const selected = value.slice(start, end);
  const isUrl = /^(https?:\/\/|www\.)\S+$/i.test(selected);

  if (isUrl) {
    const text = "link text";
    const md = `[${text}](${selected})`;
    return {
      value: value.slice(0, start) + md + value.slice(end),
      start: start + 1,
      end: start + 1 + text.length,
    };
  }

  const text = selected || "link text";
  const md = `[${text}](url)`;
  const urlStart = start + text.length + 3; // "[" + text + "]("
  return {
    value: value.slice(0, start) + md + value.slice(end),
    start: urlStart,
    end: urlStart + 3,
  };
}

// Inserts a horizontal rule on its own line. The blank line before it matters:
// "text\n---" would otherwise turn the text into a heading.
export function insertRule({ value, start, end }) {
  const before = value.slice(0, start);
  const after = value.slice(end);

  const lead =
    before === "" || before.endsWith("\n\n")
      ? ""
      : before.endsWith("\n")
        ? "\n"
        : "\n\n";
  const trail =
    after === ""
      ? "\n"
      : after.startsWith("\n\n")
        ? ""
        : after.startsWith("\n")
          ? "\n"
          : "\n\n";

  const insert = lead + "---" + trail;
  const caret = before.length + insert.length;
  return { value: before + insert + after, start: caret, end: caret };
}

// ---------------------------------------------------------------------------
// Enter key: keep lists and quotes going
// ---------------------------------------------------------------------------

// On Enter inside a list item or quote, starts the next item with the same
// marker (numbers count up, task boxes reset). Enter on an empty item removes
// the marker instead, which ends the list. Returns null when the caret is not
// in a list, so the browser's normal newline happens.
export function continueList({ value, start, end }) {
  if (start !== end) return null;

  const lineStart = value.lastIndexOf("\n", start - 1) + 1;
  let lineEnd = value.indexOf("\n", start);
  if (lineEnd === -1) lineEnd = value.length;

  const beforeCaret = value.slice(lineStart, start);
  const afterCaret = value.slice(start, lineEnd);

  const match = beforeCaret.match(
    /^(\s*)((?:>\s?)|(?:[-*+] \[[ xX]\] )|(?:[-*+] )|(?:\d+[.)] ))(.*)$/,
  );
  if (!match) return null;

  const [, indent, marker, rest] = match;

  // Empty item: drop the marker and end the list.
  if (rest.trim() === "" && afterCaret.trim() === "") {
    return {
      value: value.slice(0, lineStart) + value.slice(start),
      start: lineStart,
      end: lineStart,
    };
  }

  // Work out the marker for the new line.
  let nextMarker = marker;
  const ordered = marker.match(/^(\d+)([.)]) $/);
  if (ordered) nextMarker = `${parseInt(ordered[1], 10) + 1}${ordered[2]} `;
  else if (/^[-*+] \[[ xX]\] $/.test(marker)) nextMarker = "- [ ] ";

  const insert = "\n" + indent + nextMarker;
  return {
    value: value.slice(0, start) + insert + value.slice(start),
    start: start + insert.length,
    end: start + insert.length,
  };
}
