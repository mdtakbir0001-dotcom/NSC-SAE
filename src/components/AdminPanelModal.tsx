import {
  Bell,
  BookOpen,
  GraduationCap,
  Pencil,
  Pin,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { isValidCoverImageUrl } from '../lib/coverImage';
import { formatDisplayDate, getTodayIsoDate } from '../lib/dateFormat';
import {
  ALL_SEMESTERS,
  type CampusNotice,
  type DraftAttachment,
  type MagazineArticle,
  type MagazineCategory,
  type NoticeCategory,
  type ResultStatus,
  type SemesterName,
  type SemesterResult,
  type SubjectGrade,
} from '../types/campus';
import { AttachmentField } from './AttachmentField';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { CoverImageField } from './CoverImageField';

type AdminSection = 'notices' | 'results' | 'magazine';

interface AdminPanelModalProps {
  notices: CampusNotice[];
  results: SemesterResult[];
  articles: MagazineArticle[];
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
  onDeleteNotice: (notice: CampusNotice) => Promise<void>;
  onPublishResult: (
    result: Omit<
      SemesterResult,
      'id' | 'authorId' | 'visibility' | 'attachmentId' | 'attachmentName' | 'attachmentKind'
    >,
    attachment: DraftAttachment | null,
  ) => Promise<void>;
  onUpdateResult: (
    resultId: string,
    result: Omit<
      SemesterResult,
      'id' | 'authorId' | 'visibility' | 'attachmentId' | 'attachmentName' | 'attachmentKind'
    >,
    attachment?: DraftAttachment | null,
    removeAttachment?: boolean,
  ) => Promise<void>;
  onDeleteResult: (result: SemesterResult) => Promise<void>;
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
      | 'title'
      | 'subtitle'
      | 'category'
      | 'issue'
      | 'readTime'
      | 'body'
      | 'featured'
      | 'authorName'
      | 'displayDate'
      | 'imageUrl'
    >,
    attachment?: DraftAttachment | null,
    removeAttachment?: boolean,
  ) => Promise<void>;
  onDeleteArticle: (article: MagazineArticle) => Promise<void>;
  onClose: () => void;
}

const EMPTY_SUBJECT: SubjectGrade = {
  code: '',
  title: '',
  marks: 80,
  grade: 'A+',
  gp: 5.0,
};

function computeGrade(marks: number): { grade: string; gp: number } {
  if (marks >= 80) return { grade: 'A+', gp: 5.0 };
  if (marks >= 70) return { grade: 'A', gp: 4.0 };
  if (marks >= 60) return { grade: 'A-', gp: 3.5 };
  if (marks >= 50) return { grade: 'B', gp: 3.0 };
  if (marks >= 40) return { grade: 'C', gp: 2.0 };
  if (marks >= 33) return { grade: 'D', gp: 1.0 };
  return { grade: 'F', gp: 0.0 };
}

type PendingDelete =
  | { type: 'Notice'; item: CampusNotice; label: string }
  | { type: 'Result'; item: SemesterResult; label: string }
  | { type: 'Magazine Entry'; item: MagazineArticle; label: string };

export function AdminPanelModal({
  notices,
  results,
  articles,
  onCreateNotice,
  onUpdateNotice,
  onDeleteNotice,
  onPublishResult,
  onUpdateResult,
  onDeleteResult,
  onCreateArticle,
  onUpdateArticle,
  onDeleteArticle,
  onClose,
}: AdminPanelModalProps) {
  const [section, setSection] = useState<AdminSection>('notices');
  const [feedback, setFeedback] = useState('');
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);

  // Notice form state
  const [noticeFormOpen, setNoticeFormOpen] = useState(false);
  const [editingNoticeId, setEditingNoticeId] = useState<string | null>(null);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeCategory, setNoticeCategory] = useState<NoticeCategory>('Academics');
  const [noticeDate, setNoticeDate] = useState(() => getTodayIsoDate());
  const [noticeBody, setNoticeBody] = useState('');
  const [noticePinned, setNoticePinned] = useState(false);
  const [noticeAttachment, setNoticeAttachment] = useState<DraftAttachment | null>(null);
  const [noticeExistingAtt, setNoticeExistingAtt] = useState('');
  const [noticeRemoveAtt, setNoticeRemoveAtt] = useState(false);
  const [noticeError, setNoticeError] = useState('');
  const [noticeSaving, setNoticeSaving] = useState(false);

  // Result form state
  const [resultFormOpen, setResultFormOpen] = useState(false);
  const [editingResultId, setEditingResultId] = useState<string | null>(null);
  const [resRoll, setResRoll] = useState('');
  const [resName, setResName] = useState('');
  const [resDept, setResDept] = useState('Science Division');
  const [resSem, setResSem] = useState<SemesterName>('Semester 1');
  const [resStatus, setResStatus] = useState<ResultStatus>('Passed');
  const [resSubjects, setResSubjects] = useState<SubjectGrade[]>([
    { code: 'PHY 101', title: 'Physics I', marks: 84, grade: 'A+', gp: 5.0 },
  ]);
  const [resAttachment, setResAttachment] = useState<DraftAttachment | null>(null);
  const [resExistingAtt, setResExistingAtt] = useState('');
  const [resRemoveAtt, setResRemoveAtt] = useState(false);
  const [resError, setResError] = useState('');
  const [resSaving, setResSaving] = useState(false);

  // Magazine form state
  const [magFormOpen, setMagFormOpen] = useState(false);
  const [editingMagId, setEditingMagId] = useState<string | null>(null);
  const [magTitle, setMagTitle] = useState('');
  const [magSubtitle, setMagSubtitle] = useState('');
  const [magAuthor, setMagAuthor] = useState('');
  const [magCategory, setMagCategory] = useState<MagazineCategory>('Science & Tech');
  const [magDate, setMagDate] = useState(() => getTodayIsoDate());
  const [magIssue, setMagIssue] = useState('Winter Issue · Vol. 12');
  const [magReadTime, setMagReadTime] = useState('3 min read');
  const [magBody, setMagBody] = useState('');
  const [magImage, setMagImage] = useState('');
  const [magFeatured, setMagFeatured] = useState(false);
  const [magAttachment, setMagAttachment] = useState<DraftAttachment | null>(null);
  const [magExistingAtt, setMagExistingAtt] = useState('');
  const [magRemoveAtt, setMagRemoveAtt] = useState(false);
  const [magError, setMagError] = useState('');
  const [magSaving, setMagSaving] = useState(false);

  function flash(msg: string) {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((prev) => (prev === msg ? '' : prev));
    }, 3000);
  }

  function switchSection(next: AdminSection) {
    setSection(next);
    setFeedback('');
  }

  // Notice helpers
  function openNewNotice() {
    setEditingNoticeId(null);
    setNoticeTitle('');
    setNoticeCategory('Academics');
    setNoticeDate(getTodayIsoDate());
    setNoticeBody('');
    setNoticePinned(false);
    setNoticeAttachment(null);
    setNoticeExistingAtt('');
    setNoticeRemoveAtt(false);
    setNoticeError('');
    setNoticeFormOpen(true);
  }

  function openEditNotice(n: CampusNotice) {
    setEditingNoticeId(n.id);
    setNoticeTitle(n.title);
    setNoticeCategory(n.category);
    setNoticeDate(n.displayDate || getTodayIsoDate());
    setNoticeBody(n.body);
    setNoticePinned(n.pinned);
    setNoticeAttachment(null);
    setNoticeExistingAtt(n.attachmentName || '');
    setNoticeRemoveAtt(false);
    setNoticeError('');
    setNoticeFormOpen(true);
  }

  async function saveNotice(e: FormEvent) {
    e.preventDefault();
    setNoticeError('');
    if (noticeTitle.trim().length < 3 || noticeBody.trim().length < 5) {
      setNoticeError('Please enter a title and description.');
      return;
    }
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(noticeDate) ? noticeDate : getTodayIsoDate();
    setNoticeSaving(true);
    try {
      if (editingNoticeId) {
        await onUpdateNotice(
          editingNoticeId,
          {
            title: noticeTitle.trim().slice(0, 140),
            category: noticeCategory,
            displayDate: cleanDate,
            body: noticeBody.trim().slice(0, 1000),
            pinned: noticePinned,
          },
          noticeAttachment,
          noticeRemoveAtt,
        );
        flash('Notice updated in Firebase.');
      } else {
        await onCreateNotice(
          {
            title: noticeTitle.trim().slice(0, 140),
            category: noticeCategory,
            displayDate: cleanDate,
            body: noticeBody.trim().slice(0, 1000),
          },
          noticePinned,
          noticeAttachment,
        );
        flash('Notice created and published to students.');
      }
      setNoticeFormOpen(false);
      setEditingNoticeId(null);
    } catch (err) {
      setNoticeError(err instanceof Error ? err.message : 'Unable to save notice.');
    } finally {
      setNoticeSaving(false);
    }
  }

  // Result helpers
  function openNewResult() {
    setEditingResultId(null);
    setResRoll('');
    setResName('');
    setResDept('Science Division');
    setResSem('Semester 1');
    setResStatus('Passed');
    setResSubjects([{ code: 'PHY 101', title: 'Physics I', marks: 84, grade: 'A+', gp: 5.0 }]);
    setResAttachment(null);
    setResExistingAtt('');
    setResRemoveAtt(false);
    setResError('');
    setResultFormOpen(true);
  }

  function openEditResult(r: SemesterResult) {
    setEditingResultId(r.id);
    setResRoll(r.rollNumber);
    setResName(r.studentName);
    setResDept(r.department);
    setResSem(r.semester);
    setResStatus(r.status);
    setResSubjects(r.subjects.length > 0 ? r.subjects.map((s) => ({ ...s })) : [{ ...EMPTY_SUBJECT }]);
    setResAttachment(null);
    setResExistingAtt(r.attachmentName || '');
    setResRemoveAtt(false);
    setResError('');
    setResultFormOpen(true);
  }

  function updateResSubject(idx: number, field: keyof SubjectGrade, val: string) {
    setResSubjects((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        if (field === 'marks') {
          const marks = Math.min(100, Math.max(0, Number(val) || 0));
          const computed = computeGrade(marks);
          return { ...row, marks, grade: computed.grade, gp: computed.gp };
        }
        if (field === 'gp') {
          return { ...row, gp: Math.min(5, Math.max(0, Number(val) || 0)) };
        }
        return { ...row, [field]: val };
      }),
    );
  }

  const draftGpa =
    resSubjects.length > 0
      ? Number(
          (resSubjects.reduce((sum, s) => sum + Number(s.gp || 0), 0) / resSubjects.length).toFixed(2),
        )
      : 0;

  async function saveResult(e: FormEvent) {
    e.preventDefault();
    setResError('');
    if (resRoll.trim().length < 2 || resName.trim().length < 2 || resDept.trim().length < 2) {
      setResError('Roll number, student name, and department are required.');
      return;
    }
    const cleaned = resSubjects
      .map((s) => ({
        code: s.code.trim().toUpperCase().slice(0, 20),
        title: s.title.trim().slice(0, 80),
        marks: Math.min(100, Math.max(0, Number(s.marks))),
        grade: s.grade.trim().slice(0, 8) || 'A',
        gp: Math.min(5, Math.max(0, Number(s.gp))),
      }))
      .filter((s) => s.code.length >= 2 && s.title.length >= 2);
    if (cleaned.length === 0) {
      setResError('Please add at least one subject with code and title.');
      return;
    }
    setResSaving(true);
    try {
      const payload = {
        rollNumber: resRoll.trim().toUpperCase().slice(0, 32),
        studentName: resName.trim().slice(0, 80),
        department: resDept.trim().slice(0, 80),
        semester: resSem,
        gpa: draftGpa,
        status: resStatus,
        subjects: cleaned,
      };
      if (editingResultId) {
        await onUpdateResult(editingResultId, payload, resAttachment, resRemoveAtt);
        flash('Result updated in Firebase.');
      } else {
        await onPublishResult(payload, resAttachment);
        flash('New result published to Firebase.');
      }
      setResultFormOpen(false);
      setEditingResultId(null);
    } catch (err) {
      setResError(err instanceof Error ? err.message : 'Unable to save result.');
    } finally {
      setResSaving(false);
    }
  }

  // Magazine helpers
  function openNewMag() {
    setEditingMagId(null);
    setMagTitle('');
    setMagSubtitle('');
    setMagAuthor('NSC Editorial');
    setMagCategory('Science & Tech');
    setMagDate(getTodayIsoDate());
    setMagIssue('Winter Issue · Vol. 12');
    setMagReadTime('3 min read');
    setMagBody('');
    setMagImage('');
    setMagFeatured(false);
    setMagAttachment(null);
    setMagExistingAtt('');
    setMagRemoveAtt(false);
    setMagError('');
    setMagFormOpen(true);
  }

  function openEditMag(a: MagazineArticle) {
    setEditingMagId(a.id);
    setMagTitle(a.title);
    setMagSubtitle(a.subtitle);
    setMagAuthor(a.authorName);
    setMagCategory(a.category);
    setMagDate(a.displayDate || getTodayIsoDate());
    setMagIssue(a.issue);
    setMagReadTime(a.readTime);
    setMagBody(a.body);
    setMagImage(a.imageUrl || '');
    setMagFeatured(a.featured);
    setMagAttachment(null);
    setMagExistingAtt(a.attachmentName || '');
    setMagRemoveAtt(false);
    setMagError('');
    setMagFormOpen(true);
  }

  async function saveMag(e: FormEvent) {
    e.preventDefault();
    setMagError('');
    if (magTitle.trim().length < 3 || magSubtitle.trim().length < 3 || magBody.trim().length < 20) {
      setMagError('Please enter a title, description, and body (min 20 characters).');
      return;
    }
    const cleanImg = magImage.trim();
    if (cleanImg && !isValidCoverImageUrl(cleanImg)) {
      setMagError('Please upload a cover image or enter a valid https:// or /assets/ URL.');
      return;
    }
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(magDate) ? magDate : getTodayIsoDate();
    setMagSaving(true);
    try {
      if (editingMagId) {
        await onUpdateArticle(
          editingMagId,
          {
            title: magTitle.trim().slice(0, 140),
            subtitle: magSubtitle.trim().slice(0, 200),
            authorName: (magAuthor.trim() || 'NSC Editorial').slice(0, 80),
            category: magCategory,
            displayDate: cleanDate,
            issue: magIssue.trim().slice(0, 40) || 'Campus Feed',
            readTime: magReadTime.trim().slice(0, 24) || '3 min read',
            body: magBody.trim().slice(0, 4000),
            featured: magFeatured,
            imageUrl: cleanImg,
          },
          magAttachment,
          magRemoveAtt,
        );
        flash('Magazine entry updated in Firebase.');
      } else {
        await onCreateArticle(
          {
            title: magTitle.trim().slice(0, 140),
            subtitle: magSubtitle.trim().slice(0, 200),
            category: magCategory,
            displayDate: cleanDate,
            issue: magIssue.trim().slice(0, 40) || 'Campus Feed',
            readTime: magReadTime.trim().slice(0, 24) || '3 min read',
            body: magBody.trim().slice(0, 4000),
            imageUrl: cleanImg,
          },
          magFeatured,
          magAttachment,
        );
        flash('Magazine entry published to Firebase.');
      }
      setMagFormOpen(false);
      setEditingMagId(null);
    } catch (err) {
      setMagError(err instanceof Error ? err.message : 'Unable to save magazine entry.');
    } finally {
      setMagSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-panel-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl w-full max-w-4xl max-h-[94vh] sm:max-h-[90vh] flex flex-col shadow-2xl overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-[#0f1e36] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 id="admin-panel-title" className="font-display text-lg sm:text-xl font-semibold truncate">
                Admin Panel
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                Manage all live Firebase Notices, Results & Magazine entries
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Admin Panel"
            className="p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="px-4 sm:px-6 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-200/80 rounded-lg overflow-x-auto no-scrollbar max-w-full">
            <button
              type="button"
              onClick={() => switchSection('notices')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                section === 'notices' ? 'bg-white text-[#0f1e36] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Notices ({notices.length})</span>
            </button>
            <button
              type="button"
              onClick={() => switchSection('results')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                section === 'results' ? 'bg-white text-[#0f1e36] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Results ({results.length})</span>
            </button>
            <button
              type="button"
              onClick={() => switchSection('magazine')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                section === 'magazine' ? 'bg-white text-[#0f1e36] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Magazine ({articles.length})</span>
            </button>
          </div>

          {section === 'notices' && !noticeFormOpen && (
            <button
              type="button"
              onClick={openNewNotice}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0f1e36] hover:bg-[#173c5f] rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create New Notice</span>
            </button>
          )}
          {section === 'results' && !resultFormOpen && (
            <button
              type="button"
              onClick={openNewResult}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0f1e36] hover:bg-[#173c5f] rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create New Result</span>
            </button>
          )}
          {section === 'magazine' && !magFormOpen && (
            <button
              type="button"
              onClick={openNewMag}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0f1e36] hover:bg-[#173c5f] rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create New Magazine</span>
            </button>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {feedback && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium rounded-lg px-3.5 py-2.5">
              {feedback}
            </div>
          )}

          {/* NOTICES TAB */}
          {section === 'notices' && (
            <div className="space-y-4">
              {noticeFormOpen && (
                <form onSubmit={saveNotice} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {editingNoticeId ? 'Edit Notice' : 'Create New Notice'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setNoticeFormOpen(false)}
                      className="text-xs text-slate-500 hover:text-slate-900"
                    >
                      Close
                    </button>
                  </div>
                  {noticeError && (
                    <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                      {noticeError}
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-600 mb-1">Title</label>
                      <input
                        type="text"
                        required
                        minLength={3}
                        maxLength={140}
                        value={noticeTitle}
                        onChange={(e) => setNoticeTitle(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
                      <select
                        value={noticeCategory}
                        onChange={(e) => setNoticeCategory(e.target.value as NoticeCategory)}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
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
                        value={noticeDate}
                        onChange={(e) => setNoticeDate(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Description / Details</label>
                    <textarea
                      rows={3}
                      required
                      minLength={5}
                      maxLength={1000}
                      value={noticeBody}
                      onChange={(e) => setNoticeBody(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  {editingNoticeId && noticeExistingAtt && !noticeRemoveAtt && !noticeAttachment && (
                    <div className="flex items-center justify-between gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs">
                      <span className="truncate text-slate-700">Current file: {noticeExistingAtt}</span>
                      <button
                        type="button"
                        onClick={() => setNoticeRemoveAtt(true)}
                        className="text-red-700 hover:underline shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                  <AttachmentField
                    value={noticeAttachment}
                    onChange={(next) => {
                      setNoticeAttachment(next);
                      if (next) setNoticeRemoveAtt(false);
                    }}
                    label="Attachment PDF / Image (Optional)"
                  />
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={noticePinned}
                      onChange={(e) => setNoticePinned(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>Mark as Important (pin to top)</span>
                  </label>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setNoticeFormOpen(false)}
                      className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={noticeSaving}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#0f1e36] hover:bg-[#173c5f] disabled:opacity-50 rounded-lg"
                    >
                      {noticeSaving ? 'Saving...' : editingNoticeId ? 'Save Changes' : 'Create Notice'}
                    </button>
                  </div>
                </form>
              )}

              {notices.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">
                  No notices in Firebase yet. Click “Create New Notice” to publish one.
                </p>
              ) : (
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {[...notices]
                    .sort((a, b) => Number(b.pinned) - Number(a.pinned))
                    .map((n) => (
                      <div key={n.id} className="p-3.5 sm:p-4 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5">
                            {n.pinned && (
                              <span className="inline-flex items-center gap-1 font-semibold text-[#0f1e36]">
                                <Pin className="w-3 h-3" />
                                Important
                              </span>
                            )}
                            <span>{n.category}</span>
                            {formatDisplayDate(n.displayDate, n.createdAtLabel) && (
                              <span className="font-mono">
                                · {formatDisplayDate(n.displayDate, n.createdAtLabel)}
                              </span>
                            )}
                          </p>
                          <p className="mt-0.5 text-sm font-semibold text-slate-900">{n.title}</p>
                          <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">{n.body}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditNotice(n)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0f1e36] bg-slate-100 hover:bg-slate-200 rounded-lg"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete({ type: 'Notice', item: n, label: n.title })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Delete</span>
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {/* RESULTS TAB */}
          {section === 'results' && (
            <div className="space-y-4">
              {resultFormOpen && (
                <form onSubmit={saveResult} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {editingResultId ? 'Edit Result Record' : 'Create New Result'}
                    </h3>
                    <span className="font-mono text-xs font-semibold text-[#0f1e36]">
                      GPA: {draftGpa.toFixed(2)}
                    </span>
                  </div>
                  {resError && (
                    <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                      {resError}
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <input
                      type="text"
                      required
                      maxLength={32}
                      placeholder="Roll Number"
                      value={resRoll}
                      onChange={(e) => setResRoll(e.target.value)}
                      className="px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      maxLength={80}
                      placeholder="Student Name"
                      value={resName}
                      onChange={(e) => setResName(e.target.value)}
                      className="lg:col-span-2 px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <select
                      value={resSem}
                      onChange={(e) => setResSem(e.target.value as SemesterName)}
                      className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                    >
                      {ALL_SEMESTERS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <select
                      value={resStatus}
                      onChange={(e) => setResStatus(e.target.value as ResultStatus)}
                      className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                    >
                      <option value="Passed">Passed</option>
                      <option value="Improvement">Improvement</option>
                      <option value="Withheld">Withheld</option>
                    </select>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      placeholder="Department / Class"
                      value={resDept}
                      onChange={(e) => setResDept(e.target.value)}
                      className="sm:col-span-2 lg:col-span-5 px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-700">Subjects & Marks</span>
                      <button
                        type="button"
                        onClick={() =>
                          resSubjects.length < 15 &&
                          setResSubjects((p) => [...p, { ...EMPTY_SUBJECT }])
                        }
                        className="text-xs font-medium text-[#1d4ed8] hover:underline"
                      >
                        + Add Subject
                      </button>
                    </div>
                    {resSubjects.map((sub, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          required
                          placeholder="Code"
                          value={sub.code}
                          onChange={(e) => updateResSubject(idx, 'code', e.target.value)}
                          className="col-span-3 sm:col-span-2 px-2 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Subject Title"
                          value={sub.title}
                          onChange={(e) => updateResSubject(idx, 'title', e.target.value)}
                          className="col-span-9 sm:col-span-5 px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                        />
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={sub.marks}
                          onChange={(e) => updateResSubject(idx, 'marks', e.target.value)}
                          className="col-span-4 sm:col-span-2 px-2 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                        />
                        <input
                          type="text"
                          maxLength={8}
                          value={sub.grade}
                          onChange={(e) => updateResSubject(idx, 'grade', e.target.value)}
                          className="col-span-3 sm:col-span-1 px-2 py-1.5 text-xs font-mono text-center bg-white border border-slate-200 rounded-lg"
                        />
                        <div className="col-span-5 sm:col-span-2 flex items-center justify-end gap-1">
                          <span className="font-mono text-[11px] text-slate-600">{sub.gp.toFixed(2)}</span>
                          <button
                            type="button"
                            disabled={resSubjects.length <= 1}
                            onClick={() => setResSubjects((p) => p.filter((_, i) => i !== idx))}
                            className="p-1 text-slate-400 hover:text-red-700 disabled:opacity-30"
                            aria-label="Remove subject"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  {editingResultId && resExistingAtt && !resRemoveAtt && !resAttachment && (
                    <div className="flex items-center justify-between gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs">
                      <span className="truncate text-slate-700">Current file: {resExistingAtt}</span>
                      <button
                        type="button"
                        onClick={() => setResRemoveAtt(true)}
                        className="text-red-700 hover:underline shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                  <AttachmentField
                    value={resAttachment}
                    onChange={(next) => {
                      setResAttachment(next);
                      if (next) setResRemoveAtt(false);
                    }}
                    label="Marksheet PDF / Image (Optional)"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setResultFormOpen(false)}
                      className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={resSaving}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#0f1e36] hover:bg-[#173c5f] disabled:opacity-50 rounded-lg"
                    >
                      {resSaving ? 'Saving...' : editingResultId ? 'Save Changes' : 'Create Result'}
                    </button>
                  </div>
                </form>
              )}

              {results.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">
                  No result records in Firebase yet. Click “Create New Result” to add one.
                </p>
              ) : (
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {[...results]
                    .sort((a, b) => a.semester.localeCompare(b.semester) || a.rollNumber.localeCompare(b.rollNumber))
                    .map((r) => (
                      <div key={r.id} className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] text-slate-500 font-mono">
                            {r.rollNumber} · {r.semester} · {r.status}
                          </p>
                          <p className="mt-0.5 text-sm font-semibold text-slate-900">{r.studentName}</p>
                          <p className="text-xs text-slate-600">
                            {r.department} · GPA {r.gpa.toFixed(2)} · {r.subjects.length} subjects
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditResult(r)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0f1e36] bg-slate-100 hover:bg-slate-200 rounded-lg"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingDelete({
                                type: 'Result',
                                item: r,
                                label: `${r.studentName} (${r.rollNumber} · ${r.semester})`,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Delete</span>
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {/* MAGAZINE TAB */}
          {section === 'magazine' && (
            <div className="space-y-4">
              {magFormOpen && (
                <form onSubmit={saveMag} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {editingMagId ? 'Edit Magazine Entry' : 'Create New Magazine Entry'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setMagFormOpen(false)}
                      className="text-xs text-slate-500 hover:text-slate-900"
                    >
                      Close
                    </button>
                  </div>
                  {magError && (
                    <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                      {magError}
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-600 mb-1">Title</label>
                      <input
                        type="text"
                        required
                        minLength={3}
                        maxLength={140}
                        value={magTitle}
                        onChange={(e) => setMagTitle(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
                      <select
                        value={magCategory}
                        onChange={(e) => setMagCategory(e.target.value as MagazineCategory)}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                      >
                        <option value="Science & Tech">Science & Tech</option>
                        <option value="Campus Life">Campus Life</option>
                        <option value="Literature">Literature</option>
                        <option value="Opinion">Opinion</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Short Description</label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      maxLength={200}
                      value={magSubtitle}
                      onChange={(e) => setMagSubtitle(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input
                      type="text"
                      required
                      maxLength={80}
                      placeholder="Author"
                      value={magAuthor}
                      onChange={(e) => setMagAuthor(e.target.value)}
                      className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <input
                      type="date"
                      required
                      value={magDate}
                      onChange={(e) => setMagDate(e.target.value)}
                      className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      maxLength={40}
                      placeholder="Issue"
                      value={magIssue}
                      onChange={(e) => setMagIssue(e.target.value)}
                      className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      maxLength={24}
                      placeholder="Read Time"
                      value={magReadTime}
                      onChange={(e) => setMagReadTime(e.target.value)}
                      className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Article Body</label>
                    <textarea
                      rows={4}
                      required
                      minLength={20}
                      maxLength={4000}
                      value={magBody}
                      onChange={(e) => setMagBody(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <CoverImageField value={magImage} onChange={setMagImage} />
                  {editingMagId && magExistingAtt && !magRemoveAtt && !magAttachment && (
                    <div className="flex items-center justify-between gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs">
                      <span className="truncate text-slate-700">Current file: {magExistingAtt}</span>
                      <button
                        type="button"
                        onClick={() => setMagRemoveAtt(true)}
                        className="text-red-700 hover:underline shrink-0"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                  <AttachmentField
                    value={magAttachment}
                    onChange={(next) => {
                      setMagAttachment(next);
                      if (next) setMagRemoveAtt(false);
                    }}
                    label="Attachment Photo / PDF (Optional)"
                  />
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={magFeatured}
                      onChange={(e) => setMagFeatured(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>Feature at top of Magazine feed</span>
                  </label>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setMagFormOpen(false)}
                      className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={magSaving}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#0f1e36] hover:bg-[#173c5f] disabled:opacity-50 rounded-lg"
                    >
                      {magSaving ? 'Saving...' : editingMagId ? 'Save Changes' : 'Create Entry'}
                    </button>
                  </div>
                </form>
              )}

              {articles.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">
                  No magazine entries in Firebase yet. Click “Create New Magazine” to publish one.
                </p>
              ) : (
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {[...articles]
                    .sort((a, b) => Number(b.featured) - Number(a.featured))
                    .map((a) => (
                      <div key={a.id} className="p-3.5 sm:p-4 flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          {a.imageUrl && (
                            <img
                              src={a.imageUrl}
                              alt=""
                              className="hidden sm:block w-16 h-11 rounded-md object-cover border border-slate-200 shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5">
                              {a.featured && (
                                <span className="inline-flex items-center gap-1 font-semibold text-[#0f1e36]">
                                  <Star className="w-3 h-3" />
                                  Featured
                                </span>
                              )}
                              <span>{a.category}</span>
                              {formatDisplayDate(a.displayDate, a.createdAtLabel) && (
                                <span className="font-mono">
                                  · {formatDisplayDate(a.displayDate, a.createdAtLabel)}
                                </span>
                              )}
                            </p>
                            <p className="mt-0.5 text-sm font-semibold text-slate-900">{a.title}</p>
                            <p className="text-xs text-slate-600 line-clamp-1">{a.authorName}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditMag(a)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0f1e36] bg-slate-100 hover:bg-slate-200 rounded-lg"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingDelete({
                                type: 'Magazine Entry',
                                item: a,
                                label: a.title,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Delete</span>
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {pendingDelete && (
        <ConfirmDeleteModal
          itemType={pendingDelete.type}
          itemName={pendingDelete.label}
          onConfirm={async () => {
            if (pendingDelete.type === 'Notice') {
              await onDeleteNotice(pendingDelete.item);
              if (editingNoticeId === pendingDelete.item.id) setNoticeFormOpen(false);
              flash('Notice deleted from Firebase.');
            } else if (pendingDelete.type === 'Result') {
              await onDeleteResult(pendingDelete.item);
              if (editingResultId === pendingDelete.item.id) setResultFormOpen(false);
              flash('Result deleted from Firebase.');
            } else {
              await onDeleteArticle(pendingDelete.item);
              if (editingMagId === pendingDelete.item.id) setMagFormOpen(false);
              flash('Magazine entry deleted from Firebase.');
            }
          }}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
}
