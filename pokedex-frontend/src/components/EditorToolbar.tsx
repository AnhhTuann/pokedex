import { pokemonDisplayName, pokemonSearchTerm } from '../lib/displayName';
import { useState } from 'react';
import { useEditorState, type Editor } from '@tiptap/react';
import { useQuery, gql } from '@apollo/client';
import { Bold, Italic, Heading1, Heading2, Heading3, List, ListOrdered, Table, Target, X, Image, Link, Quote, Undo2, Redo2, Rows3, Columns3, Trash2, Backpack } from 'lucide-react';
import { Dialog } from './common/Dialog';
import { useDebounce } from '../hooks/useDebounce';
import { assetUrl } from '../lib/apiConfig';
import { safeGuideUrl } from '../features/walkthrough/guideData';
import styles from '../styles/components/EditorToolbar.module.scss';

const GET_POKEMON_SUGGESTIONS = gql`
  query GetPokemonSuggestions($search: String) {
    pokemonList(limit: 10, search: $search) { results { id name image } }
  }
`;

const GET_ITEM_SUGGESTIONS = gql`
  query GuideItemArtwork($search: String) {
    getAllItems(limit: 10, search: $search) { results { id name spriteUrl } }
  }
`;

type Artwork = {id: number; name: string; image?: string};
type InsertMode = 'link' | 'image' | 'sprite' | 'item';

export default function EditorToolbar({ editor }: {editor: Editor | null}) {
  const [mode, setMode] = useState<InsertMode>();
  const [value, setValue] = useState('');
  const [alt, setAlt] = useState('');
  const [selected, setSelected] = useState<Artwork>();
  const [message, setMessage] = useState('');
  const search = useDebounce(value, 300);
  const { data, loading, error } = useQuery<{pokemonList: {results: Artwork[]}}>(GET_POKEMON_SUGGESTIONS, {
    variables: { search: pokemonSearchTerm(search) }, skip: mode !== 'sprite',
  });
  const items = useQuery<{getAllItems: {results: {id: number; name: string; spriteUrl?: string}[]}}>(GET_ITEM_SUGGESTIONS, {
    variables: {search}, skip: mode !== 'item',
  });
  const catalog = mode === 'sprite' || mode === 'item';
  const state = useEditorState({editor, selector: ({editor}) => editor && ({
    bold: editor.isActive('bold'), italic: editor.isActive('italic'), h1: editor.isActive('heading', {level: 1}), h2: editor.isActive('heading', {level: 2}),
    h3: editor.isActive('heading', {level: 3}), bullets: editor.isActive('bulletList'),
    ordered: editor.isActive('orderedList'), quote: editor.isActive('blockquote'), link: editor.isActive('link'),
    table: editor.isActive('table'), undo: editor.can().undo(), redo: editor.can().redo(),
  })});
  if (!editor || !state) return null;

  const open = (kind: InsertMode) => {
    setValue(kind === 'link' ? String(editor.getAttributes('link').href ?? '') : '');
    setAlt('');
    setMessage('');
    setSelected(undefined);
    setMode(kind);
  };

  const insert = () => {
    const url = safeGuideUrl(catalog ? selected?.image : value, mode === 'link' ? 'link' : 'image');
    if (!url) { setMessage('Enter a valid URL or choose artwork.'); return; }
    if (mode === 'link') {
      const chain = editor.chain().focus().extendMarkRange('link');
      if (editor.state.selection.empty && !editor.isActive('link')) {
        chain.insertContent({type: 'text', text: url, marks: [{type: 'link', attrs: {href: url}}]}).run();
      } else chain.setLink({href: url}).run();
    } else editor.chain().focus().setImage({ src: catalog ? assetUrl(url) : url, alt: catalog ? selected?.name : alt.trim() }).run();
    setMode(undefined);
  };
  const tools = [
    {label: 'Bold', Icon: Bold, pressed: state.bold, run: () => editor.chain().focus().toggleBold().run()},
    {label: 'Italic', Icon: Italic, pressed: state.italic, run: () => editor.chain().focus().toggleItalic().run()},
    {label: 'Heading 1', Icon: Heading1, pressed: state.h1, run: () => editor.chain().focus().toggleHeading({level: 1}).run()},
    {label: 'Heading 2', Icon: Heading2, pressed: state.h2, run: () => editor.chain().focus().toggleHeading({level: 2}).run()},
    {label: 'Heading 3', Icon: Heading3, pressed: state.h3, run: () => editor.chain().focus().toggleHeading({level: 3}).run()},
    {label: 'Bullet list', Icon: List, pressed: state.bullets, run: () => editor.chain().focus().toggleBulletList().run()},
    {label: 'Numbered list', Icon: ListOrdered, pressed: state.ordered, run: () => editor.chain().focus().toggleOrderedList().run()},
    {label: 'Blockquote', Icon: Quote, pressed: state.quote, run: () => editor.chain().focus().toggleBlockquote().run()},
    {label: 'Link', Icon: Link, pressed: state.link, run: () => open('link')},
    {label: 'Insert image', Icon: Image, run: () => open('image')},
    {label: 'Insert Pokémon artwork', Icon: Target, run: () => open('sprite')},
    {label: 'Insert item artwork', Icon: Backpack, run: () => open('item')},
    {label: 'Insert table', Icon: Table, run: () => editor.chain().focus().insertTable({rows: 3, cols: 3, withHeaderRow: true}).run()},
    ...(state.table ? [
      {label: 'Add table row', Icon: Rows3, run: () => editor.chain().focus().addRowAfter().run()},
      {label: 'Add table column', Icon: Columns3, run: () => editor.chain().focus().addColumnAfter().run()},
      {label: 'Delete table', Icon: Trash2, run: () => editor.chain().focus().deleteTable().run()},
    ] : []),
    {label: 'Undo', Icon: Undo2, disabled: !state.undo, run: () => editor.chain().focus().undo().run()},
    {label: 'Redo', Icon: Redo2, disabled: !state.redo, run: () => editor.chain().focus().redo().run()},
  ];
  const title = mode === 'sprite' ? 'Insert Pokémon artwork' : mode === 'item' ? 'Insert item artwork' : mode === 'image' ? 'Insert image' : 'Chapter link';
  const results = mode === 'item'
    ? items.data?.getAllItems.results.map(({spriteUrl, ...item}) => ({...item, image: spriteUrl})) ?? []
    : data?.pokemonList.results ?? [];
  const fetchingArtwork = mode === 'item' ? items.loading : loading;
  const artworkError = mode === 'item' ? items.error : error;
  return <>
    <div className={styles.toolbar} role="group" aria-label="Text formatting">
      {tools.map(({label, Icon, pressed, disabled, run}) => <button type="button" key={label} title={label} aria-label={label}
        aria-pressed={pressed} disabled={disabled} onMouseDown={event => event.preventDefault()} onClick={run}>
        <Icon size={17} aria-hidden="true" />
      </button>)}
    </div>
    {mode && <Dialog label={title} onClose={() => setMode(undefined)} className={styles.picker}>
      <form onSubmit={event => {event.preventDefault(); insert();}} className={styles.modalCard}>
        <header className={styles.modalHeader}>
          <h2>{title}</h2><button type="button" aria-label="Close" onClick={() => setMode(undefined)}><X size={18}/></button>
        </header>
        <label>{mode === 'item' ? 'Search items' : mode === 'sprite' ? 'Search Pokémon' : 'URL'}
          <input data-dialog-focus value={value} onChange={event => { setValue(event.target.value); setSelected(undefined); setMessage(''); }} />
        </label>
        {mode === 'image' && <label>Alternative text<input value={alt} onChange={event => setAlt(event.target.value)} /></label>}
        {catalog && <div className={styles.pokemonList}>
          {fetchingArtwork ? <p role="status">Searching…</p> : artworkError ? <p role="alert">Could not load artwork.</p> : !results.length ? <p>No matches found.</p> :
            results.map(pokemon => <button key={pokemon.id} type="button" aria-pressed={selected?.id === pokemon.id} disabled={!safeGuideUrl(pokemon.image, 'image')}
              onClick={() => setSelected(pokemon)}>
              {safeGuideUrl(pokemon.image, 'image') && <img src={assetUrl(pokemon.image)} alt="" loading="lazy" />}
              <span>#{pokemon.id} · {pokemonDisplayName(pokemon.name)}</span>
            </button>)}
        </div>}
        {message && <p role="alert">{message}</p>}
        <footer className={styles.modalFooter}>
          {mode === 'link' && state.link && <button type="button" onClick={() => {
            editor.chain().focus().extendMarkRange('link').unsetLink().run(); setMode(undefined);
          }}>Remove link</button>}
          <button type="submit" disabled={catalog && !selected}>Insert</button>
        </footer>
      </form>
    </Dialog>}
  </>;
}
