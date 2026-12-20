import {
  AlertCircle,
  BookOpen,
  Download,
  Library,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { isValidCoverImageUrl } from '../lib/coverImage';
import {
  LIBRARY_CATEGORIES,
  formatLibraryError,
  getBookDownloadUrl,
  getSubjectCoverPalette,
  hasAvailablePdf,
  isValidLibraryPdfUrl,
} from '../lib/library';
import { FIELD_LIMITS, type LibraryBook } from '../types/campus';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { CoverImageField } from './CoverImageField';
import { LibraryPdfReaderModal } from './LibraryPdfReaderModal';

interface LibraryViewProps {
  books: LibraryBook[];
  isAdmin: boolean;
  isPreviewMode: boolean;
  onCreateBook: (
    book: Omit<LibraryBook, 'id' | 'authorId' | 'visibility' | 'isPreviewOnly'>,
  ) => Promise<void>;
  onUpdateBook: (
    bookId: string,
    book: Pick<LibraryBook, 'title' | 'author' | 'category' | 'coverUrl' | 'pdfUrl' | 'isDemo'>,
  ) => Promise<void>;
  onDeleteBook: (book: LibraryBook) => Promise<void>;
}

function BookCoverArt({ book }: { book: LibraryBook }) {
  const [imgFailed, setImgFailed] = useState(false);
  const palette = getSubjectCoverPalette(book.category);
  const showImage = Boolean(book.coverUrl && !imgFailed);

  if (showImage) {
    return (
      <div className="relative aspect-[3/4] w-full bg-slate-100 overflow-hidden border-b border-slate-200">
        <img
          src={book.coverUrl}
          alt={`${book.title} cover`}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
        {book.isDemo && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-950 bg-amber-300/95 border border-amber-400/60 rounded-md shadow-xs">
            Demo Book
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[3/4] w-full bg-gradient-to-br ${palette.bg} text-white overflow-hidden border-b border-slate-200 flex flex-col justify-between p-4 sm:p-5`}
    >
      {/* Decorative Spine */}
      <div
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-2 ${palette.stripe} opacity-85`}
      />
      {/* Subtle geometric accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-8 w-28 h-28 rounded-full border border-white/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-3 -bottom-10 w-36 h-36 rounded-full bg-white/[0.04]"
      />

      <div className="relative pl-2 flex items-start justify-between gap-2">
        <span
          className={`inline-block px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider border rounded-md ${palette.badge}`}
        >
          {book.category}
        </span>
        {book.isDemo && (
          <span className="px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-950 bg-amber-300 rounded">
            Demo
          </span>
        )}
      </div>

      <div className="relative pl-2 my-auto py-3">
        <p className={`text-[10px] font-semibold uppercase tracking-[0.16em] ${palette.accent}`}>
          Narsingdi Science College
        </p>
        <h3 className="mt-2 font-display text-lg sm:text-xl font-bold leading-snug text-white line-clamp-3">
          {book.title.replace(/\s*—\s*Demo Book$/i, '')}
        </h3>
        <div className={`mt-3 h-0.5 w-10 ${palette.stripe} rounded-full`} />
      </div>

      <div className="relative pl-2">
        <p className="text-[11px] text-white/80 line-clamp-1">{book.author}</p>
        <p className="mt-0.5 text-[10px] text-white/55">
          {hasAvailablePdf(book.pdfUrl) ? 'Digital PDF Edition' : 'Sample Entry · PDF Pending'}
        </p>
      </div>
    </div>
  );
}

export function LibraryView({
  books,
  isAdmin,
  isPreviewMode,
  onCreateBook,
  onUpdateBook,
  onDeleteBook,
}: LibraryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [readerBook, setReaderBook] = useState<LibraryBook | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null,
  );
  const [pendingDelete, setPendingDelete] = useState<LibraryBook | null>(null);

  // Add / Edit modal state (Admin only)
  const [formOpen, setFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<LibraryBook | null>(null);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState<string>('Physics');
  const [coverUrl, setCoverUrl] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [isDemo, setIsDemo] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const categories = useMemo(() => {
    const unique = new Set<string>();
    books.forEach((b) => {
      if (b.category.trim()) unique.add(b.category.trim());
    });
    return ['All', ...Array.from(unique).sort((a, b) => a.localeCompare(b))];
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return books.filter((book) => {
      const catMatch =
        selectedCategory === 'All' ||
        book.category.trim().toLowerCase() === selectedCategory.toLowerCase();
      if (!catMatch) return false;
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.category.toLowerCase().includes(q)
      );
    });
  }, [books, selectedCategory, searchQuery]);

  function flash(kind: 'success' | 'error', text: string) {
    setNoticeMessage({ kind, text });
    window.setTimeout(() => {
      setNoticeMessage((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  }

  function openAddModal() {
    setEditingBook(null);
    setTitle('');
    setAuthor('');
    setCategory('Physics');
    setCoverUrl('');
    setPdfUrl('');
    setIsDemo(false);
    setFormError('');
    setFormOpen(true);
  }

  function openEditModal(book: LibraryBook) {
    setEditingBook(book);
    setTitle(book.title);
    setAuthor(book.author);
    setCategory(book.category);
    setCoverUrl(book.coverUrl || '');
    setPdfUrl(book.pdfUrl || '');
    setIsDemo(Boolean(book.isDemo));
    setFormError('');
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingBook(null);
    setFormError('');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');

    const cleanTitle = title.trim().slice(0, FIELD_LIMITS.bookTitle.max);
    const cleanAuthor = author.trim().slice(0, FIELD_LIMITS.bookAuthor.max);
    const cleanCategory = category.trim().slice(0, FIELD_LIMITS.bookCategory.max);
    const cleanCover = coverUrl.trim();
    const cleanPdf = pdfUrl.trim();

    if (cleanTitle.length < FIELD_LIMITS.bookTitle.min) {
      setFormError('Please enter a book name (at least 2 characters).');
      return;
    }
    if (cleanAuthor.length < FIELD_LIMITS.bookAuthor.min) {
      setFormError('Please enter the author name (at least 2 characters).');
      return;
    }
    if (cleanCategory.length < FIELD_LIMITS.bookCategory.min) {
      setFormError('Please select or enter a category.');
      return;
    }
    if (cleanCover && !isValidCoverImageUrl(cleanCover)) {
      setFormError('Please upload a cover image or enter a valid https:// or /assets/ URL.');
      return;
    }
    if (cleanPdf && !isValidLibraryPdfUrl(cleanPdf)) {
      setFormError('PDF URL must be a valid https:// link (or leave it empty for now).');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: cleanTitle,
        author: cleanAuthor,
        category: cleanCategory,
        coverUrl: cleanCover,
        pdfUrl: cleanPdf,
        isDemo,
      };
      if (editingBook) {
        await onUpdateBook(editingBook.id, payload);
        flash('success', 'Book updated in the Library.');
      } else {
        await onCreateBook(payload);
        flash('success', 'New book added to the Library.');
      }
      closeForm();
    } catch (err) {
      setFormError(formatLibraryError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#1d4ed8]">
            <Library className="w-3.5 h-3.5" />
            <span>Digital Reading Hall</span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-slate-900">
            Library
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Browse HSC textbooks, reference notes, and study PDFs organized by subject. Read
            directly in the app or download for offline study.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#0f1e36] hover:bg-[#173c5f] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Book</span>
          </button>
        )}
      </div>

      {/* Preview Mode Notice */}
      {isPreviewMode && (
        <div className="flex items-start gap-2.5 px-3.5 py-3 bg-amber-50 border border-amber-200 rounded-xl text-xs sm:text-sm text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
          <p>
            Showing 5 starter demo book entries. Sign in as an authorized Admin to save these
            books to Firebase, attach legal PDF links, or replace them with college textbooks.
          </p>
        </div>
      )}

      {/* Feedback Banner */}
      {noticeMessage && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-medium ${
            noticeMessage.kind === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span>{noticeMessage.text}</span>
          <button
            type="button"
            onClick={() => setNoticeMessage(null)}
            aria-label="Dismiss message"
            className="p-0.5 opacity-70 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by book name, author, or subject..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#0f1e36] transition-colors"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0f1e36] text-white border-[#0f1e36]'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Books Grid */}
      {filteredBooks.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <Library className="w-10 h-10 text-slate-300 mx-auto" />
          <h2 className="mt-3 font-display text-lg font-semibold text-slate-900">
            No books found
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {books.length === 0
              ? 'No library books have been added yet.'
              : 'Try clearing your search or selecting another category.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredBooks.map((book) => {
            const pdfAvailable = hasAvailablePdf(book.pdfUrl);
            const downloadUrl = pdfAvailable ? getBookDownloadUrl(book.pdfUrl) : '';

            return (
              <article
                key={book.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col shadow-xs hover:shadow-md transition-shadow"
              >
                <BookCoverArt book={book} />

                <div className="p-4 flex flex-col flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#1d4ed8]">
                      {book.category}
                    </span>
                    {book.isDemo && (
                      <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                        Sample
                      </span>
                    )}
                  </div>

                  <h2 className="mt-1.5 font-display text-base sm:text-lg font-semibold text-slate-900 leading-snug line-clamp-2">
                    {book.title}
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-slate-600 line-clamp-1">
                    {book.author}
                  </p>

                  {!pdfAvailable && (
                    <p className="mt-2.5 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200/80 rounded-lg px-2.5 py-1.5">
                      PDF is currently unavailable.
                    </p>
                  )}

                  <div className="mt-auto pt-4 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setReaderBook(book)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-white bg-[#0f1e36] hover:bg-[#173c5f] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>Read PDF</span>
                    </button>

                    {pdfAvailable ? (
                      <a
                        href={downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#0f1e36] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5 shrink-0" />
                        <span>Download</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setReaderBook(book)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5 shrink-0" />
                        <span>Download</span>
                      </button>
                    )}
                  </div>

                  {isAdmin && !book.isPreviewOnly && (
                    <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(book)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0f1e36] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(book)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* In-App PDF Reader Modal */}
      {readerBook && (
        <LibraryPdfReaderModal book={readerBook} onClose={() => setReaderBook(null)} />
      )}

      {/* Admin Add / Edit Book Modal */}
      {formOpen && isAdmin && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="library-form-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4"
          onClick={closeForm}
        >
          <div
            className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-2xl pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h2
                id="library-form-title"
                className="font-display text-lg font-semibold text-slate-900"
              >
                {editingBook ? 'Edit Library Book' : 'Add Library Book'}
              </h2>
              <button
                type="button"
                onClick={closeForm}
                aria-label="Close form"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              {formError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Book Name</label>
                <input
                  type="text"
                  required
                  minLength={FIELD_LIMITS.bookTitle.min}
                  maxLength={FIELD_LIMITS.bookTitle.max}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., HSC Physics First Paper"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f1e36]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Author</label>
                  <input
                    type="text"
                    required
                    minLength={FIELD_LIMITS.bookAuthor.min}
                    maxLength={FIELD_LIMITS.bookAuthor.max}
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="e.g., Department of Physics"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f1e36]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
                  <input
                    type="text"
                    list="nsc-library-categories"
                    required
                    minLength={FIELD_LIMITS.bookCategory.min}
                    maxLength={FIELD_LIMITS.bookCategory.max}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Physics"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f1e36]"
                  />
                  <datalist id="nsc-library-categories">
                    {LIBRARY_CATEGORIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  External PDF URL (https:// or Google Drive share link)
                </label>
                <input
                  type="url"
                  maxLength={FIELD_LIMITS.bookPdfUrl.max}
                  value={pdfUrl}
                  onChange={(e) => setPdfUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/.../view"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f1e36]"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Leave empty if the legal PDF link is not ready yet. Only URL metadata is stored in
                  Firebase.
                </p>
              </div>

              <CoverImageField
                value={coverUrl}
                onChange={setCoverUrl}
                label="Book Cover Image (Optional)"
              />

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDemo}
                  onChange={(e) => setIsDemo(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span>Mark as Demo / Sample Book</span>
              </label>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0f1e36] hover:bg-[#173c5f] disabled:opacity-50 rounded-lg transition-colors"
                >
                  {saving ? 'Saving...' : editingBook ? 'Save Changes' : 'Add Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {pendingDelete && (
        <ConfirmDeleteModal
          itemType="Library Book"
          itemName={pendingDelete.title}
          onConfirm={async () => {
            await onDeleteBook(pendingDelete);
            flash('success', 'Book deleted from the Library.');
          }}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
}
