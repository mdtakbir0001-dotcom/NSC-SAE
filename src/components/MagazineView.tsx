import {
  Bookmark,
  BookOpen,
  Check,
  Clock,
  FileText,
  Image as ImageIcon,
  Pencil,
  PenLine,
  Search,
  Share2,
  Star,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { isValidCoverImageUrl } from '../lib/coverImage';
import { formatDisplayDate, getTodayIsoDate } from '../lib/dateFormat';
import { shareContent } from '../lib/share';
import type { DraftAttachment, MagazineArticle, MagazineCategory } from '../types/campus';
import { AttachmentField } from './AttachmentField';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { CoverImageField } from './CoverImageField';

interface MagazineViewProps {
  articles: MagazineArticle[];
  reviewArticles: MagazineArticle[];
  mySubmissions: MagazineArticle[];
  currentUid: string | null;
  currentUserName: string;
  isAdmin: boolean;
  onCreateArticle: (
    article: Omit<
      MagazineArticle,
      | 'id'
      | 'authorId'
      | 'authorName'
      | 'featured'
      | 'status'
      | 'reviewNote'
      | 'visibility'
      | 'attachmentId'
      | 'attachmentName'
      | 'attachmentKind'
    >,
    featured: boolean,
    attachment: DraftAttachment | null,
  ) => Promise<void>;
  onUpdateArticle: (
    articleId: string,
    article: Pick<
      MagazineArticle,
      'title' | 'subtitle' | 'category' | 'issue' | 'readTime' | 'body' | 'featured' | 'authorName' | 'displayDate' | 'imageUrl'
    >,
    attachment?: DraftAttachment | null,
    removeAttachment?: boolean,
  ) => Promise<void>;
  onApproveArticle: (article: MagazineArticle, featured: boolean) => Promise<void>;
  onDismissArticle: (article: MagazineArticle, reviewNote: string) => Promise<void>;
  onToggleFeature: (article: MagazineArticle) => Promise<void>;
  onDeleteArticle: (article: MagazineArticle) => Promise<void>;
  onOpenAttachment: (attachmentId: string, title: string) => void;
  onSignIn: () => void;
}

const MAGAZINE_CATEGORIES: ('All' | MagazineCategory)[] = [
  'All',
  'Science & Tech',
  'Campus Life',
  'Literature',
  'Opinion',
];

const BOOKMARKS_KEY = 'nsc_magazine_bookmarks_v1';

function readInitialBookmarks(): string[] {
  try {
    const raw = window.localStorage.getItem(BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function getInitials(name: string): string {
  const cleaned = name.split('·')[0].trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

type FeedMode = 'published' | 'saved' | 'pending' | 'dismissed' | 'mine';

export function MagazineView({
  articles,
  reviewArticles,
  mySubmissions,
  currentUid,
  currentUserName,
  isAdmin,
  onCreateArticle,
  onUpdateArticle,
  onApproveArticle,
  onDismissArticle,
  onToggleFeature,
  onDeleteArticle,
  onOpenAttachment,
  onSignIn,
}: MagazineViewProps) {
  const [feedMode, setFeedMode] = useState<FeedMode>('published');
  const [category, setCategory] = useState<'All' | MagazineCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [readingArticle, setReadingArticle] = useState<MagazineArticle | null>(null);
  const [expandedPostIds, setExpandedPostIds] = useState<Record<string, boolean>>({});
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => readInitialBookmarks());
  const [showWriteForm, setShowWriteForm] = useState(false);
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [authorNameInput, setAuthorNameInput] = useState('');
  const [displayDate, setDisplayDate] = useState<string>(() => getTodayIsoDate());
  const [imageUrl, setImageUrl] = useState('');
  const [newCategory, setNewCategory] = useState<MagazineCategory>('Science & Tech');
  const [issue, setIssue] = useState('Winter Issue · Vol. 12');
  const [readTime, setReadTime] = useState('3 min read');
  const [body, setBody] = useState('');
  const [featured, setFeatured] = useState(false);
  const [attachment, setAttachment] = useState<DraftAttachment | null>(null);
  const [existingAttachmentName, setExistingAttachmentName] = useState('');
  const [removeExistingAttachment, setRemoveExistingAttachment] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [dismissingId, setDismissingId] = useState<string | null>(null);
  const [dismissNote, setDismissNote] = useState('');
  const [moderatingId, setModeratingId] = useState<string | null>(null);
  const [sharedArticleId, setSharedArticleId] = useState<string | null>(null);
  const [pendingDeleteArticle, setPendingDeleteArticle] = useState<MagazineArticle | null>(null);

  async function handleShareArticle(art: MagazineArticle) {
    const outcome = await shareContent({
      title: `${art.title} — NSC Magazine`,
      text: `${art.subtitle}\nBy ${art.authorName}`,
    });
    if (outcome === 'copied') {
      setSharedArticleId(art.id);
      window.setTimeout(() => {
        setSharedArticleId((prev) => (prev === art.id ? null : prev));
      }, 2200);
    }
  }

  const pendingArticles = useMemo(
    () => reviewArticles.filter((a) => (a.status ?? 'pending') === 'pending'),
    [reviewArticles],
  );
  const dismissedArticles = useMemo(
    () => reviewArticles.filter((a) => a.status === 'dismissed'),
    [reviewArticles],
  );

  const effectiveFeedMode: FeedMode = useMemo(() => {
    if (isAdmin && feedMode === 'mine') return 'published';
    if (!isAdmin && (feedMode === 'pending' || feedMode === 'dismissed')) return 'published';
    return feedMode;
  }, [isAdmin, feedMode]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...articles]
      .sort((a, b) => Number(b.featured) - Number(a.featured))
      .filter((art) => {
        const matchesCat = category === 'All' || art.category === category;
        const matchesSearch =
          !q ||
          art.title.toLowerCase().includes(q) ||
          art.subtitle.toLowerCase().includes(q) ||
          art.body.toLowerCase().includes(q) ||
          art.authorName.toLowerCase().includes(q);
        return matchesCat && matchesSearch;
      });
  }, [articles, category, searchQuery]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: articles.length };
    for (const art of articles) {
      counts[art.category] = (counts[art.category] ?? 0) + 1;
    }
    return counts;
  }, [articles]);

  const savedArticles = useMemo(
    () => articles.filter((a) => bookmarkedIds.includes(a.id)),
    [articles, bookmarkedIds],
  );

  const contributors = useMemo(() => {
    const map = new Map<string, number>();
    for (const art of articles) {
      const display = art.authorName.split('·')[0].trim();
      map.set(display, (map.get(display) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [articles]);

  function toggleBookmark(articleId: string) {
    setBookmarkedIds((prev) => {
      const next = prev.includes(articleId)
        ? prev.filter((id) => id !== articleId)
        : [articleId, ...prev];
      try {
        window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues gracefully
      }
      return next;
    });
  }

  function toggleExpandPost(articleId: string) {
    setExpandedPostIds((prev) => ({ ...prev, [articleId]: !prev[articleId] }));
  }

  function startEditArticle(art: MagazineArticle) {
    setEditingArticleId(art.id);
    setTitle(art.title);
    setSubtitle(art.subtitle);
    setAuthorNameInput(art.authorName);
    setDisplayDate(art.displayDate || getTodayIsoDate());
    setImageUrl(art.imageUrl || '');
    setNewCategory(art.category);
    setIssue(art.issue);
    setReadTime(art.readTime);
    setBody(art.body);
    setFeatured(art.featured);
    setAttachment(null);
    setExistingAttachmentName(art.attachmentName || '');
    setRemoveExistingAttachment(false);
    setFormError('');
    setSubmitSuccess('');
    setShowWriteForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetComposer() {
    setEditingArticleId(null);
    setTitle('');
    setSubtitle('');
    setAuthorNameInput(currentUserName || '');
    setDisplayDate(getTodayIsoDate());
    setImageUrl('');
    setNewCategory('Science & Tech');
    setIssue('Winter Issue · Vol. 12');
    setReadTime('3 min read');
    setBody('');
    setFeatured(false);
    setAttachment(null);
    setExistingAttachmentName('');
    setRemoveExistingAttachment(false);
    setFormError('');
    setShowWriteForm(false);
  }

  function openComposer() {
    if (!currentUid) {
      onSignIn();
      return;
    }
    setEditingArticleId(null);
    setAuthorNameInput(currentUserName || '');
    setDisplayDate(getTodayIsoDate());
    setShowWriteForm(true);
  }

  async function handleApprove(art: MagazineArticle, shouldFeature: boolean) {
    setModeratingId(art.id);
    try {
      await onApproveArticle(art, shouldFeature);
      if (dismissingId === art.id) {
        setDismissingId(null);
        setDismissNote('');
      }
    } finally {
      setModeratingId(null);
    }
  }

  async function handleConfirmDismiss(art: MagazineArticle) {
    setModeratingId(art.id);
    try {
      await onDismissArticle(art, dismissNote);
      setDismissingId(null);
      setDismissNote('');
    } finally {
      setModeratingId(null);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setSubmitSuccess('');
    if (title.trim().length < 3 || subtitle.trim().length < 3 || body.trim().length < 20) {
      setFormError(
        'Please provide a title, short summary, and at least 20 characters for your post.',
      );
      return;
    }
    const cleanImageUrl = imageUrl.trim();
    if (cleanImageUrl && !isValidCoverImageUrl(cleanImageUrl)) {
      setFormError('Cover image must be uploaded from your device or use a valid https:// or /assets/ link.');
      return;
    }
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(displayDate) ? displayDate : getTodayIsoDate();

    setSubmitting(true);
    try {
      if (editingArticleId) {
        await onUpdateArticle(
          editingArticleId,
          {
            title: title.trim().slice(0, 140),
            subtitle: subtitle.trim().slice(0, 200),
            category: newCategory,
            issue: issue.trim().slice(0, 40) || 'Campus Feed',
            readTime: readTime.trim().slice(0, 24) || '3 min read',
            body: body.trim().slice(0, 4000),
            featured: isAdmin ? featured : false,
            authorName: (authorNameInput.trim() || currentUserName || 'NSC Editorial').slice(0, 80),
            displayDate: cleanDate,
            imageUrl: cleanImageUrl,
          },
          attachment,
          removeExistingAttachment,
        );
        resetComposer();
        setSubmitSuccess('Magazine entry updated in Firebase.');
      } else {
        await onCreateArticle(
          {
            title: title.trim().slice(0, 140),
            subtitle: subtitle.trim().slice(0, 200),
            category: newCategory,
            issue: issue.trim().slice(0, 40) || 'Campus Feed',
            readTime: readTime.trim().slice(0, 24) || '3 min read',
            body: body.trim().slice(0, 4000),
            displayDate: cleanDate,
            imageUrl: cleanImageUrl,
          },
          isAdmin ? featured : false,
          attachment,
        );
        resetComposer();
        if (!isAdmin) {
          setSubmitSuccess(
            'Your post was submitted for admin approval. It will appear in the public feed once approved.',
          );
          setFeedMode('mine');
        } else {
          setSubmitSuccess('Post published to the Campus Magazine Feed.');
          setFeedMode('published');
        }
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save post.');
    } finally {
      setSubmitting(false);
    }
  }

  const activeList = useMemo(() => {
    if (effectiveFeedMode === 'pending') return pendingArticles;
    if (effectiveFeedMode === 'dismissed') return dismissedArticles;
    if (effectiveFeedMode === 'mine') return mySubmissions;
    if (effectiveFeedMode === 'saved') return savedArticles;
    return filteredArticles;
  }, [effectiveFeedMode, pendingArticles, dismissedArticles, mySubmissions, savedArticles, filteredArticles]);

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
            Campus Magazine Feed
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Essays, lab stories, poems, and photography. Student posts go to admin for approval before publishing.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (showWriteForm ? resetComposer() : openComposer())}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          {showWriteForm ? <X className="w-4 h-4" /> : <PenLine className="w-4 h-4" />}
          <span>
            {showWriteForm
              ? 'Close Composer'
              : !currentUid
                ? 'Sign In to Submit'
                : isAdmin
                  ? 'Write a Post'
                  : 'Submit for Approval'}
          </span>
        </button>
      </div>

      {submitSuccess && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm rounded-xl px-4 py-3 flex items-center justify-between gap-4">
          <span>{submitSuccess}</span>
          <button
            type="button"
            onClick={() => setSubmitSuccess('')}
            className="text-xs font-medium underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main 2-Column Editorial Feed Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Feed Column */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {/* Inline Feed Composer Card */}
          <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
            {!showWriteForm ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#0f2942] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                    {currentUserName ? getInitials(currentUserName) : 'NS'}
                  </div>
                  <button
                    type="button"
                    onClick={openComposer}
                    className="flex-1 text-left px-4 py-2.5 text-sm text-slate-500 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors truncate"
                  >
                    Share a story, poem, science project, or campus update...
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs font-medium text-slate-600">
                  <button
                    type="button"
                    onClick={openComposer}
                    className="inline-flex items-center gap-2 px-3 py-2 min-h-[40px] hover:bg-slate-50 rounded-lg transition-colors"
                  >
                    <ImageIcon className="w-4 h-4 text-[#0f2942]" />
                    <span>Photo / PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={openComposer}
                    className="inline-flex items-center gap-2 px-3 py-2 min-h-[40px] hover:bg-slate-50 rounded-lg transition-colors"
                  >
                    <PenLine className="w-4 h-4 text-[#0f2942]" />
                    <span>Write Article</span>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-[#0f2942] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                      {currentUserName ? getInitials(currentUserName) : 'NS'}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {editingArticleId ? 'Edit Magazine Entry' : currentUserName || 'NSC Contributor'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {editingArticleId
                          ? 'Changes save directly to Firebase and update immediately for students'
                          : isAdmin
                            ? 'Publishing directly to Campus Magazine Feed (Admin)'
                            : 'Submitting for admin approval before publishing'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={resetComposer}
                    aria-label="Close composer"
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {formError && (
                  <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {formError}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Headline
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      maxLength={140}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Exploring Solar Efficiency in Our Physics Lab"
                      className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Section
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as MagazineCategory)}
                      className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
                    >
                      <option value="Science & Tech">Science & Tech</option>
                      <option value="Campus Life">Campus Life</option>
                      <option value="Literature">Literature</option>
                      <option value="Opinion">Opinion</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Short Summary
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={200}
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="One sentence telling readers what your post is about..."
                    className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Story / Article Body
                  </label>
                  <textarea
                    rows={5}
                    required
                    minLength={20}
                    maxLength={4000}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Write your full story, poem, experiment notes, or reflection here..."
                    className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {isAdmin && (
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Author / Column
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={authorNameInput}
                        onChange={(e) => setAuthorNameInput(e.target.value)}
                        placeholder="NSC Editorial"
                        className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Published Date
                    </label>
                    <input
                      type="date"
                      required
                      value={displayDate}
                      onChange={(e) => setDisplayDate(e.target.value)}
                      className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Issue</label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={issue}
                      onChange={(e) => setIssue(e.target.value)}
                      className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Read Time
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={24}
                      value={readTime}
                      onChange={(e) => setReadTime(e.target.value)}
                      className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
                    />
                  </div>
                </div>

                <CoverImageField
                  value={imageUrl}
                  onChange={setImageUrl}
                  label="Magazine Cover Image (Optional)"
                />

                {editingArticleId && existingAttachmentName && !removeExistingAttachment && !attachment && (
                  <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <span className="truncate text-slate-700 font-medium">
                      Current attachment: {existingAttachmentName}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRemoveExistingAttachment(true)}
                      className="text-red-700 hover:underline font-medium shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                )}

                <AttachmentField
                  value={attachment}
                  onChange={(next) => {
                    setAttachment(next);
                    if (next) setRemoveExistingAttachment(false);
                  }}
                  label={
                    editingArticleId
                      ? 'Replace or Add Attachment Photo / PDF (Optional)'
                      : 'Attach Photo or PDF (Optional)'
                  }
                  helperText="Add a campus photo or PDF essay directly from your phone or computer."
                />

                {isAdmin && (
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={featured}
                      onChange={(e) => setFeatured(e.target.checked)}
                      className="rounded border-slate-300 text-[#0f2942]"
                    />
                    <span>Pin as Featured Story at top of feed (Admin)</span>
                  </label>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 sm:gap-3 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={resetComposer}
                    className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto px-5 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] disabled:opacity-50 rounded-lg"
                  >
                    {submitting
                      ? editingArticleId
                        ? 'Saving...'
                        : isAdmin
                          ? 'Publishing...'
                          : 'Submitting...'
                      : editingArticleId
                        ? 'Save Changes'
                        : isAdmin
                          ? 'Publish Post'
                          : 'Submit for Approval'}
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Feed View Switcher (Published / Saved / Moderation / My Submissions) */}
          <div
            className={`flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-full sm:w-fit overflow-x-auto no-scrollbar max-w-full ${
              isAdmin || (currentUid && mySubmissions.length > 0) ? '' : 'lg:hidden'
            }`}
          >
            <button
              type="button"
              onClick={() => setFeedMode('published')}
              className={`px-3.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                effectiveFeedMode === 'published'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Published Feed ({articles.length})
            </button>
            <button
              type="button"
              onClick={() => setFeedMode('saved')}
              className={`lg:hidden px-3.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                effectiveFeedMode === 'saved'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Saved ({savedArticles.length})
            </button>
            {isAdmin ? (
              <>
                <button
                  type="button"
                  onClick={() => setFeedMode('pending')}
                  className={`px-3.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    effectiveFeedMode === 'pending'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pending Approval ({pendingArticles.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFeedMode('dismissed')}
                  className={`px-3.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    effectiveFeedMode === 'dismissed'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Dismissed ({dismissedArticles.length})
                </button>
              </>
            ) : currentUid && mySubmissions.length > 0 ? (
              <button
                type="button"
                onClick={() => setFeedMode('mine')}
                className={`px-3.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  effectiveFeedMode === 'mine'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                My Submissions ({mySubmissions.length})
              </button>
            ) : null}
          </div>

          {/* Feed Filter & Search (for published feed) */}
          {effectiveFeedMode === 'published' && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-full sm:w-fit overflow-x-auto no-scrollbar max-w-full">
                {MAGAZINE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      category === cat
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-56">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search feed..."
                  className="w-full pl-9 pr-3 py-2.5 sm:py-2 text-base sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942]"
                />
              </div>
            </div>
          )}

          {/* Vertical Feed Stream / Moderation Stream */}
          {activeList.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
              <p className="font-display text-lg font-semibold text-slate-900">
                {effectiveFeedMode === 'pending'
                  ? 'No posts waiting for approval'
                  : effectiveFeedMode === 'dismissed'
                    ? 'No dismissed submissions'
                    : effectiveFeedMode === 'mine'
                      ? 'No pending or dismissed submissions'
                      : effectiveFeedMode === 'saved'
                        ? 'No saved stories yet'
                        : 'No stories match your filter'}
              </p>
              <p className="text-sm text-slate-500">
                {effectiveFeedMode === 'pending'
                  ? 'Student magazine submissions will appear here for you to approve or dismiss.'
                  : effectiveFeedMode === 'dismissed'
                    ? 'Any student submission you dismiss will stay here for reference or re-approval.'
                    : effectiveFeedMode === 'mine'
                      ? 'Submit a story above and track its approval status here.'
                      : effectiveFeedMode === 'saved'
                        ? 'Tap Save on any story in the feed to keep it here for offline reading later.'
                        : 'Try clearing the search box or switching to All sections.'}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {activeList.map((art) => {
                const isModerationItem =
                  effectiveFeedMode === 'pending' ||
                  effectiveFeedMode === 'dismissed' ||
                  effectiveFeedMode === 'mine';
                const canModerate = Boolean(
                  currentUid && (art.authorId === currentUid || isAdmin),
                );
                const isExpanded = Boolean(expandedPostIds[art.id]);
                const isBookmarked = bookmarkedIds.includes(art.id);
                const statusValue = art.status ?? 'approved';
                const previewText =
                  art.body.length > 290 && !isExpanded && !isModerationItem
                    ? `${art.body.slice(0, 290).trimEnd()}...`
                    : art.body;

                return (
                  <article
                    key={art.id}
                    className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
                  >
                    {/* Author Header */}
                    <div className="px-4 sm:px-6 pt-4 sm:pt-5 pb-3 flex items-start justify-between gap-2.5 sm:gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-[#0f2942] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                          {getInitials(art.authorName)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {art.authorName}
                          </p>
                          <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            {statusValue === 'pending' && (
                              <>
                                <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                                  <Clock className="w-3 h-3" />
                                  Pending Approval
                                </span>
                                <span aria-hidden="true">·</span>
                              </>
                            )}
                            {statusValue === 'dismissed' && (
                              <>
                                <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                                  <XCircle className="w-3 h-3" />
                                  Dismissed
                                </span>
                                <span aria-hidden="true">·</span>
                              </>
                            )}
                            {statusValue === 'approved' && art.featured && (
                              <>
                                <span className="font-semibold text-[#0f2942]">Featured</span>
                                <span aria-hidden="true">·</span>
                              </>
                            )}
                            <span>{art.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDisplayDate(art.displayDate, art.createdAtLabel) || art.issue}</span>
                            <span aria-hidden="true">·</span>
                            <span>{art.readTime}</span>
                          </p>
                        </div>
                      </div>

                      {canModerate && (
                        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0 -mr-1.5">
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => startEditArticle(art)}
                              aria-label={`Edit ${art.title}`}
                              title="Edit magazine entry"
                              className="p-2.5 sm:p-1.5 text-slate-400 hover:text-[#0f2942] rounded-lg transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          )}
                          {isAdmin && !isModerationItem && (
                            <button
                              type="button"
                              onClick={() => void onToggleFeature(art)}
                              aria-label={art.featured ? 'Unpin story' : 'Feature story'}
                              title={art.featured ? 'Unfeature story' : 'Feature story'}
                              className={`p-2.5 sm:p-1.5 rounded-lg transition-colors ${
                                art.featured
                                  ? 'text-[#0f2942] bg-slate-100'
                                  : 'text-slate-400 hover:text-[#0f2942]'
                              }`}
                            >
                              <Star className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setPendingDeleteArticle(art)}
                            aria-label={`Delete ${art.title}`}
                            title="Delete magazine entry"
                            className="p-2.5 sm:p-1.5 text-slate-400 hover:text-red-700 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Title, Deck & Inline Story Body */}
                    <div className="px-4 sm:px-6 pb-4 space-y-2.5">
                      <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900 leading-snug text-balance">
                        <button
                          type="button"
                          onClick={() => setReadingArticle(art)}
                          className="text-left hover:text-[#1d4ed8] transition-colors"
                        >
                          {art.title}
                        </button>
                      </h2>
                      <p className="text-sm sm:text-[15px] font-medium text-slate-700 leading-relaxed">
                        {art.subtitle}
                      </p>
                      <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                        {previewText}
                      </p>
                      {!isModerationItem && art.body.length > 290 && (
                        <button
                          type="button"
                          onClick={() => toggleExpandPost(art.id)}
                          className="text-xs font-semibold text-[#0f2942] hover:text-[#1d4ed8]"
                        >
                          {isExpanded ? 'Show less' : 'Read more'}
                        </button>
                      )}
                      {statusValue === 'dismissed' && art.reviewNote && (
                        <div className="mt-3 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-900">
                          <span className="font-semibold">Admin note: </span>
                          {art.reviewNote}
                        </div>
                      )}
                    </div>

                    {/* Full-bleed Feed Image (for starter editorial imagery) */}
                    {art.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setReadingArticle(art)}
                        className="block w-full aspect-[16/9] bg-slate-100 overflow-hidden"
                      >
                        <img
                          src={art.imageUrl}
                          alt={art.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover hover:scale-[1.01] transition-transform duration-300"
                        />
                      </button>
                    )}

                    {/* Attached PDF or Uploaded Photo Trigger */}
                    {art.attachmentId && (
                      <div className="px-4 sm:px-6 pb-4">
                        <button
                          type="button"
                          onClick={() => onOpenAttachment(art.attachmentId!, art.title)}
                          className="w-full sm:w-auto inline-flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-[#0f2942] bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors max-w-full"
                        >
                          {art.attachmentKind === 'image' ? (
                            <ImageIcon className="w-4 h-4 shrink-0" />
                          ) : (
                            <FileText className="w-4 h-4 shrink-0" />
                          )}
                          <span className="truncate max-w-[260px] sm:max-w-md">
                            {art.attachmentName ||
                              (art.attachmentKind === 'image'
                                ? 'View Attached Photo'
                                : 'View Attached PDF')}
                          </span>
                          <span aria-hidden="true" className="text-slate-400">·</span>
                          <span className="whitespace-nowrap shrink-0">
                            {art.attachmentKind === 'image' ? 'Open Photo' : 'Open PDF'}
                          </span>
                        </button>
                      </div>
                    )}

                    {/* Feed Action Bar / Moderation Action Bar */}
                    {isAdmin && isModerationItem ? (
                      <div className="px-4 sm:px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <button
                            type="button"
                            onClick={() => setReadingArticle(art)}
                            className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-semibold text-[#0f2942] hover:text-[#1d4ed8] w-fit"
                          >
                            <BookOpen className="w-4 h-4" />
                            <span>Open Reader</span>
                          </button>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={moderatingId === art.id}
                              onClick={() => void handleApprove(art, false)}
                              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] disabled:opacity-50 rounded-lg transition-colors"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{statusValue === 'dismissed' ? 'Approve & Publish' : 'Approve'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={moderatingId === art.id}
                              onClick={() => void handleApprove(art, true)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium text-[#0f2942] bg-white hover:bg-slate-100 border border-slate-200 disabled:opacity-50 rounded-lg transition-colors"
                            >
                              <Star className="w-3.5 h-3.5" />
                              <span>Approve & Feature</span>
                            </button>
                            {statusValue === 'pending' && (
                              <button
                                type="button"
                                disabled={moderatingId === art.id}
                                onClick={() => {
                                  if (dismissingId === art.id) {
                                    setDismissingId(null);
                                    setDismissNote('');
                                  } else {
                                    setDismissingId(art.id);
                                    setDismissNote('');
                                  }
                                }}
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 disabled:opacity-50 rounded-lg transition-colors"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Dismiss</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {dismissingId === art.id && (
                          <div className="pt-2 border-t border-slate-200/80 space-y-2.5">
                            <input
                              type="text"
                              maxLength={300}
                              value={dismissNote}
                              onChange={(e) => setDismissNote(e.target.value)}
                              placeholder="Optional note for student (e.g., please add references or shorten headline)..."
                              className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
                            />
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setDismissingId(null);
                                  setDismissNote('');
                                }}
                                className="px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium text-slate-600 hover:text-slate-900"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={moderatingId === art.id}
                                onClick={() => void handleConfirmDismiss(art)}
                                className="px-3.5 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium text-white bg-rose-700 hover:bg-rose-800 disabled:opacity-50 rounded-lg"
                              >
                                Confirm Dismiss
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="px-4 sm:px-6 py-2.5 sm:py-3 border-t border-slate-100 flex items-center justify-between gap-3">
                        {isModerationItem ? (
                          <span className="text-xs text-slate-500 leading-snug">
                            {statusValue === 'pending'
                              ? 'Visible only to you and college admin until approved.'
                              : 'Not published to the public Magazine feed.'}
                          </span>
                        ) : (
                          <div className="flex items-center gap-4">
                            <button
                              type="button"
                              onClick={() => toggleBookmark(art.id)}
                              className={`inline-flex items-center gap-1.5 min-h-[38px] text-xs font-medium transition-colors ${
                                isBookmarked
                                  ? 'text-[#0f2942]'
                                  : 'text-slate-500 hover:text-slate-900'
                              }`}
                            >
                              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-[#0f2942]' : ''}`} />
                              <span>{isBookmarked ? 'Saved' : 'Save'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleShareArticle(art)}
                              className="inline-flex items-center gap-1.5 min-h-[38px] text-xs font-medium text-slate-500 hover:text-[#0f2942] transition-colors"
                            >
                              {sharedArticleId === art.id ? (
                                <>
                                  <Check className="w-4 h-4 text-emerald-700" />
                                  <span className="text-emerald-700">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Share2 className="w-4 h-4" />
                                  <span>Share</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => setReadingArticle(art)}
                          className="inline-flex items-center gap-1.5 min-h-[38px] text-xs font-semibold text-[#0f2942] hover:text-[#1d4ed8] transition-colors whitespace-nowrap shrink-0"
                        >
                          <BookOpen className="w-4 h-4" />
                          <span>Read</span>
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Editorial Sidebar (desktop) */}
        <aside className="hidden lg:block lg:col-span-4 space-y-5 sticky top-24">
          {isAdmin && (
            <section className="bg-white border border-slate-200 rounded-2xl p-5">
              <h2 className="font-display text-base font-semibold text-slate-900 pb-3 border-b border-slate-100">
                Editorial Review Queue
              </h2>
              <ul className="divide-y divide-slate-100">
                <li>
                  <button
                    type="button"
                    onClick={() => setFeedMode('pending')}
                    className={`w-full py-2.5 flex items-center justify-between text-sm transition-colors ${
                      effectiveFeedMode === 'pending'
                        ? 'font-semibold text-[#0f2942]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>Pending Approval</span>
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        pendingArticles.length > 0
                          ? 'font-semibold text-amber-700'
                          : 'text-slate-400'
                      }`}
                    >
                      {pendingArticles.length}
                    </span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setFeedMode('dismissed')}
                    className={`w-full py-2.5 flex items-center justify-between text-sm transition-colors ${
                      effectiveFeedMode === 'dismissed'
                        ? 'font-semibold text-[#0f2942]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>Dismissed</span>
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      {dismissedArticles.length}
                    </span>
                  </button>
                </li>
              </ul>
            </section>
          )}

          <section className="bg-white border border-slate-200 rounded-2xl p-5">
            <h2 className="font-display text-base font-semibold text-slate-900 pb-3 border-b border-slate-100">
              Browse Sections
            </h2>
            <ul className="divide-y divide-slate-100">
              {MAGAZINE_CATEGORIES.map((cat) => (
                <li key={cat}>
                  <button
                    type="button"
                    onClick={() => {
                      setFeedMode('published');
                      setCategory(cat);
                    }}
                    className={`w-full py-2.5 flex items-center justify-between text-sm transition-colors ${
                      effectiveFeedMode === 'published' && category === cat
                        ? 'font-semibold text-[#0f2942]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>{cat === 'All' ? 'All Stories' : cat}</span>
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      {categoryCounts[cat] ?? 0}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-5">
            <h2 className="font-display text-base font-semibold text-slate-900 pb-3 border-b border-slate-100">
              Saved Reading List
            </h2>
            {savedArticles.length === 0 ? (
              <p className="pt-3 text-xs text-slate-500 leading-relaxed">
                Click <strong>Save for later</strong> on any story to keep it here for quick reading.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {savedArticles.map((saved) => (
                  <li key={saved.id} className="py-3 first:pt-3 last:pb-0">
                    <button
                      type="button"
                      onClick={() => setReadingArticle(saved)}
                      className="text-left group w-full"
                    >
                      <p className="text-sm font-semibold text-slate-900 group-hover:text-[#1d4ed8] leading-snug line-clamp-2">
                        {saved.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 truncate">
                        {saved.authorName} · {saved.readTime}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {contributors.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-2xl p-5">
              <h2 className="font-display text-base font-semibold text-slate-900 pb-3 border-b border-slate-100">
                Contributors
              </h2>
              <ul className="divide-y divide-slate-100">
                {contributors.map(([author, count]) => (
                  <li key={author} className="py-2.5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSearchQuery(author)}
                      className="flex items-center gap-2.5 min-w-0 text-left hover:text-[#1d4ed8]"
                    >
                      <div className="w-7 h-7 rounded-full bg-slate-100 text-[#0f2942] text-[10px] font-semibold flex items-center justify-center shrink-0">
                        {getInitials(author)}
                      </div>
                      <span className="text-xs font-medium text-slate-800 truncate">{author}</span>
                    </button>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                      {count} {count === 1 ? 'post' : 'posts'}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      {/* Full Article Reader Modal */}
      {readingArticle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="magazine-reader-title"
          className="fixed inset-0 z-50 bg-slate-950/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl max-w-2xl w-full max-h-[92vh] sm:max-h-[88vh] overflow-y-auto shadow-2xl pb-safe">
            {readingArticle.imageUrl && (
              <div className="aspect-[16/9] w-full bg-slate-100 overflow-hidden">
                <img
                  src={readingArticle.imageUrl}
                  alt={readingArticle.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="p-5 sm:p-8 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <p className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                  <span>{readingArticle.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{readingArticle.issue}</span>
                  <span aria-hidden="true">·</span>
                  <span>{readingArticle.readTime}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setReadingArticle(null)}
                  aria-label="Close article reader"
                  className="p-2.5 sm:p-1.5 -mr-1.5 -mt-1.5 text-slate-400 hover:text-slate-700 rounded-lg shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div>
                <h2
                  id="magazine-reader-title"
                  className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 leading-tight text-balance"
                >
                  {readingArticle.title}
                </h2>
                <p className="mt-2 text-base text-slate-600 leading-relaxed">
                  {readingArticle.subtitle}
                </p>
                <p className="mt-3 text-xs font-medium text-slate-700">
                  By {readingArticle.authorName}
                  {formatDisplayDate(readingArticle.displayDate, readingArticle.createdAtLabel)
                    ? ` · ${formatDisplayDate(readingArticle.displayDate, readingArticle.createdAtLabel)}`
                    : ''}
                </p>
              </div>

              {readingArticle.attachmentId && (
                <div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAttachment(readingArticle.attachmentId!, readingArticle.title)
                    }
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-xs font-medium text-[#0f2942] bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg"
                  >
                    {readingArticle.attachmentKind === 'image' ? (
                      <ImageIcon className="w-4 h-4 shrink-0" />
                    ) : (
                      <FileText className="w-4 h-4 shrink-0" />
                    )}
                    <span className="truncate">
                      {readingArticle.attachmentName ||
                        (readingArticle.attachmentKind === 'image'
                          ? 'View Attached Photo'
                          : 'View Attached PDF')}
                    </span>
                  </button>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {readingArticle.body}
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => toggleBookmark(readingArticle.id)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] text-xs font-medium text-slate-600 hover:text-[#0f2942]"
                  >
                    <Bookmark
                      className={`w-4 h-4 ${
                        bookmarkedIds.includes(readingArticle.id) ? 'fill-[#0f2942] text-[#0f2942]' : ''
                      }`}
                    />
                    <span>
                      {bookmarkedIds.includes(readingArticle.id) ? 'Saved' : 'Save'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleShareArticle(readingArticle)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] text-xs font-medium text-slate-600 hover:text-[#0f2942]"
                  >
                    {sharedArticleId === readingArticle.id ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-700" />
                        <span className="text-emerald-700">Copied</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-4 h-4" />
                        <span>Share</span>
                      </>
                    )}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setReadingArticle(null)}
                  className="px-5 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] rounded-lg"
                >
                  Close Reader
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {pendingDeleteArticle && (
        <ConfirmDeleteModal
          itemType="Magazine Entry"
          itemName={pendingDeleteArticle.title}
          onConfirm={async () => {
            const target = pendingDeleteArticle;
            await onDeleteArticle(target);
            if (readingArticle?.id === target.id) setReadingArticle(null);
            if (editingArticleId === target.id) resetComposer();
          }}
          onCancel={() => setPendingDeleteArticle(null)}
        />
      )}
    </div>
  );
}
