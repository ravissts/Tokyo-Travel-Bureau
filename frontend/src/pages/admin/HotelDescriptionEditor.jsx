import { EditorContent, useEditor } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { TextAlign } from "@tiptap/extension-text-align";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import { AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Italic, Link, List, ListOrdered, Redo, Underline, Undo, Unlink } from "lucide-react";

import "./hotelDescription.css";

const toolbarButton = "inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg px-2! text-[#073F52] hover:bg-[#E9F6F9] aria-pressed:bg-[#E9F6F9] aria-pressed:text-[#a84b0b]";

const extensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    link: { openOnClick: false },
  }),
  TextAlign.configure({ types: ["heading", "paragraph"] }),
  TextStyle,
  Color,
];

export default function HotelDescriptionEditor({ description, onChange }) {
  const editor = useEditor({
    extensions,
    content: description,
    shouldRerenderOnTransaction: true,
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
    editorProps: {
      attributes: {
        class: "hotel-description min-h-36 px-4! py-3! outline-none",
        role: "textbox",
        "aria-labelledby": "hotel-description-label",
        "aria-multiline": "true",
      },
    },
  });

  if (!editor) return null;

  const setLink = () => {
    const url = window.prompt("Enter a link URL", editor.getAttributes("link").href ?? "");
    if (url?.trim()) editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };

  const actions = [
    ["Bold", Bold, "toggleBold", "bold"],
    ["Italic", Italic, "toggleItalic", "italic"],
    ["Underline", Underline, "toggleUnderline", "underline"],
    ["Bulleted list", List, "toggleBulletList", "bulletList"],
    ["Numbered list", ListOrdered, "toggleOrderedList", "orderedList"],
    ["Remove link", Unlink, "unsetLink"],
    ["Undo", Undo, "undo"],
    ["Redo", Redo, "redo"],
  ];
  const alignments = [["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight], ["justify", AlignJustify]];

  return (
    <div className="overflow-hidden rounded-xl border border-slate-300 bg-white focus-within:border-[#073F52]">
      <div role="group" aria-label="Description formatting" className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 p-2!">
        {actions.map(([label, Icon, command, mark]) => (
          <button key={command} type="button" title={label} aria-label={label} aria-pressed={mark ? editor.isActive(mark) : undefined} className={toolbarButton} onClick={() => editor.chain().focus()[command]().run()}>
            <Icon size={17} aria-hidden="true" />
          </button>
        ))}
        <select
          aria-label="Text style"
          className="min-h-9 rounded-lg border border-slate-300 bg-white px-2! text-sm text-[#073F52]"
          value={[1, 2, 3].find((level) => editor.isActive("heading", { level })) ?? ""}
          onChange={(event) => {
            const level = Number(event.target.value);
            const chain = editor.chain().focus();
            if (level) chain.setHeading({ level }).run();
            else chain.setParagraph().run();
          }}
        >
          <option value="">Paragraph</option>
          {[1, 2, 3].map((level) => <option key={level} value={level}>Heading {level}</option>)}
        </select>
        {alignments.map(([alignment, Icon]) => (
          <button key={alignment} type="button" title={`Align ${alignment}`} aria-label={`Align ${alignment}`} aria-pressed={editor.isActive({ textAlign: alignment })} className={toolbarButton} onClick={() => editor.chain().focus().setTextAlign(alignment).run()}>
            <Icon size={17} aria-hidden="true" />
          </button>
        ))}
        <button type="button" title="Add or edit link" aria-label="Add or edit link" aria-pressed={editor.isActive("link")} className={toolbarButton} onClick={setLink}>
          <Link size={17} aria-hidden="true" />
        </button>
        <input type="color" aria-label="Text color" title="Text color" className="size-9 cursor-pointer rounded-lg border border-slate-300 bg-white p-1!" defaultValue="#073f52" onChange={(event) => editor.chain().focus().setColor(event.target.value).run()} />
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
