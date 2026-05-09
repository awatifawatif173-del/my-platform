import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import ImageResize from 'tiptap-extension-resize-image';
import Link from '@tiptap/extension-link';
import Youtube from '@tiptap/extension-youtube';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import Placeholder from '@tiptap/extension-placeholder';
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import {
  Bold, Italic, UnderlineIcon, Strikethrough, AlignLeft, AlignCenter, AlignRight,
  List, ListOrdered, Link2, ImageIcon, Youtube as YoutubeIcon, Code, Code2, Heading1, Heading2,
  Undo, Redo, RemoveFormatting,
} from 'lucide-react';

interface Props {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
}

export function RichTextEditor({ value, onChange, placeholder = 'Rédigez votre description...', minHeight = 220 }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  // Track the last HTML the editor itself produced so we can skip redundant
  // setContent calls that would reset cursor position and break text selection.
  const lastEditorHtml = useRef(value);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      ImageResize.configure({ inline: false, allowBase64: true, minWidth: 80, maxWidth: 1600 }),
      Link.configure({ openOnClick: false, HTMLAttributes: { class: 'text-[#FF9800] underline' } }),
      Youtube.configure({ height: 340, nocookie: true }),
      Placeholder.configure({ placeholder }),
    ],
    content: value,
    onUpdate: ({ editor: e }) => {
      const html = e.getHTML();
      lastEditorHtml.current = html;
      onChange(html);
    },
  });

  // Only sync external value changes (e.g. AI fill-in). Skip if the change
  // originated from the editor itself to prevent cursor-reset feedback loops.
  useEffect(() => {
    if (!editor) return;
    if (value === lastEditorHtml.current) return;
    lastEditorHtml.current = value;
    editor.commands.setContent(value || '');
  }, [value, editor]);

  if (!editor) return null;

  async function insertImages(files: FileList | File[]) {
    const srcs = await Promise.all(
      Array.from(files).map(
        (file) =>
          new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target?.result as string);
            reader.readAsDataURL(file);
          }),
      ),
    );
    // Single chain: one focus → insert all images → one run (no per-image focus/run races)
    let chain = editor?.chain().focus();
    srcs.forEach((src) => { chain = chain?.setImage({ src }); });
    chain?.run();
  }

  function promptLink() {
    const url = window.prompt('URL du lien');
    if (!url) return;
    editor?.chain().focus().setLink({ href: url }).run();
  }

  function promptYoutube() {
    const url = window.prompt('URL YouTube (https://youtube.com/watch?v=...)');
    if (!url) return;
    editor?.commands.setYoutubeVideo({ src: url });
  }

  const btn = (active: boolean, title: string, onClick: () => void, children: ReactNode) => (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={[
        'p-1.5 rounded-lg transition-all',
        active
          ? 'bg-[#FF9800]/20 text-[#FF9800]'
          : 'text-[var(--admin-muted)] hover:bg-[var(--admin-hover)] hover:text-[var(--admin-text)]',
      ].join(' ')}
    >
      {children}
    </button>
  );

  return (
    <div className="rounded-xl border border-[var(--admin-border)] overflow-hidden bg-[var(--admin-input)] focus-within:border-[#FF9800]/50 focus-within:ring-4 focus-within:ring-[#FF9800]/10 transition-all">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 px-2 py-1.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface)]">
        {/* History */}
        {btn(false, 'Annuler', () => editor.chain().focus().undo().run(), <Undo className="w-3.5 h-3.5" />)}
        {btn(false, 'Rétablir', () => editor.chain().focus().redo().run(), <Redo className="w-3.5 h-3.5" />)}
        <div className="w-px h-5 bg-[var(--admin-border)] mx-1" />

        {/* Headings */}
        {btn(editor.isActive('heading', { level: 1 }), 'Titre 1', () => editor.chain().focus().toggleHeading({ level: 1 }).run(), <Heading1 className="w-3.5 h-3.5" />)}
        {btn(editor.isActive('heading', { level: 2 }), 'Titre 2', () => editor.chain().focus().toggleHeading({ level: 2 }).run(), <Heading2 className="w-3.5 h-3.5" />)}
        <div className="w-px h-5 bg-[var(--admin-border)] mx-1" />

        {/* Inline marks */}
        {btn(editor.isActive('bold'), 'Gras', () => editor.chain().focus().toggleBold().run(), <Bold className="w-3.5 h-3.5" />)}
        {btn(editor.isActive('italic'), 'Italique', () => editor.chain().focus().toggleItalic().run(), <Italic className="w-3.5 h-3.5" />)}
        {btn(editor.isActive('underline'), 'Souligné', () => editor.chain().focus().toggleUnderline().run(), <UnderlineIcon className="w-3.5 h-3.5" />)}
        {btn(editor.isActive('strike'), 'Barré', () => editor.chain().focus().toggleStrike().run(), <Strikethrough className="w-3.5 h-3.5" />)}
        {btn(editor.isActive('code'), 'Code inline', () => editor.chain().focus().toggleCode().run(), <Code className="w-3.5 h-3.5" />)}
        {btn(editor.isActive('codeBlock'), 'Bloc de code HTML', () => editor.chain().focus().toggleCodeBlock().run(), <Code2 className="w-3.5 h-3.5" />)}
        <div className="w-px h-5 bg-[var(--admin-border)] mx-1" />

        {/* Alignment */}
        {btn(editor.isActive({ textAlign: 'left' }), 'Gauche', () => editor.chain().focus().setTextAlign('left').run(), <AlignLeft className="w-3.5 h-3.5" />)}
        {btn(editor.isActive({ textAlign: 'center' }), 'Centre', () => editor.chain().focus().setTextAlign('center').run(), <AlignCenter className="w-3.5 h-3.5" />)}
        {btn(editor.isActive({ textAlign: 'right' }), 'Droite', () => editor.chain().focus().setTextAlign('right').run(), <AlignRight className="w-3.5 h-3.5" />)}
        <div className="w-px h-5 bg-[var(--admin-border)] mx-1" />

        {/* Lists */}
        {btn(editor.isActive('bulletList'), 'Liste', () => editor.chain().focus().toggleBulletList().run(), <List className="w-3.5 h-3.5" />)}
        {btn(editor.isActive('orderedList'), 'Liste ordonnée', () => editor.chain().focus().toggleOrderedList().run(), <ListOrdered className="w-3.5 h-3.5" />)}
        <div className="w-px h-5 bg-[var(--admin-border)] mx-1" />

        {/* Media */}
        {btn(editor.isActive('link'), 'Lien', promptLink, <Link2 className="w-3.5 h-3.5" />)}
        {btn(false, 'Images depuis PC (multi-sélection)', () => fileRef.current?.click(), <ImageIcon className="w-3.5 h-3.5" />)}
        {btn(false, 'Vidéo YouTube', promptYoutube, <YoutubeIcon className="w-3.5 h-3.5" />)}
        <div className="w-px h-5 bg-[var(--admin-border)] mx-1" />
        {btn(false, 'Effacer le formatage', () => editor.chain().focus().clearNodes().unsetAllMarks().run(), <RemoveFormatting className="w-3.5 h-3.5" />)}
      </div>

      {/* Editor canvas */}
      <EditorContent
        editor={editor}
        className="prose prose-sm max-w-none px-3 py-2.5 text-[var(--admin-text)] focus:outline-none"
        style={{ minHeight: `${minHeight}px` }}
      />

      {/* Hidden file input for image upload */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => { if (e.target.files?.length) insertImages(e.target.files); e.target.value = ''; }}
      />

      {/* Prose styles injected inline so they respect the admin theme */}
      <style>{`
        .tiptap { outline: none; }
        .tiptap p.is-editor-empty:first-child::before {
          content: attr(data-placeholder);
          color: var(--admin-muted);
          float: left;
          height: 0;
          pointer-events: none;
        }
        .tiptap h1 { font-size: 1.5rem; font-weight: 800; margin: 0.75rem 0 0.25rem; }
        .tiptap h2 { font-size: 1.25rem; font-weight: 700; margin: 0.6rem 0 0.2rem; }
        .tiptap p { margin: 0.35rem 0; line-height: 1.6; }
        .tiptap ul { list-style: disc; padding-left: 1.25rem; margin: 0.35rem 0; }
        .tiptap ol { list-style: decimal; padding-left: 1.25rem; margin: 0.35rem 0; }
        .tiptap li { margin: 0.15rem 0; }
        .tiptap a { color: #FF9800; text-decoration: underline; }
        .tiptap code { background: rgba(255,152,0,0.1); border-radius: 4px; padding: 0.1rem 0.3rem; font-size: 0.85em; font-family: monospace; }
        .tiptap pre { background: rgba(0,0,0,0.07); border-radius: 6px; padding: 0.75rem 1rem; margin: 0.5rem 0; overflow-x: auto; }
        .tiptap pre code { background: none; padding: 0; font-size: 0.85em; font-family: 'Courier New', Courier, monospace; }
        /* Aspect-ratio lock: height auto so the resize extension only changes width
           and the image scales proportionally — never distorts. */
        .tiptap img { max-width: 100%; height: auto; border-radius: 8px; margin: 0.5rem 0; cursor: pointer; }
        .tiptap img.ProseMirror-selectednode { outline: 2px solid #FF9800; outline-offset: 2px; }
        .tiptap iframe { width: 100%; border-radius: 8px; margin: 0.5rem 0; }
        .tiptap strong { font-weight: 700; }
        .tiptap em { font-style: italic; }
        .tiptap s { text-decoration: line-through; }
      `}</style>
    </div>
  );
}
