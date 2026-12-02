import type { CSSProperties } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableHeader } from '@tiptap/extension-table-header';
import { TableCell } from '@tiptap/extension-table-cell';
import { useQuery, useMutation, gql } from '@apollo/client';
import { BookOpen, Eye, FilePenLine, Plus, Save, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import EditorToolbar from '../components/EditorToolbar';
import { GuideHero, GuideScope, guideColor, GuideCover, GuideContent, useGuideDlcScopes } from '../features/walkthrough/GuideUI';
import { guidePlainText, prepareGuide, sanitizeGuideHtml } from '../features/walkthrough/guideContent';
import { GET_WALKTHROUGHS, safeGuideUrl, sortChapters, type Chapter, type GuideLanguage } from '../features/walkthrough/guideData';
import guideStyles from '../styles/features/Guide.module.scss';
import styles from '../styles/pages/AdminWalkthrough.module.scss';

const UPSERT_WALKTHROUGH = gql`
  mutation UpsertWalkthrough($id: Int, $gameVersion: String!, $chapterTitle: String!, $description: String, $coverImage: String, $content: String!, $order: Int!, $language: String) {
    upsertWalkthrough(id: $id, gameVersion: $gameVersion, chapterTitle: $chapterTitle, description: $description, coverImage: $coverImage, content: $content, order: $order, language: $language) {
      id gameVersion chapterTitle description coverImage content order language
    }
  }
`;
const DELETE_WALKTHROUGH = gql`mutation DeleteWalkthrough($id: Int!) { deleteWalkthrough(id: $id) }`;

type Draft = { id: number | null; chapterTitle: string; description: string; coverImage: string; order: string };
const emptyDraft: Draft = {id: null, chapterTitle: '', description: '', coverImage: '', order: ''};

export default function AdminWalkthrough() {
  const [gameVersion, setGame] = useState('emerald');
  const [language, setLanguage] = useState<GuideLanguage>('vi');
  const { dlcScopes, error: scopesError, refetch: refetchScopes } = useGuideDlcScopes();
  const dlc = dlcScopes.find(option => option.name === gameVersion);
  const [draft, setDraft] = useState(emptyDraft);
  const [preview, setPreview] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const editedContent = useRef(false);
  const [pendingDelete, setPendingDelete] = useState<Chapter>();
  const [discard, setDiscard] = useState<(() => void) | null>(null);
  const [feedback, setFeedback] = useState<{message: string; error?: boolean}>();
  const [previewHtml, setPreviewHtml] = useState('');
  const { data, loading, error, refetch } = useQuery<{getWalkthroughs: Chapter[]}>(GET_WALKTHROUGHS, {
    variables: {gameVersion, language},
  });
  const [upsert, {loading: saving}] = useMutation<{upsertWalkthrough: Chapter}>(UPSERT_WALKTHROUGH);
  const [remove, {loading: deleting}] = useMutation<{deleteWalkthrough: boolean}>(DELETE_WALKTHROUGH);
  const busy = saving || deleting;
  const chapters = useMemo(() => sortChapters((data?.getWalkthroughs ?? []).filter(chapter =>
    chapter.gameVersion.toLowerCase() === gameVersion && chapter.language.toLowerCase() === language)), [data, gameVersion, language]);
  const suggestedOrder = String(Math.max(0, ...chapters.map(chapter => chapter.order)) + 1);
  const order = draft.order || suggestedOrder;
  const editor = useEditor({
    extensions: [StarterKit.configure({link: {openOnClick: false,
      isAllowedUri: url => Boolean(safeGuideUrl(url, 'link'))}}), Image, Table.configure({resizable: true}), TableRow, TableHeader, TableCell],
    content: '',
    editorProps: {attributes: {class: guideStyles.prose, role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Chapter content'}},
    onUpdate: () => { editedContent.current = true; setDirty(true); setFeedback(undefined); },
  });

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const open = (chapter?: Chapter) => {
    setDraft(chapter ? {
      id: chapter.id, chapterTitle: chapter.chapterTitle, description: chapter.description ?? '',
      coverImage: chapter.coverImage ?? '', order: String(chapter.order),
    } : emptyDraft);
    editor?.commands.setContent(chapter ? sanitizeGuideHtml(chapter.content) : '', {emitUpdate: false});
    editedContent.current = false;
    setDirty(false);
    setLibraryOpen(false);
    setPreview(false);
    setFeedback(undefined);
  };

  const guard = (action: () => void) => {
    if (busy) return;
    if (dirty) setDiscard(() => action);
    else action();
  };

  const update = (key: keyof Omit<Draft, 'id'>, value: string) => {
    setDraft(draft => ({...draft, [key]: value}));
    setDirty(true);
    setFeedback(undefined);
  };

  const save = async () => {
    if (!editor || busy) return;
    const chapterTitle = draft.chapterTitle.trim();
    const coverImage = safeGuideUrl(draft.coverImage, 'image');
    const chapterOrder = Number(order);
    if (!chapterTitle || editor.isEmpty || !Number.isInteger(chapterOrder) || chapterOrder < 1 || chapterOrder > 2147483647) {
      setFeedback({message: 'Enter a title, content and a positive whole-number position.', error: true});
      return;
    }
    if (draft.coverImage.trim() && !coverImage) {
      setFeedback({message: 'Enter a valid HTTP or HTTPS cover URL, or a local asset path.', error: true});
      return;
    }
    try {
      const existing = chapters.find(chapter => chapter.id === draft.id);
      // Metadata-only changes should preserve the original stored article markup.
      const content = existing && !editedContent.current ? existing.content : sanitizeGuideHtml(editor.getHTML());
      const response = await upsert({ variables: { id: draft.id, gameVersion, language, chapterTitle,
        description: draft.description, coverImage, order: chapterOrder, content } });
      const saved = response.data?.upsertWalkthrough;
      if (!saved) throw new Error('Missing save confirmation');
      open(saved);
      setFeedback({message: 'Chapter saved.'});
      void refetch().catch(() => setFeedback({message: 'Chapter saved. Refresh to update the chapter list.'}));
    } catch {
      setFeedback({message: 'Could not save the chapter. Your changes are still here.', error: true});
    }
  };

  const deleteChapter = async () => {
    if (!pendingDelete || busy) return;
    try {
      const response = await remove({variables: {id: pendingDelete.id}});
      if (!response.data?.deleteWalkthrough) throw new Error('Missing delete confirmation');
      if (draft.id === pendingDelete.id) open();
      setPendingDelete(undefined);
      setFeedback({message: 'Chapter deleted.'});
      void refetch().catch(() => setFeedback({message: 'Chapter deleted. Refresh to update the chapter list.'}));
    } catch {
      setPendingDelete(undefined);
      setFeedback({message: 'Could not delete the chapter.', error: true});
    }
  };

  return <div className={styles.page} style={{'--guide-color': guideColor(dlc?.parentGames[0] ?? gameVersion)} as CSSProperties}>
    <GuideHero game={gameVersion} dlc={dlc} language={language} chapterCount={!loading && !error ? chapters.length : undefined} editor
      controls={<GuideScope game={gameVersion} language={language} dlcScopes={dlcScopes} editor
        retryScopes={scopesError ? () => void refetchScopes().catch(() => {}) : undefined}
        onGame={value => guard(() => {setGame(value); open();})}
        onLanguage={value => guard(() => {setLanguage(value); open();})} />} />
    <div className={styles.workspace}>
      <aside className={styles.library} aria-label="Chapter management" data-expanded={libraryOpen}>
        <div className={styles.libraryHeader}><h2>Chapters</h2><button type="button" className={styles.expandLibrary} aria-controls="cms-chapters" aria-expanded={libraryOpen} onClick={() => setLibraryOpen(value => !value)}>{libraryOpen ? 'Hide list' : 'Show list'}</button><button onClick={() => guard(() => open())} disabled={busy}><Plus size={16} /> New</button></div>
        {loading && <p role="status">Loading chapters…</p>}
        {error && <p role="alert">Could not load chapters. <button onClick={() => void refetch()}>Retry</button></p>}
        {!loading && !error && !chapters.length && <p>No chapters in this language for this game.</p>}
        <ol className={styles.chapterList} id="cms-chapters">{chapters.map(chapter => <li key={chapter.id}>
          <button disabled={busy} aria-current={draft.id === chapter.id ? 'true' : undefined}
            onClick={() => { if (draft.id !== chapter.id) guard(() => open(chapter)); }}>
            <span>{String(chapter.order).padStart(2, '0')}</span>{guidePlainText(chapter.chapterTitle)}
          </button>
          <button type="button" className={styles.delete} aria-label={'Delete ' + guidePlainText(chapter.chapterTitle)}
            disabled={busy} onClick={() => {
              if (dirty && draft.id === chapter.id) guard(() => setPendingDelete(chapter));
              else setPendingDelete(chapter);
            }}><Trash2 size={16} /></button>
        </li>)}</ol>
        <Link to="/walkthrough" target="_blank" rel="noopener noreferrer"><BookOpen size={16} /> Open reader</Link>
      </aside>
      <section className={styles.document} aria-label="Chapter editor">
        <header className={styles.documentHeader}>
          <div><p>{draft.id ? 'Editing chapter ' + order : 'New chapter'}</p>
            <h2>{draft.chapterTitle ? guidePlainText(draft.chapterTitle) : 'Chapter editor'}</h2></div>
          <div className={styles.documentActions}>
            <button type="button" aria-pressed={preview} disabled={busy} onClick={() => {
              if (!preview && editor) setPreviewHtml(prepareGuide(editor.getHTML(), 'guide-preview', language, draft.chapterTitle).html);
              setPreview(!preview);
            }}>{preview ? <FilePenLine size={16} /> : <Eye size={16} />}{preview ? 'Edit' : 'Preview'}</button>
            <button type="button" className={styles.save} disabled={busy || !editor || loading} onClick={() => void save()}>
              <Save size={16} />{saving ? 'Saving…' : 'Save chapter'}
            </button>
          </div>
        </header>
        {dirty && <p className={styles.draftStatus}>Unsaved changes</p>}
        {feedback && <p className={styles.feedback} data-error={Boolean(feedback.error)} role={feedback.error ? 'alert' : 'status'}>{feedback.message}</p>}
        <div hidden={preview} className={styles.editView}>
          <fieldset className={styles.metadata} disabled={busy}>
            <legend>Chapter information</legend>
            <label>Chapter title<input value={draft.chapterTitle} onChange={event => update('chapterTitle', event.target.value)} /></label>
            <label>Order<input type="number" min={1} step={1} value={order} onChange={event => update('order', event.target.value)} /></label>
            <label>Summary<textarea rows={2} value={draft.description} onChange={event => update('description', event.target.value)} /></label>
            <label>Cover image URL<input type="text" inputMode="url" value={draft.coverImage} onChange={event => update('coverImage', event.target.value)} /></label>
          </fieldset>
          <div className={styles.editor} inert={busy || undefined}>
            <EditorToolbar editor={editor} />
            <EditorContent editor={editor} />
          </div>
        </div>
        {preview && <div className={styles.preview} lang={language}>
          <p>{draft.description && guidePlainText(draft.description)}</p>
          <GuideCover src={draft.coverImage} alt="" />
          <GuideContent html={previewHtml} />
        </div>}
      </section>
    </div>
    {discard && <ConfirmDialog title="Discard unsaved changes?" confirmLabel="Continue" onClose={() => setDiscard(null)}
      onConfirm={() => {setDiscard(null); discard();}}><p>The current draft has changes that have not been saved.</p></ConfirmDialog>}
    {pendingDelete && <ConfirmDialog title="Delete chapter?" confirmLabel="Delete chapter" danger busy={deleting}
      onClose={() => setPendingDelete(undefined)} onConfirm={() => void deleteChapter()}>
      <p>“{guidePlainText(pendingDelete.chapterTitle)}” will be permanently deleted.</p>
    </ConfirmDialog>}
  </div>;
}
