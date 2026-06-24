import { useEditor, EditorContent, ReactNodeViewRenderer, NodeViewWrapper } from '@tiptap/react';
import type { NodeViewProps } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Youtube from '@tiptap/extension-youtube';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import Placeholder from '@tiptap/extension-placeholder';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { uploadImageFile } from '../../lib/storage';
import {
  Bold, Italic, UnderlineIcon, Strikethrough, AlignLeft, AlignCenter, AlignRight,
  List, ListOrdered, Link2, Youtube as YoutubeIcon, Code, Code2, Heading1, Heading2,
  Undo, Redo, RemoveFormatting, ImagePlus, Loader2, Maximize2, Trash2,
} from 'lucide-react';

interface Props {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
}

// ──────────────────────────────────────────────────────────────────────
// ResizableImage — custom Image extension with stable selection,
// 4 corner drag handles, and aspect-ratio-locked resize.
//
// Why custom instead of tiptap-extension-resize-image?
//   That library replaces the img with a NodeView that applies opacity
//   transitions on selection — clicking the image was making it
//   transparent/invisible. Rolling our own NodeView gives us full control
//   over selection styling and resize behavior, with zero ghosting.
//
// HTML serialization: the `width` attribute is rendered as a real HTML
// attribute (e.g. <img width="420" ...>), so the storefront CSS rules
// `img:not([width])` (full-bleed) and `img[width]` (centered, respect width)
// continue to work exactly as before.
// ──────────────────────────────────────────────────────────────────────
function ResizableImageView({ node, updateAttributes, selected, deleteNode }: NodeViewProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const naturalRatio = useRef<number | null>(null);
  const align = (node.attrs.align as 'left' | 'center' | 'right' | null) || 'center';

  function startResize(e: React.MouseEvent, corner: 'tl' | 'tr' | 'bl' | 'br') {
    e.preventDefault();
    e.stopPropagation();
    if (!imgRef.current) return;

    const img = imgRef.current;
    const startX = e.clientX;
    const startWidth = img.offsetWidth;
    const ratio = naturalRatio.current ?? (img.naturalWidth / img.naturalHeight) ?? 1;
    const dragsRight = corner === 'tr' || corner === 'br';

    function onMove(ev: MouseEvent) {
      const dx = dragsRight ? ev.clientX - startX : startX - ev.clientX;
      // Aspect-ratio lock: only width is updated; height: auto on the <img>
      // keeps the height proportional automatically.
      const newWidth = Math.max(60, Math.min(1600, Math.round(startWidth + dx)));
      updateAttributes({ width: newWidth });
      // Touch ratio so React doesn't tree-shake the unused var on prod builds.
      void ratio;
    }
    function onUp() {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    }
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }

  function onImgLoad() {
    if (imgRef.current && !naturalRatio.current) {
      naturalRatio.current = imgRef.current.naturalWidth / imgRef.current.naturalHeight;
    }
  }

  const widthAttr = node.attrs.width as number | null;
  const widthStyle = widthAttr ? `${widthAttr}px` : 'auto';

  // Tool button inside the floating image toolbar. onMouseDown (not onClick)
  // with preventDefault keeps the ProseMirror selection on the image, so the
  // toolbar never vanishes mid-interaction.
  const tool = (active: boolean, label: string, onAct: () => void, children: ReactNode) => (
    <button
      type="button"
      title={label}
      onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); onAct(); }}
      className={['rte-img-tool', active ? 'is-on' : ''].join(' ')}
    >
      {children}
    </button>
  );

  return (
    <NodeViewWrapper
      className={['rte-img-wrap', `align-${align}`, selected ? 'is-selected' : ''].join(' ')}
      data-align={align}
    >
      {/* The image is its own drag handle, so it can be dragged to reorder. */}
      <span className="rte-img-inner" data-drag-handle>
        {/* Floating toolbar — full image control: align, full-width, delete */}
        {selected && (
          <span className="rte-img-toolbar" contentEditable={false}>
            {tool(align === 'left', 'Aligner à gauche', () => updateAttributes({ align: 'left' }), <AlignLeft className="w-3.5 h-3.5" />)}
            {tool(align === 'center', 'Centrer', () => updateAttributes({ align: 'center' }), <AlignCenter className="w-3.5 h-3.5" />)}
            {tool(align === 'right', 'Aligner à droite', () => updateAttributes({ align: 'right' }), <AlignRight className="w-3.5 h-3.5" />)}
            <span className="rte-img-tool-sep" />
            {tool(!widthAttr, 'Pleine largeur', () => updateAttributes({ width: null }), <Maximize2 className="w-3.5 h-3.5" />)}
            <span className="rte-img-tool-sep" />
            {tool(false, 'Supprimer l’image', () => deleteNode(), <Trash2 className="w-3.5 h-3.5 text-red-500" />)}
          </span>
        )}
        <img
          ref={imgRef}
          src={node.attrs.src}
          alt={node.attrs.alt || ''}
          title={node.attrs.title || ''}
          onLoad={onImgLoad}
          draggable={false}
          style={{ width: widthStyle, height: 'auto', maxWidth: '100%', display: 'block' }}
        />
        {selected && (
          <>
            <span className="rte-img-handle tl" onMouseDown={(e) => startResize(e, 'tl')} />
            <span className="rte-img-handle tr" onMouseDown={(e) => startResize(e, 'tr')} />
            <span className="rte-img-handle bl" onMouseDown={(e) => startResize(e, 'bl')} />
            <span className="rte-img-handle br" onMouseDown={(e) => startResize(e, 'br')} />
          </>
        )}
      </span>
    </NodeViewWrapper>
  );
}

const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (el) => {
          const w = el.getAttribute('width');
          if (!w) return null;
          const n = parseInt(w, 10);
          return Number.isFinite(n) ? n : null;
        },
        renderHTML: (attrs) => (attrs.width ? { width: attrs.width } : {}),
      },
      // Horizontal alignment, serialized as a plain `data-align` attribute so it
      // round-trips perfectly and the storefront CSS can honor it. Default
      // 'center' matches the historical look (img[width] is centered).
      align: {
        default: 'center',
        parseHTML: (el) => el.getAttribute('data-align') || 'center',
        renderHTML: (attrs) => (attrs.align && attrs.align !== 'center' ? { 'data-align': attrs.align } : {}),
      },
    };
  },
  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageView);
  },
});

export function RichTextEditor({ value, onChange, placeholder = 'Rédigez votre description...', minHeight = 220 }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  // Track the last HTML the editor itself produced so we can skip redundant
  // setContent calls that would reset cursor position and break text selection.
  const lastEditorHtml = useRef(value);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      ResizableImage.configure({ inline: false, allowBase64: true }),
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

  // Multi-image insertion — APPENDS each image at the end of the document so a
  // funnel of stacked images builds up cleanly. Crucially we move the cursor to
  // the end first ('end'): if an image node was selected, a plain setImage would
  // REPLACE it instead of adding a new one (the old "nothing happens" bug).
  // A spinner + error message give the merchant feedback while the upload runs.
  async function insertImages(files: FileList | File[]) {
    if (!editor) return;
    setUploadError(null);
    setUploading(true);
    try {
      // Upload to Storage and embed the public URL — never a base64 data URL, so
      // the persisted description HTML stays small.
      const srcs = await Promise.all(
        Array.from(files).map((file) => uploadImageFile(file, 'descriptions')),
      );
      let chain = editor.chain().focus('end');
      srcs.forEach((src) => { chain = chain.setImage({ src }).createParagraphNear(); });
      chain.run();
    } catch (err) {
      console.error('[RTE] image upload failed', err);
      setUploadError("Échec de l'envoi de l'image. Vérifiez la connexion et réessayez.");
    } finally {
      setUploading(false);
    }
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
        {/* Prominent, labelled "add image" button — click it again and again to
            stack images one below the other. Shows a spinner while uploading. */}
        <button
          type="button"
          title="Ajouter une image (cliquez pour empiler les images une par une)"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-bold bg-[#FF9800]/12 text-[#FF9800] hover:bg-[#FF9800]/20 disabled:opacity-60 transition-all"
        >
          {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
          {uploading ? 'Envoi…' : 'Image'}
        </button>
        {btn(false, 'Vidéo YouTube', promptYoutube, <YoutubeIcon className="w-3.5 h-3.5" />)}
        <div className="w-px h-5 bg-[var(--admin-border)] mx-1" />
        {btn(false, 'Effacer le formatage', () => editor.chain().focus().clearNodes().unsetAllMarks().run(), <RemoveFormatting className="w-3.5 h-3.5" />)}
      </div>

      {uploadError && (
        <div className="px-3 py-1.5 text-[11px] font-bold text-red-600 bg-red-500/10 border-b border-red-500/20">
          {uploadError}
        </div>
      )}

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
        .tiptap iframe { width: 100%; border-radius: 8px; margin: 0.5rem 0; }
        .tiptap strong { font-weight: 700; }
        .tiptap em { font-style: italic; }
        .tiptap s { text-decoration: line-through; }

        /* ── ResizableImage NodeView styles ─────────────────────────── */
        /* The wrapper is block-level so multiple images stack vertically.
           text-align controls the alignment of the inline-block inner. */
        .rte-img-wrap {
          position: relative;
          display: block;
          margin: 0.5rem 0;
          line-height: 0;
          max-width: 100%;
        }
        .rte-img-wrap.align-left   { text-align: left; }
        .rte-img-wrap.align-center { text-align: center; }
        .rte-img-wrap.align-right  { text-align: right; }
        /* Inner shrink-wraps the image so the corner handles sit exactly on its
           edges and alignment (left/center/right) is honored. */
        .rte-img-inner {
          position: relative;
          display: inline-block;
          line-height: 0;
          max-width: 100%;
          vertical-align: top;
        }
        .rte-img-wrap img {
          border-radius: 8px;
          cursor: default;
          /* Critical: never apply opacity or filter on selection — the old
             extension was making images invisible on click. */
          opacity: 1 !important;
        }
        .rte-img-wrap.is-selected img {
          outline: 2px solid #FF9800;
          outline-offset: 2px;
        }
        /* Floating image toolbar — overlaid at the top of the image so it's
           never clipped by the editor's rounded overflow:hidden container. */
        .rte-img-toolbar {
          position: absolute;
          top: 8px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 20;
          display: inline-flex;
          align-items: center;
          gap: 2px;
          padding: 3px;
          border-radius: 10px;
          background: var(--admin-surface, #fff);
          border: 1px solid var(--admin-border, rgba(0,0,0,0.1));
          box-shadow: 0 6px 20px rgba(0,0,0,0.18);
          line-height: 1;
          white-space: nowrap;
        }
        .rte-img-tool {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 26px;
          height: 26px;
          border-radius: 7px;
          color: var(--admin-muted, #888);
          background: transparent;
          transition: all .15s;
        }
        .rte-img-tool:hover { background: var(--admin-hover, rgba(0,0,0,0.05)); color: var(--admin-text, #222); }
        .rte-img-tool.is-on { background: rgba(255,152,0,0.18); color: #FF9800; }
        .rte-img-tool-sep { width: 1px; height: 18px; background: var(--admin-border, rgba(0,0,0,0.12)); margin: 0 2px; }
        /* Corner handles: 12×12 squares, white core with orange ring,
           sit just outside each corner for easy grabbing. */
        .rte-img-handle {
          position: absolute;
          width: 12px;
          height: 12px;
          background: #fff;
          border: 2px solid #FF9800;
          border-radius: 3px;
          box-shadow: 0 1px 4px rgba(0,0,0,0.2);
          z-index: 5;
          user-select: none;
        }
        .rte-img-handle.tl { top: -6px; left: -6px; cursor: nwse-resize; }
        .rte-img-handle.tr { top: -6px; right: -6px; cursor: nesw-resize; }
        .rte-img-handle.bl { bottom: -6px; left: -6px; cursor: nesw-resize; }
        .rte-img-handle.br { bottom: -6px; right: -6px; cursor: nwse-resize; }
      `}</style>
    </div>
  );
}
