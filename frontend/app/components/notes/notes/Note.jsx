"use client";

import { useLayoutEffect, useRef, useState } from "react";
import * as NoteFns from "./NoteFunctions";
import * as Md from "./markdownActions";
import MarkdownView from "./MarkdownView";
import { useNotification } from "../../layout/notification/NotificationContext";
import {
  ChevronUp,
  ChevronDown,
  Eraser,
  Save,
  Bold,
  Italic,
  Strikethrough,
  Heading,
  Quote,
  Code,
  Link as LinkIcon,
  List,
  ListOrdered,
  ListChecks,
  Minus,
  Eye,
  Pencil,
  Expand,
} from "lucide-react";

// Ctrl/Cmd + key shortcuts inside the note textarea.
const SHORTCUTS = {
  b: (s) => Md.wrapSelection(s, "**"),
  i: (s) => Md.wrapSelection(s, "_"),
  k: (s) => Md.insertLink(s),
};

export default function Note({ note, order, onMove }) {
  const notify = useNotification();
  const [text, setText] = useState(note.note);
  // Notes with content open rendered; empty notes open ready to type in.
  const [editing, setEditing] = useState(note.note.trim() === "");
  const textareaRef = useRef(null);
  const pendingSelection = useRef(null);
  const [selectionTick, setSelectionTick] = useState(0);

  // Restore the caret/selection after a toolbar action changes the text.
  useLayoutEffect(() => {
    const sel = pendingSelection.current;
    const textarea = textareaRef.current;
    if (!sel || !textarea) return;
    pendingSelection.current = null;
    textarea.focus();
    textarea.setSelectionRange(sel[0], sel[1]);
  }, [selectionTick]);

  // Runs a markdownActions helper against the textarea's current text/selection.
  function applyEdit(transform) {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const result = transform({
      value: textarea.value,
      start: textarea.selectionStart,
      end: textarea.selectionEnd,
    });
    if (!result) return;

    pendingSelection.current = [result.start, result.end];
    setText(result.value);
    setSelectionTick((t) => t + 1);
  }

  function startEditing() {
    setEditing(true);
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  function handleTextKeyDown(e) {
    const mod = e.ctrlKey || e.metaKey;

    // Ctrl/Cmd + Enter saves. A plain Enter is a newline so lists, quotes and
    // code blocks can be written.
    if (e.key === "Enter" && mod) {
      e.preventDefault();
      e.currentTarget.form?.requestSubmit();
      return;
    }

    // Enter inside a list/quote continues it.
    if (e.key === "Enter" && !e.shiftKey && !e.altKey && !mod) {
      const textarea = e.currentTarget;
      const result = Md.continueList({
        value: textarea.value,
        start: textarea.selectionStart,
        end: textarea.selectionEnd,
      });
      if (result) {
        e.preventDefault();
        pendingSelection.current = [result.start, result.end];
        setText(result.value);
        setSelectionTick((t) => t + 1);
      }
      return;
    }

    if (mod && !e.shiftKey && !e.altKey) {
      const action = SHORTCUTS[e.key.toLowerCase()];
      if (action) {
        e.preventDefault();
        applyEdit(action);
      }
    }
  }

  const noteLength = text.length;

  return (
    <form
      className="bg-white/25 p-5 relative border shadow-[2px_2px_1px_0px] mt-5"
      id={`${note.id}-form`}
      onClick={(e) => {
        // Let links in the rendered markdown open; block everything else.
        if (!e.target.closest?.("a")) e.preventDefault();
        e.stopPropagation();
      }}
      onSubmit={(e) => {
        var res = NoteFns.updateNote(e, note.id);
        notify({ message: `Updated Note '${note.name}'` });
      }}
    >
      <span className="absolute left-2 top-2 text-black">{order}</span>

      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onMove(note.id, "up");
        }}
        className="absolute left-6 top-2 text-black"
      >
        <ChevronUp />
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onMove(note.id, "down");
        }}
        className="absolute left-12 top-2 text-black"
      >
        <ChevronDown />
      </button>

      <button
        type="button"
        onClick={(e) => {
          NoteFns.deleteNote(note.id);
          notify({ message: `Deleted Note` });
        }}
        className="absolute top-2 right-2 bg-red-500 text-white w-6 h-6 flex items-center justify-center hover:scale-110 hover:cursor-pointer transition-all duration-200"
      >
        X
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.currentTarget.form?.requestSubmit();
          notify({ message: `Updated Note '${note.name}'` });
        }}
        className="absolute top-2 right-10 bg-indigo-500 text-white w-6 h-6 flex items-center justify-center hover:scale-110 hover:cursor-pointer transition-all duration-200"
      >
        <Save className="p-[0.5]" />
      </button>

      <button
        type="button"
        onClick={() => {
          setText("");
        }}
        className="absolute top-2 right-18 bg-green-500 text-white w-6 h-6 flex items-center justify-center hover:scale-110 hover:cursor-pointer transition-all duration-200"
      >
        <Eraser className="p-[0.5]" />
      </button>

      <button
        type="button"
        onClick={() => {
          
        }}
        className="absolute top-2 right-26 bg-orange-500 text-white w-6 h-6 flex items-center justify-center hover:scale-110 hover:cursor-pointer transition-all duration-200"
      >
        <Expand className="p-[0.5]" />
      </button>

      <input
        name="name"
        className="text-lg mb-1 w-11/12 text-center"
        defaultValue={note.name}
        onKeyDown={(e) => {
          if (e.key == "Enter" && !e.shiftKey) {
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}
      />

      {/* Formatting toolbar */}
      <div
        role="toolbar"
        aria-label="Note formatting"
        className="flex flex-wrap items-center gap-1 border-black border-t pt-2 pb-1"
      >
        <button
          type="button"
          title={editing ? "Preview rendered markdown" : "Edit note"}
          onClick={() => (editing ? setEditing(false) : startEditing())}
          className="flex h-7 items-center gap-1 border border-black/30 bg-white/60 px-2 text-sm hover:bg-white hover:cursor-pointer transition-colors"
        >
          {editing ? (
            <Eye className="h-4 w-4" />
          ) : (
            <Pencil className="h-4 w-4" />
          )}
          {editing ? "Preview" : "Edit"}
        </button>

        <Divider />

        <ToolButton
          label="Bold"
          hint="Ctrl/Cmd+B"
          disabled={!editing}
          onClick={() => applyEdit(SHORTCUTS.b)}
        >
          <Bold className="h-4 w-4" />
        </ToolButton>
        <ToolButton
          label="Italic"
          hint="Ctrl/Cmd+I"
          disabled={!editing}
          onClick={() => applyEdit(SHORTCUTS.i)}
        >
          <Italic className="h-4 w-4" />
        </ToolButton>
        <ToolButton
          label="Strikethrough"
          disabled={!editing}
          onClick={() => applyEdit((s) => Md.wrapSelection(s, "~~"))}
        >
          <Strikethrough className="h-4 w-4" />
        </ToolButton>

        <Divider />

        <ToolButton
          label="Heading"
          hint="click again for H2, H3, then none"
          disabled={!editing}
          onClick={() => applyEdit(Md.cycleHeading)}
        >
          <Heading className="h-4 w-4" />
        </ToolButton>
        <ToolButton
          label="Quote"
          disabled={!editing}
          onClick={() => applyEdit((s) => Md.toggleLinePrefix(s, "quote"))}
        >
          <Quote className="h-4 w-4" />
        </ToolButton>
        <ToolButton
          label="Code"
          hint="select several lines for a code block"
          disabled={!editing}
          onClick={() => applyEdit(Md.toggleCode)}
        >
          <Code className="h-4 w-4" />
        </ToolButton>

        <Divider />

        <ToolButton
          label="Bulleted list"
          disabled={!editing}
          onClick={() => applyEdit((s) => Md.toggleLinePrefix(s, "bullet"))}
        >
          <List className="h-4 w-4" />
        </ToolButton>
        <ToolButton
          label="Numbered list"
          disabled={!editing}
          onClick={() => applyEdit((s) => Md.toggleLinePrefix(s, "ordered"))}
        >
          <ListOrdered className="h-4 w-4" />
        </ToolButton>
        <ToolButton
          label="Task list"
          disabled={!editing}
          onClick={() => applyEdit((s) => Md.toggleLinePrefix(s, "task"))}
        >
          <ListChecks className="h-4 w-4" />
        </ToolButton>

        <Divider />

        <ToolButton
          label="Link"
          hint="Ctrl/Cmd+K"
          disabled={!editing}
          onClick={() => applyEdit(SHORTCUTS.k)}
        >
          <LinkIcon className="h-4 w-4" />
        </ToolButton>
        <ToolButton
          label="Horizontal rule"
          disabled={!editing}
          onClick={() => applyEdit(Md.insertRule)}
        >
          <Minus className="h-4 w-4" />
        </ToolButton>

        <p className="ml-auto text-sm">
          <span
            className={`${note.max_note_length < noteLength ? "text-red-700" : ""}`}
          >
            {noteLength}
          </span>{" "}
          / {note.max_note_length}
        </p>
      </div>

      {/* The textarea stays mounted while previewing so the form still submits it. */}
      <textarea
        ref={textareaRef}
        name="note"
        value={text}
        placeholder="Write in markdown… (Ctrl/Cmd+Enter to save)"
        onKeyDown={handleTextKeyDown}
        onChange={(e) => {
          setText(e.target.value);
        }}
        className={`field-sizing-content w-full p-5 pt-3 ${editing ? "" : "hidden"}`}
      />

      {!editing && (
        <div className="min-h-16 w-full p-5 pt-3">
          {text.trim() === "" ? (
            <p className="text-left opacity-50">Empty note. Click Edit to write.</p>
          ) : (
            <MarkdownView>{text}</MarkdownView>
          )}
        </div>
      )}
    </form>
  );
}

function ToolButton({ label, hint, disabled, onClick, children }) {
  return (
    <button
      type="button"
      title={hint ? `${label} (${hint})` : label}
      aria-label={label}
      disabled={disabled}
      // Keep focus (and the selection) in the textarea when a button is pressed.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="flex h-7 w-7 items-center justify-center border border-black/30 bg-white/60 hover:bg-white hover:cursor-pointer disabled:opacity-30 disabled:hover:bg-white/60 disabled:hover:cursor-not-allowed transition-colors"
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px bg-black/30" />;
}
