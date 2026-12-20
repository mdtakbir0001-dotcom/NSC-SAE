import { Check, FileText, Image as ImageIcon, Pencil, Pin, Plus, Search, Share2, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { formatDisplayDate, getTodayIsoDate } from '../lib/dateFormat';
import { shareContent } from '../lib/share';
import type { CampusNotice, DraftAttachment, NoticeCategory } from '../types/campus';
import { AttachmentField } from './AttachmentField';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

interface NoticeBoardViewProps {
  notices: CampusNotice[];
  isAdmin: boolean;
  onCreateNotice: (
    notice: Omit<
      CampusNotice,
      | 'id'
      | 'authorId'
      | 'authorName'
      | 'pinned'
      | 'visibility'
      | 'attachmentId'
      | 'attachmentName'
      | 'attachmentKind'
    >,
    pinned: boolean,
    attachment: DraftAttachment | null,
  ) => Promise<void>;
  onUpdateNotice: (
    noticeId: string,
    notice: Pick<CampusNotice, 'title' | 'category' | 'body' | 'pinned' | 'displayDate'>,
    attachment?: DraftAttachment | null,
    removeAttachment?: boolean,
  ) => Promise<void>;
  onTogglePin: (notice: CampusNotice) => Promise<void>;
  onDeleteNotice: (notice: CampusNotice) => Promise<void>;
  onOpenAttachment: (attachmentId: string, title: string) => void;
}

const NOTICE_CATEGORIES: ('All' | NoticeCategory)[] = [
  'All',
  'Academics',
  'Examinations',
  'Clubs',
  'Administration',
];

export function NoticeBoardView({
  notices,
  isAdmin,
  onCreateNotice,
  onUpdateNotice,
  onTogglePin,
  onDeleteNotice,
  onOpenAttachment,
}: NoticeBoardViewProps) {
  const [category, setCategory] = useState<'All' | NoticeCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingNoticeId, setEditingNoticeId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [newCategory, setNewCategory] = useState<NoticeCategory>('Academics');
  const [displayDate, setDisplayDate] = useState<string>(() => getTodayIsoDate());
  const [body, setBody] = useState('');
  const [pinned, setPinned] = useState(false);
  const [attachment, setAttachment] = useState<DraftAttachment | null>(null);
  const [existingAttachmentName, setExistingAttachmentName] = useState<string>('');
  const [removeExistingAttachment, setRemoveExistingAttachment] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sharedNoticeId, setSharedNoticeId] = useState<string | null>(null);
  const [selectedNotice, setSelectedNotice] = useState<CampusNotice | null>(null);
  const [pendingDeleteNotice, setPendingDeleteNotice] = useState<CampusNotice | null>(null);

  async function handleShareNotice(notice: CampusNotice) {
    const outcome = await shareContent({
      title: `${notice.title} — Narsingdi Science College`,
      text: `${notice.category}\n${notice.body}`,
    });
    if (outcome === 'copied') {
      setSharedNoticeId(notice.id);
      window.setTimeout(() => {
        setSharedNoticeId((prev) => (prev === notice.id ? null : prev));
      }, 2200);
    }
  }

  const filteredNotices = [...notices]
    .sort((a, b) => Number(b.pinned) - Number(a.pinned))
    .filter((n) => {
      const matchesCat = category === 'All' || n.category === category;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q) ||
        n.authorName.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });

  function startEditNotice(notice: CampusNotice) {
    setEditingNoticeId(notice.id);
    setTitle(notice.title);
    setNewCategory(notice.category);
    setDisplayDate(notice.displayDate || getTodayIsoDate());
    setBody(notice.body);
    setPinned(notice.pinned);
    setAttachment(null);
    setExistingAttachmentName(notice.attachmentName || '');
    setRemoveExistingAttachment(false);
    setError('');
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetForm() {
    setEditingNoticeId(null);
    setTitle('');
    setNewCategory('Academics');
    setDisplayDate(getTodayIsoDate());
    setBody('');
    setPinned(false);
    setAttachment(null);
    setExistingAttachmentName('');
    setRemoveExistingAttachment(false);
    setError('');
    setShowForm(false);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (title.trim().length < 3 || body.trim().length < 5) {
      setError('Please enter both a notice title and announcement details.');
      return;
    }

    setSubmitting(true);
    try {
      const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(displayDate) ? displayDate : getTodayIsoDate();
      if (editingNoticeId) {
        await onUpdateNotice(
          editingNoticeId,
          {
            title: title.trim().slice(0, 140),
            category: newCategory,
            body: body.trim().slice(0, 1000),
            pinned,
            displayDate: cleanDate,
          },
          attachment,
          removeExistingAttachment,
        );
      } else {
        await onCreateNotice(
          {
            title: title.trim().slice(0, 140),
            category: newCategory,
            body: body.trim().slice(0, 1000),
            displayDate: cleanDate,
          },
          pinned,
          attachment,
        );
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save notice.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
            College Notice Board
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Official circulars, examination routines, and departmental announcements for Narsingdi Science College.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              if (showForm) {
                resetForm();
              } else {
                setEditingNoticeId(null);
                setShowForm(true);
              }
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{showForm ? 'Close Form' : 'Publish Notice'}</span>
          </button>
        )}
      </div>

      {showForm && isAdmin && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-slate-900">
            {editingNoticeId ? 'Edit Notice' : 'New Notice Announcement'}
          </h2>
          {error && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Notice Title</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="HSC Second Year Practical Exam Seating Plan"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as NoticeCategory)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              >
                <option value="Academics">Academics</option>
                <option value="Examinations">Examinations</option>
                <option value="Clubs">Clubs</option>
                <option value="Administration">Administration</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Date</label>
              <input
                type="date"
                required
                value={displayDate}
                onChange={(e) => setDisplayDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Description / Details</label>
            <textarea
              rows={4}
              required
              minLength={5}
              maxLength={1000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write clear dates, room numbers, and instructions for students..."
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
            />
          </div>

          {editingNoticeId && existingAttachmentName && !removeExistingAttachment && !attachment && (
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
              editingNoticeId
                ? 'Replace or Add Notice PDF / Image (Optional)'
                : 'Attach Notice PDF or Image (Optional)'
            }
          />

          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="rounded border-slate-300 text-[#0f2942]"
            />
            <span>Mark as Important (pin to top)</span>
          </label>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] disabled:opacity-50 rounded-lg"
            >
              {submitting ? 'Saving...' : editingNoticeId ? 'Save Changes' : 'Publish Notice'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-full md:w-fit overflow-x-auto no-scrollbar">
          {NOTICE_CATEGORIES.map((cat) => (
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

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notices..."
            className="w-full pl-9 pr-3 py-2.5 sm:py-2 text-base sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942]"
          />
        </div>
      </div>

      {/* Notices Feed */}
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {filteredNotices.length === 0 ? (
          <p className="p-10 text-sm text-slate-500 text-center">
            No notices match your current filter.
          </p>
        ) : (
          filteredNotices.map((notice) => {
            const canManage = isAdmin;
            const dateText = formatDisplayDate(notice.displayDate, notice.createdAtLabel);
            const isLong = notice.body.length > 180;
            const previewBody = isLong
              ? `${notice.body.slice(0, 180).trimEnd()}…`
              : notice.body;

            return (
              <article key={notice.id} className="p-4 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    {notice.pinned && (
                      <>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#0f1e36]">
                          <Pin className="w-3 h-3 shrink-0" />
                          <span>Important</span>
                        </span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span>{notice.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{notice.authorName}</span>
                    {dateText && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{dateText}</span>
                      </>
                    )}
                  </p>

                  {canManage && (
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditNotice(notice)}
                        aria-label={`Edit ${notice.title}`}
                        title="Edit notice"
                        className="p-2.5 sm:p-1.5 text-slate-400 hover:text-[#0f1e36] rounded transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onTogglePin(notice)}
                        aria-label={notice.pinned ? 'Unmark as important' : 'Mark as important'}
                        title={notice.pinned ? 'Unpin notice' : 'Mark important / pin'}
                        className={`p-2.5 sm:p-1.5 rounded transition-colors ${
                          notice.pinned
                            ? 'text-[#0f1e36] bg-slate-100'
                            : 'text-slate-400 hover:text-[#0f1e36]'
                        }`}
                      >
                        <Pin className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDeleteNotice(notice)}
                        aria-label={`Delete ${notice.title}`}
                        title="Delete notice"
                        className="p-2.5 sm:p-1.5 text-slate-400 hover:text-red-700 rounded transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <h2 className="mt-2 font-display text-lg sm:text-xl font-semibold text-slate-900 leading-snug">
                  <button
                    type="button"
                    onClick={() => setSelectedNotice(notice)}
                    className="text-left hover:text-[#1d4ed8] transition-colors"
                  >
                    {notice.title}
                  </button>
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {previewBody}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedNotice(notice)}
                    className="px-3.5 py-2 min-h-[42px] sm:min-h-[38px] text-xs font-semibold text-white bg-[#0f1e36] hover:bg-[#173c5f] rounded-lg transition-colors whitespace-nowrap"
                  >
                    View Details
                  </button>

                  {notice.attachmentId && (
                    <button
                      type="button"
                      onClick={() => onOpenAttachment(notice.attachmentId!, notice.title)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[42px] sm:min-h-[38px] text-xs font-medium text-[#0f1e36] bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors max-w-full"
                    >
                      {notice.attachmentKind === 'image' ? (
                        <ImageIcon className="w-4 h-4 shrink-0" />
                      ) : (
                        <FileText className="w-4 h-4 shrink-0" />
                      )}
                      <span className="truncate max-w-[140px] sm:max-w-[260px]">
                        {notice.attachmentKind === 'image' ? 'Image' : 'PDF'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleShareNotice(notice)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[42px] sm:min-h-[38px] text-xs font-medium text-slate-600 hover:text-[#0f1e36] hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors shrink-0 ml-auto"
                  >
                    {sharedNoticeId === notice.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                        <span className="text-emerald-700">Copied</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Notice Details Modal / Mobile Bottom Sheet */}
      {selectedNotice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="notice-detail-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 p-0 sm:p-4"
          onClick={() => setSelectedNotice(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl w-full max-w-xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3" aria-hidden="true" />
            <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  {selectedNotice.pinned && (
                    <>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#0f1e36]">
                        <Pin className="w-3 h-3 shrink-0" />
                        <span>Important</span>
                      </span>
                      <span aria-hidden="true">·</span>
                    </>
                  )}
                  <span>{selectedNotice.category}</span>
                  {formatDisplayDate(selectedNotice.displayDate, selectedNotice.createdAtLabel) && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">
                        {formatDisplayDate(selectedNotice.displayDate, selectedNotice.createdAtLabel)}
                      </span>
                    </>
                  )}
                </p>
                <h2
                  id="notice-detail-title"
                  className="mt-1 font-display text-xl sm:text-2xl font-semibold text-slate-900 leading-snug"
                >
                  {selectedNotice.title}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Published by {selectedNotice.authorName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNotice(null)}
                aria-label="Close notice details"
                className="p-2 -mr-2 text-slate-400 hover:text-slate-800 rounded-lg shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 py-4 overflow-y-auto space-y-4">
              <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed whitespace-pre-line">
                {selectedNotice.body}
              </p>

              {selectedNotice.attachmentId && (
                <button
                  type="button"
                  onClick={() => onOpenAttachment(selectedNotice.attachmentId!, selectedNotice.title)}
                  className="w-full inline-flex items-center justify-between gap-2 px-4 py-3 min-h-[48px] text-sm font-medium text-[#0f1e36] bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors"
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    {selectedNotice.attachmentKind === 'image' ? (
                      <ImageIcon className="w-4 h-4 shrink-0" />
                    ) : (
                      <FileText className="w-4 h-4 shrink-0" />
                    )}
                    <span className="truncate">
                      {selectedNotice.attachmentName ||
                        (selectedNotice.attachmentKind === 'image'
                          ? 'View Attached Image'
                          : 'View Attached PDF')}
                    </span>
                  </span>
                  <span className="text-xs font-semibold shrink-0">
                    {selectedNotice.attachmentKind === 'image' ? 'Open' : 'PDF'}
                  </span>
                </button>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => void handleShareNotice(selectedNotice)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] text-xs font-medium text-[#0f1e36] bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
              >
                {sharedNoticeId === selectedNotice.id ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-700" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4" />
                    <span>Share Notice</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSelectedNotice(null)}
                className="px-5 py-2.5 min-h-[44px] text-xs font-semibold text-white bg-[#0f1e36] hover:bg-[#173c5f] rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingDeleteNotice && (
        <ConfirmDeleteModal
          itemType="Notice"
          itemName={pendingDeleteNotice.title}
          onConfirm={async () => {
            const target = pendingDeleteNotice;
            await onDeleteNotice(target);
            if (selectedNotice?.id === target.id) setSelectedNotice(null);
            if (editingNoticeId === target.id) resetForm();
          }}
          onCancel={() => setPendingDeleteNotice(null)}
        />
      )}
    </div>
  );
}
