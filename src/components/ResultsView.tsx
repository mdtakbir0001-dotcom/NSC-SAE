import {
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Image as ImageIcon,
  Pencil,
  Plus,
  Search,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { shareContent } from '../lib/share';
import {
  ALL_SEMESTERS,
  type DraftAttachment,
  type ResultSheet,
  type ResultStatus,
  type SemesterName,
  type SemesterResult,
  type SubjectGrade,
} from '../types/campus';
import { AttachmentField } from './AttachmentField';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

interface ResultsViewProps {
  results: SemesterResult[];
  resultSheets: ResultSheet[];
  isAdmin: boolean;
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
  onPublishResultSheet: (
    input: { title: string; semester: SemesterName; department: string },
    attachment: DraftAttachment,
  ) => Promise<void>;
  onDeleteResultSheet: (sheet: ResultSheet) => Promise<void>;
  onOpenAttachment: (attachmentId: string, title: string) => void;
}

const EMPTY_SUBJECT: SubjectGrade = {
  code: '',
  title: '',
  marks: 80,
  grade: 'A+',
  gp: 5.0,
};

function computeGradeFromMarks(marks: number): { grade: string; gp: number } {
  if (marks >= 80) return { grade: 'A+', gp: 5.0 };
  if (marks >= 70) return { grade: 'A', gp: 4.0 };
  if (marks >= 60) return { grade: 'A-', gp: 3.5 };
  if (marks >= 50) return { grade: 'B', gp: 3.0 };
  if (marks >= 40) return { grade: 'C', gp: 2.0 };
  if (marks >= 33) return { grade: 'D', gp: 1.0 };
  return { grade: 'F', gp: 0.0 };
}

export function ResultsView({
  results,
  resultSheets,
  isAdmin,
  onPublishResult,
  onUpdateResult,
  onDeleteResult,
  onPublishResultSheet,
  onDeleteResultSheet,
  onOpenAttachment,
}: ResultsViewProps) {
  const [selectedSemester, setSelectedSemester] = useState<'All' | SemesterName>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [showPublishForm, setShowPublishForm] = useState(false);
  const [editingResultId, setEditingResultId] = useState<string | null>(null);
  const [existingAttachmentName, setExistingAttachmentName] = useState('');
  const [removeExistingAttachment, setRemoveExistingAttachment] = useState(false);
  const [showSheetForm, setShowSheetForm] = useState(false);
  const [sharedResultId, setSharedResultId] = useState<string | null>(null);
  const [pendingDeleteResult, setPendingDeleteResult] = useState<SemesterResult | null>(null);
  const [pendingDeleteSheet, setPendingDeleteSheet] = useState<ResultSheet | null>(null);

  async function handleShareResult(res: SemesterResult) {
    const subjectLines = res.subjects
      .map((s) => `${s.code} ${s.title}: ${s.marks} (${s.grade}, ${s.gp.toFixed(2)})`)
      .join('\n');
    const outcome = await shareContent({
      title: `${res.studentName} (${res.rollNumber}) — ${res.semester} Result`,
      text: `Narsingdi Science College\nDepartment: ${res.department}\nGPA: ${res.gpa.toFixed(2)} (${res.status})\n\n${subjectLines}`,
    });
    if (outcome === 'copied') {
      setSharedResultId(res.id);
      window.setTimeout(() => {
        setSharedResultId((prev) => (prev === res.id ? null : prev));
      }, 2200);
    }
  }

  // Official Result Sheet (PDF / Image) form state
  const [sheetTitle, setSheetTitle] = useState('');
  const [sheetSemester, setSheetSemester] = useState<SemesterName>('Semester 1');
  const [sheetDepartment, setSheetDepartment] = useState('Science Division');
  const [sheetAttachment, setSheetAttachment] = useState<DraftAttachment | null>(null);
  const [sheetError, setSheetError] = useState('');
  const [sheetSubmitting, setSheetSubmitting] = useState(false);

  const [rollNumber, setRollNumber] = useState('');
  const [studentName, setStudentName] = useState('');
  const [department, setDepartment] = useState('Science Division');
  const [semester, setSemester] = useState<SemesterName>('Semester 1');
  const [status, setStatus] = useState<ResultStatus>('Passed');
  const [resultAttachment, setResultAttachment] = useState<DraftAttachment | null>(null);
  const [subjects, setSubjects] = useState<SubjectGrade[]>([
    { code: 'PHY 101', title: 'Physics I', marks: 84, grade: 'A+', gp: 5.0 },
    { code: 'MAT 105', title: 'Higher Mathematics I', marks: 80, grade: 'A+', gp: 5.0 },
  ]);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filteredSheets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return resultSheets
      .filter((s) => {
        const matchesSem = selectedSemester === 'All' || s.semester === selectedSemester;
        const matchesQuery =
          !q ||
          s.title.toLowerCase().includes(q) ||
          s.department.toLowerCase().includes(q) ||
          s.attachmentName.toLowerCase().includes(q);
        return matchesSem && matchesQuery;
      })
      .sort((a, b) => a.semester.localeCompare(b.semester));
  }, [resultSheets, selectedSemester, searchQuery]);

  const filteredResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return results
      .filter((r) => {
        const matchesSem = selectedSemester === 'All' || r.semester === selectedSemester;
        const matchesQuery =
          !q ||
          r.rollNumber.toLowerCase().includes(q) ||
          r.studentName.toLowerCase().includes(q) ||
          r.department.toLowerCase().includes(q);
        return matchesSem && matchesQuery;
      })
      .sort((a, b) => a.semester.localeCompare(b.semester) || a.rollNumber.localeCompare(b.rollNumber));
  }, [results, selectedSemester, searchQuery]);

  // If the search targets a single student's roll number (or all visible rows belong to 1 roll number),
  // calculate their cumulative CGPA across all recorded semesters!
  const cumulativeSummary = useMemo(() => {
    if (filteredResults.length === 0) return null;
    const uniqueRolls = new Set(filteredResults.map((r) => r.rollNumber.toUpperCase()));
    if (uniqueRolls.size !== 1) return null;
    const totalGpa = filteredResults.reduce((sum, r) => sum + r.gpa, 0);
    return {
      studentName: filteredResults[0].studentName,
      rollNumber: filteredResults[0].rollNumber,
      semestersCount: filteredResults.length,
      cgpa: (totalGpa / filteredResults.length).toFixed(2),
    };
  }, [filteredResults]);

  function toggleExpand(id: string) {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function handleSubjectChange(index: number, field: keyof SubjectGrade, rawValue: string) {
    setSubjects((prev) =>
      prev.map((row, i) => {
        if (i !== index) return row;
        if (field === 'marks') {
          const numeric = Math.min(100, Math.max(0, Number(rawValue) || 0));
          const computed = computeGradeFromMarks(numeric);
          return { ...row, marks: numeric, grade: computed.grade, gp: computed.gp };
        }
        if (field === 'gp') {
          const gpVal = Math.min(5, Math.max(0, Number(rawValue) || 0));
          return { ...row, gp: gpVal };
        }
        return { ...row, [field]: rawValue };
      }),
    );
  }

  function addSubjectRow() {
    if (subjects.length >= 15) return;
    setSubjects((prev) => [...prev, { ...EMPTY_SUBJECT }]);
  }

  function removeSubjectRow(index: number) {
    if (subjects.length <= 1) return;
    setSubjects((prev) => prev.filter((_, i) => i !== index));
  }

  const draftGpa = useMemo(() => {
    if (subjects.length === 0) return 0;
    const avg = subjects.reduce((sum, s) => sum + Number(s.gp || 0), 0) / subjects.length;
    return Number(avg.toFixed(2));
  }, [subjects]);

  function startEditResult(res: SemesterResult) {
    setEditingResultId(res.id);
    setRollNumber(res.rollNumber);
    setStudentName(res.studentName);
    setDepartment(res.department);
    setSemester(res.semester);
    setStatus(res.status);
    setSubjects(
      res.subjects.length > 0
        ? res.subjects.map((s) => ({ ...s }))
        : [{ ...EMPTY_SUBJECT }],
    );
    setResultAttachment(null);
    setExistingAttachmentName(res.attachmentName || '');
    setRemoveExistingAttachment(false);
    setFormError('');
    setShowSheetForm(false);
    setShowPublishForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetPublishForm() {
    setEditingResultId(null);
    setRollNumber('');
    setStudentName('');
    setDepartment('Science Division');
    setSemester('Semester 1');
    setStatus('Passed');
    setSubjects([
      { code: 'PHY 101', title: 'Physics I', marks: 84, grade: 'A+', gp: 5.0 },
      { code: 'MAT 105', title: 'Higher Mathematics I', marks: 80, grade: 'A+', gp: 5.0 },
    ]);
    setResultAttachment(null);
    setExistingAttachmentName('');
    setRemoveExistingAttachment(false);
    setFormError('');
    setShowPublishForm(false);
  }

  async function handlePublishSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');

    if (rollNumber.trim().length < 2 || studentName.trim().length < 2 || department.trim().length < 2) {
      setFormError('Roll number, student name, and department are required.');
      return;
    }

    const cleanedSubjects = subjects
      .map((s) => ({
        code: s.code.trim().toUpperCase().slice(0, 20),
        title: s.title.trim().slice(0, 80),
        marks: Math.min(100, Math.max(0, Number(s.marks))),
        grade: s.grade.trim().slice(0, 8) || 'A',
        gp: Math.min(5, Math.max(0, Number(s.gp))),
      }))
      .filter((s) => s.code.length >= 2 && s.title.length >= 2);

    if (cleanedSubjects.length === 0) {
      setFormError('Please enter at least one valid subject with code and title.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        rollNumber: rollNumber.trim().toUpperCase().slice(0, 32),
        studentName: studentName.trim().slice(0, 80),
        department: department.trim().slice(0, 80),
        semester,
        gpa: draftGpa,
        status,
        subjects: cleanedSubjects,
      };
      if (editingResultId) {
        await onUpdateResult(
          editingResultId,
          payload,
          resultAttachment,
          removeExistingAttachment,
        );
      } else {
        await onPublishResult(payload, resultAttachment);
      }
      resetPublishForm();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save semester result.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePublishSheetSubmit(e: FormEvent) {
    e.preventDefault();
    setSheetError('');
    if (sheetTitle.trim().length < 3 || sheetDepartment.trim().length < 2) {
      setSheetError('Please enter a result sheet title and department.');
      return;
    }
    if (!sheetAttachment) {
      setSheetError('Please choose a PDF or image file from your device.');
      return;
    }

    setSheetSubmitting(true);
    try {
      await onPublishResultSheet(
        {
          title: sheetTitle.trim().slice(0, 140),
          semester: sheetSemester,
          department: sheetDepartment.trim().slice(0, 80),
        },
        sheetAttachment,
      );
      setSheetTitle('');
      setSheetAttachment(null);
      setShowSheetForm(false);
    } catch (err) {
      setSheetError(err instanceof Error ? err.message : 'Unable to upload result sheet.');
    } finally {
      setSheetSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
            Semester Results & Transcripts
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse examination results across all semesters (Semester 1 – Semester 8) by roll number or student name.
          </p>
        </div>

        {isAdmin && (
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => {
                setShowSheetForm((prev) => !prev);
                setShowPublishForm(false);
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {showSheetForm ? <X className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
              <span>{showSheetForm ? 'Close Upload' : 'Upload Result PDF / Image'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (showPublishForm) {
                  resetPublishForm();
                } else {
                  setEditingResultId(null);
                  setShowSheetForm(false);
                  setShowPublishForm(true);
                }
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-[#0f2942] bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {showPublishForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{showPublishForm ? 'Close Form' : 'Add Student Marksheet'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Admin Direct PDF / Image Result Sheet Upload Form */}
      {showSheetForm && isAdmin && (
        <form
          onSubmit={handlePublishSheetSubmit}
          className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Upload Official Semester Result Sheet (PDF / Image)
          </h2>
          {sheetError && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {sheetError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Result Title</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={140}
                value={sheetTitle}
                onChange={(e) => setSheetTitle(e.target.value)}
                placeholder="Semester 1 Final Result Sheet — 2026"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Semester</label>
              <select
                value={sheetSemester}
                onChange={(e) => setSheetSemester(e.target.value as SemesterName)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              >
                {ALL_SEMESTERS.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Department</label>
              <input
                type="text"
                required
                maxLength={80}
                value={sheetDepartment}
                onChange={(e) => setSheetDepartment(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
          </div>

          <AttachmentField
            value={sheetAttachment}
            onChange={setSheetAttachment}
            label="Result Sheet File (PDF or Image)"
          />

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={() => setShowSheetForm(false)}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sheetSubmitting || !sheetAttachment}
              className="px-5 py-2 text-sm font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] disabled:opacity-50 rounded-lg"
            >
              {sheetSubmitting ? 'Uploading...' : 'Publish Result Sheet'}
            </button>
          </div>
        </form>
      )}

      {/* Admin Publish Semester Result Form */}
      {showPublishForm && isAdmin && (
        <form
          onSubmit={handlePublishSubmit}
          className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {editingResultId ? 'Edit Semester Result' : 'Publish Semester Marksheet'}
            </h2>
            <p className="font-mono text-sm font-semibold text-[#0f2942] tabular-nums">
              Calculated GPA: {draftGpa.toFixed(2)} / 5.00
            </p>
          </div>

          {formError && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Roll Number</label>
              <input
                type="text"
                required
                maxLength={32}
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="NSC-2026-105"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Student Name</label>
              <input
                type="text"
                required
                maxLength={80}
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Nafisa Anjum"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Semester</label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value as SemesterName)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              >
                {ALL_SEMESTERS.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Result Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ResultStatus)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              >
                <option value="Passed">Passed</option>
                <option value="Improvement">Improvement</option>
                <option value="Withheld">Withheld</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-5">
              <label className="block text-xs font-medium text-slate-600 mb-1">Department / Division</label>
              <input
                type="text"
                required
                maxLength={80}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-700">Subject Marks & Grade Points</p>
              <button
                type="button"
                onClick={addSubjectRow}
                disabled={subjects.length >= 15}
                className="text-xs font-medium text-[#1d4ed8] hover:text-[#1e40af] disabled:opacity-50"
              >
                + Add Subject Row
              </button>
            </div>

            <div className="space-y-2.5 sm:space-y-2">
              {subjects.map((sub, idx) => (
                <div
                  key={idx}
                  className="p-3 sm:p-0 bg-slate-50/70 sm:bg-transparent border border-slate-200/80 sm:border-0 rounded-lg grid grid-cols-6 sm:grid-cols-12 gap-2 items-center"
                >
                  <input
                    type="text"
                    required
                    maxLength={20}
                    placeholder="Code"
                    value={sub.code}
                    onChange={(e) => handleSubjectChange(idx, 'code', e.target.value)}
                    className="col-span-2 sm:col-span-2 px-2.5 py-2 text-xs font-mono bg-white sm:bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942]"
                  />
                  <input
                    type="text"
                    required
                    maxLength={80}
                    placeholder="Subject Name"
                    value={sub.title}
                    onChange={(e) => handleSubjectChange(idx, 'title', e.target.value)}
                    className="col-span-4 sm:col-span-5 px-2.5 py-2 text-xs bg-white sm:bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942]"
                  />
                  <input
                    type="number"
                    min="0"
                    max="100"
                    aria-label="Marks"
                    placeholder="Marks"
                    value={sub.marks}
                    onChange={(e) => handleSubjectChange(idx, 'marks', e.target.value)}
                    className="col-span-2 sm:col-span-2 px-2.5 py-2 text-xs font-mono bg-white sm:bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942]"
                  />
                  <input
                    type="text"
                    maxLength={8}
                    aria-label="Grade"
                    placeholder="Grade"
                    value={sub.grade}
                    onChange={(e) => handleSubjectChange(idx, 'grade', e.target.value)}
                    className="col-span-2 sm:col-span-1 px-2 py-2 text-xs font-mono text-center bg-white sm:bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942]"
                  />
                  <div className="col-span-2 sm:col-span-2 flex items-center justify-end gap-2 sm:gap-1">
                    <span className="font-mono text-xs text-slate-600 tabular-nums">
                      GP {sub.gp.toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeSubjectRow(idx)}
                      disabled={subjects.length <= 1}
                      aria-label="Remove subject"
                      className="p-2 sm:p-1.5 text-slate-400 hover:text-red-700 disabled:opacity-30"
                    >
                      <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {editingResultId && existingAttachmentName && !removeExistingAttachment && !resultAttachment && (
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <span className="truncate text-slate-700 font-medium">
                Current marksheet file: {existingAttachmentName}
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
            value={resultAttachment}
            onChange={(next) => {
              setResultAttachment(next);
              if (next) setRemoveExistingAttachment(false);
            }}
            label={
              editingResultId
                ? 'Replace or Add Marksheet PDF / Image (Optional)'
                : 'Attach Marksheet PDF or Image (Optional)'
            }
          />

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={resetPublishForm}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] disabled:opacity-50 rounded-lg"
            >
              {submitting ? 'Saving...' : editingResultId ? 'Save Changes' : 'Publish Result'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Semester Filter */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Roll No or Name..."
              className="w-full pl-9 pr-3 py-2.5 sm:py-2 text-base sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942]"
            />
          </div>

          <p className="text-xs text-slate-500 tabular-nums">
            Showing {filteredSheets.length + filteredResults.length}{' '}
            {filteredSheets.length + filteredResults.length === 1 ? 'record' : 'records'}
          </p>
        </div>

        {/* Easy native selector on small phones */}
        <div className="sm:hidden">
          <label htmlFor="mobile-semester-select" className="sr-only">
            Select Semester
          </label>
          <select
            id="mobile-semester-select"
            value={selectedSemester}
            onChange={(e) => setSelectedSemester(e.target.value as 'All' | SemesterName)}
            className="w-full px-3.5 py-2.5 min-h-[44px] text-base font-medium text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f1e36]"
          >
            <option value="All">All Semesters (1 – 8)</option>
            {ALL_SEMESTERS.map((sem) => (
              <option key={sem} value={sem}>
                {sem}
              </option>
            ))}
          </select>
        </div>

        {/* Segmented tabs on tablet/desktop */}
        <div className="hidden sm:flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-full overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedSemester('All')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              selectedSemester === 'All'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Semesters
          </button>
          {ALL_SEMESTERS.map((sem) => (
            <button
              key={sem}
              type="button"
              onClick={() => setSelectedSemester(sem)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedSemester === sem
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {sem}
            </button>
          ))}
        </div>
      </div>

      {/* Single-Student Cumulative CGPA Strip (when filtered to 1 roll number) */}
      {cumulativeSummary && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500 font-mono">{cumulativeSummary.rollNumber}</p>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              {cumulativeSummary.studentName} — All-Semester Summary
            </h2>
          </div>
          <div className="flex items-baseline gap-8">
            <div>
              <p className="text-xs text-slate-500">Semesters Recorded</p>
              <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {cumulativeSummary.semestersCount}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Cumulative GPA</p>
              <p className="font-mono text-2xl font-semibold text-[#0f2942] tabular-nums">
                {cumulativeSummary.cgpa}
                <span className="text-xs font-normal text-slate-500"> / 5.00</span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Official Uploaded Result Sheets (PDF / Image) */}
      {filteredSheets.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Official Result Sheets (PDF & Images)
          </h2>
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {filteredSheets.map((sheet) => (
              <div
                key={sheet.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 text-[#0f2942] flex items-center justify-center shrink-0">
                    {sheet.attachmentKind === 'image' ? (
                      <ImageIcon className="w-5 h-5" />
                    ) : (
                      <FileText className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                      <span className="font-medium text-[#0f2942]">{sheet.semester}</span>
                      <span aria-hidden="true">·</span>
                      <span>{sheet.department}</span>
                      {sheet.createdAtLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{sheet.createdAtLabel}</span>
                        </>
                      )}
                    </p>
                    <h3 className="mt-0.5 text-base font-semibold text-slate-900 leading-snug">
                      {sheet.title}
                    </h3>
                    <p className="text-xs text-slate-500 truncate">{sheet.attachmentName}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenAttachment(sheet.attachmentId, sheet.title)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] rounded-lg transition-colors whitespace-nowrap"
                  >
                    {sheet.attachmentKind === 'image' ? (
                      <ImageIcon className="w-4 h-4" />
                    ) : (
                      <FileText className="w-4 h-4" />
                    )}
                    <span>{sheet.attachmentKind === 'image' ? 'View Image' : 'Open PDF'}</span>
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setPendingDeleteSheet(sheet)}
                      aria-label={`Delete ${sheet.title}`}
                      className="p-2 text-slate-400 hover:text-red-700 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Semester Results List */}
      {filteredResults.length === 0 && filteredSheets.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="font-display text-lg font-semibold text-slate-900">
            No published results for {selectedSemester === 'All' ? 'this query' : selectedSemester}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing the roll-number search or selecting another semester tab.
          </p>
        </div>
      ) : filteredResults.length === 0 ? null : (
        <div className="space-y-4">
          {filteredResults.map((res) => {
            const isExpanded = expandedIds[res.id] ?? filteredResults.length <= 2;
            return (
              <section
                key={res.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-mono font-semibold text-[#0f2942]">
                        {res.rollNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{res.semester}</span>
                      <span aria-hidden="true">·</span>
                      <span>{res.department}</span>
                    </p>
                    <h3 className="mt-1 font-display text-lg sm:text-xl font-semibold text-slate-900">
                      {res.studentName}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-5 shrink-0">
                    <div className="sm:text-right">
                      <p className="font-mono text-lg sm:text-xl font-semibold text-slate-900 tabular-nums">
                        GPA {res.gpa.toFixed(2)}
                      </p>
                      <p
                        className={`text-xs font-medium ${
                          res.status === 'Passed'
                            ? 'text-emerald-700'
                            : res.status === 'Improvement'
                              ? 'text-amber-700'
                              : 'text-red-700'
                        }`}
                      >
                        {res.status}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {res.attachmentId && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenAttachment(
                              res.attachmentId!,
                              `${res.studentName} — ${res.semester}`,
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] sm:min-h-0 sm:py-1.5 text-xs font-medium text-[#0f2942] bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
                        >
                          {res.attachmentKind === 'image' ? (
                            <ImageIcon className="w-3.5 h-3.5" />
                          ) : (
                            <FileText className="w-3.5 h-3.5" />
                          )}
                          <span>{res.attachmentKind === 'image' ? 'Image' : 'PDF'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleShareResult(res)}
                        aria-label={`Share result for ${res.studentName}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] sm:min-h-0 sm:py-1.5 text-xs font-medium text-slate-600 hover:text-[#0f2942] bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
                      >
                        {sharedResultId === res.id ? (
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

                      <button
                        type="button"
                        onClick={() => toggleExpand(res.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] sm:min-h-0 sm:py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <span>{isExpanded ? 'Hide Marksheet' : 'View Marksheet'}</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => startEditResult(res)}
                            aria-label={`Edit result for ${res.rollNumber}`}
                            title="Edit result"
                            className="p-2.5 sm:p-1.5 text-slate-400 hover:text-[#0f1e36] rounded transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteResult(res)}
                            aria-label={`Delete result for ${res.rollNumber}`}
                            title="Delete result"
                            className="p-2.5 sm:p-1.5 text-slate-400 hover:text-red-700 rounded transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <>
                    {/* Mobile Subject Cards (no cramped table scrolling) */}
                    <ul className="sm:hidden border-t border-slate-100 divide-y divide-slate-100 px-4">
                      {res.subjects.map((sub, i) => (
                        <li
                          key={`${res.id}-m-${sub.code}-${i}`}
                          className="py-3 flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="font-mono text-[11px] font-semibold text-[#0f1e36]">
                              {sub.code}
                            </p>
                            <p className="mt-0.5 text-sm font-medium text-slate-900 leading-snug">
                              {sub.title}
                            </p>
                          </div>
                          <div className="text-right shrink-0 tabular-nums font-mono">
                            <p className="text-sm font-semibold text-slate-900">{sub.grade}</p>
                            <p className="text-[11px] text-slate-500">
                              {sub.marks} · GP {sub.gp.toFixed(2)}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>

                    {/* Tablet / Desktop Responsive Table */}
                    <div className="hidden sm:block border-t border-slate-100 overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/80 border-b border-slate-100 text-xs font-medium text-slate-500">
                            <th className="py-2.5 px-6 whitespace-nowrap">Code</th>
                            <th className="py-2.5 px-4">Subject</th>
                            <th className="py-2.5 px-4 text-right whitespace-nowrap">Marks</th>
                            <th className="py-2.5 px-4 text-right whitespace-nowrap">Grade</th>
                            <th className="py-2.5 px-6 text-right whitespace-nowrap">GP</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                          {res.subjects.map((sub, i) => (
                            <tr key={`${res.id}-${sub.code}-${i}`}>
                              <td className="py-2.5 px-6 font-mono text-xs font-medium text-[#0f1e36] whitespace-nowrap">
                                {sub.code}
                              </td>
                              <td className="py-2.5 px-4 text-slate-800 min-w-[140px]">{sub.title}</td>
                              <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                                {sub.marks}
                              </td>
                              <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-900">
                                {sub.grade}
                              </td>
                              <td className="py-2.5 px-6 text-right font-mono tabular-nums text-slate-700">
                                {sub.gp.toFixed(2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </section>
            );
          })}
        </div>
      )}

      {pendingDeleteResult && (
        <ConfirmDeleteModal
          itemType="Result"
          itemName={`${pendingDeleteResult.studentName} (${pendingDeleteResult.rollNumber} · ${pendingDeleteResult.semester})`}
          onConfirm={async () => {
            const target = pendingDeleteResult;
            await onDeleteResult(target);
            if (editingResultId === target.id) resetPublishForm();
          }}
          onCancel={() => setPendingDeleteResult(null)}
        />
      )}

      {pendingDeleteSheet && (
        <ConfirmDeleteModal
          itemType="Result Sheet"
          itemName={pendingDeleteSheet.title}
          onConfirm={async () => {
            await onDeleteResultSheet(pendingDeleteSheet);
          }}
          onCancel={() => setPendingDeleteSheet(null)}
        />
      )}
    </div>
  );
}
