"use client";

import { useEffect, useState } from "react";
import NoteList from "../notes/NoteList";
import FadeOverlay from "../../layout/FadeOverlay";
import Form from "../../forms/Forms";
import { useNotification } from "../../layout/notification/NotificationContext";
import { addNoteToSection } from "../notes/NoteFunctions";
import ColorSelect from "../../visual/selectColor";

import * as SectionFns from "./SectionFunctions";

import { Palette, PlusIcon, ChevronDown, ChevronUp, Redo, Expand } from "lucide-react";
import axiosClient from "@/app/axiosClient";

export default function Section({ section, setUpdate, collapse, className }) {
  const [addNoteMenuOpen, setAddNoteMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(!!collapse);
  const [colorMenuOpen, setColorMenuOpen] = useState(false);
  const notify = useNotification();
  const [notes, setNotes] = useState(section.notes || []);

  useEffect(() => {
    setNotes(section.notes || []);
  }, [section.notes]);

  useEffect(() => {
    if (collapse !== null && collapse !== undefined) {
      setCollapsed(collapse);
    }
  }, [collapse]);

  if (!section) section = {};

  async function reorderNotes(sectionId, notes) {
    await axiosClient(
      `/section/${sectionId}/notes/order/`,
      {
        notes,
      },
      null,
      "PATCH",
      false,
    );
    setUpdate((prev) => prev + 1);
  }

  function moveNote(noteId, direction) {
    const idx = notes.findIndex((n) => n.note.id === noteId);
    if (idx === -1) return;

    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= notes.length) return;

    const next = [...notes];
    [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];

    setNotes(next);
    reorderNotes(
      section.id,
      next.map((n) => n.note.id),
    );
  }

  return (
    <div
      style={{ backgroundColor: section.color }}
      onClick={(e) => {
        if (!e.ctrlKey) return;
        setCollapsed(!collapsed);
      }}
      id={section.id}
      className={`p-5 shadow-2xl rounded-2xl h-full border relative cursor-pointer max-h-150 overflow-y-scroll ${className}`}
    >
      <FadeOverlay
        isOpen={addNoteMenuOpen}
        onClose={() => setAddNoteMenuOpen(false)}
      >
        <div className="bg-white p-5 flex-col flex gap-5">
          <Form
            formType="get_note_form/"
            nonFormFields={[]}
            submitFunction={(e) => {
              addNoteToSection(e, section.id);
              notify({ message: `Added Note` });
              setUpdate((prev) => prev + 1);
            }}
            name={`Add Note To ${section.name}`}
          />

          <Form
            formType="get_section_form/"
            nonFormFields={["color", "name"]}
            submitFunction={(e) => {
              e.preventDefault();
              e.stopPropagation();
              let fd = new FormData(e.target)
              let data = fd.entries()
              console.log(data)
            }}
            name={"Add Existing Note"}
          />
        </div>
      </FadeOverlay>

      {/* test */}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          SectionFns.updateSection(e, section.id);
          setUpdate((prev) => prev + 1);
        }}
      >
        <FadeOverlay
          isOpen={colorMenuOpen}
          onClose={() => setColorMenuOpen(false)}
        >
          <div className="bg-white p-5 flex flex-col items-center">
            <h1 className="text-xl">Set Color For Section</h1>
            <ColorSelect defaultColor={section.color} />
            <input type="submit" value={"Submit"} />
          </div>
        </FadeOverlay>

        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setAddNoteMenuOpen(true);
          }}
          className="absolute top-2 right-2 border border-black bg-blue-500 text-white w-6 h-6 flex items-center justify-center hover:scale-110 hover:cursor-pointer transition-all duration-200"
        >
          <PlusIcon />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (!confirm(`Delete Section ${section.name}?`)) return;
            SectionFns.deleteSection(section.id);
            setUpdate((prev) => prev + 1);
            notify({ message: `Deleted Section` });
          }}
          className="absolute top-2 right-10 border border-black bg-red-500 text-white w-6 h-6 flex items-center justify-center hover:scale-110 hover:cursor-pointer transition-all duration-200"
        >
          X
        </button>

        <button
          onClick={(e) => {
            setColorMenuOpen(true);
            e.stopPropagation();
          }}
          className="absolute top-2 right-18 border border-black bg-green-500 text-white w-6 h-6 p-0.5 flex items-center justify-center hover:scale-110 hover:cursor-pointer transition-all duration-200"
        >
          <Palette />
        </button>

        <button
          type="button"
          onClick={() => {
            const el = document.getElementById(section.id);
            el.classList.toggle("expanded")
          }}
          className="absolute top-2 right-26 bg-purple-500 text-white w-6 h-6 flex items-center justify-center hover:scale-110 hover:cursor-pointer transition-all duration-200"
        >
          <Expand />
        </button>

        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setCollapsed(!collapsed);
          }}
          className="absolute top-2 right-34 border border-black bg-orange-500 text-white w-6 h-6 p-0.5 flex items-center justify-center hover:scale-110 hover:cursor-pointer transition-all duration-200"
        >
          {collapsed ? <ChevronUp /> : <ChevronDown />}
        </button>

        {/* I don't think i need this lol */}
        {/* <button
          onClick={(e) => {
            reorderNotes(
              section.id,
              section.notes.map((note) => note.note.id),
            );
          }}
          className="absolute top-2 right-34 border border-black bg-purple-500 text-white w-6 h-6 p-0.5 flex items-center justify-center hover:scale-110 hover:cursor-pointer transition-all duration-200"
        >
          <Redo />
        </button> */}

        <input
          className="text-3xl mt-0 mb-1 w-full text-left"
          defaultValue={section.name}
          name="name"
          onKeyDown={(e) => {
            if (e.key == "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
      </form>

      {collapsed && <NoteList notes={notes} onMove={moveNote}></NoteList>}
    </div>
  );
}
