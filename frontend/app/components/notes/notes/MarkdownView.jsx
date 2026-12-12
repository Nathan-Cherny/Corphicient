"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";

// Renders note text as markdown.
//  - remark-gfm:    tables, strikethrough, task lists, autolinks
//  - remark-breaks: a single newline stays a line break, so notes written
//                   before markdown support still look the way they were typed
// Raw HTML in a note is not rendered (react-markdown escapes it), and unsafe
// link protocols such as javascript: are stripped.
export default function MarkdownView({ children, className = "" }) {
  return (
    <div className={`markdown-body ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        components={{
          a: ({ node, ...props }) => (
            <a {...props} target="_blank" rel="noopener noreferrer" />
          ),
        }}
      >
        {children || ""}
      </ReactMarkdown>
    </div>
  );
}
