import { Clock, GraduationCap, Plus, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import type { TeacherProfile } from '../types/campus';

interface TeachersViewProps {
  teachers: TeacherProfile[];
  isAdmin: boolean;
  onAddTeacher: (
    teacher: Omit<TeacherProfile, 'id' | 'authorId' | 'visibility'>,
  ) => Promise<void>;
  onDeleteTeacher: (teacherId: string) => Promise<void>;
}

function getInitials(name: string): string {
  const cleaned = name
    .replace(/^(Prof\.|Dr\.|Md\.|Mr\.|Ms\.|Mrs\.)\s+/i, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function TeachersView({
  teachers,
  isAdmin,
  onAddTeacher,
  onDeleteTeacher,
}: TeachersViewProps) {
  const [selectedDept, setSelectedDept] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('');
  const [department, setDepartment] = useState('Physics');
  const [qualification, setQualification] = useState('');
  const [officeHours, setOfficeHours] = useState('');
  const [bio, setBio] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const departments = useMemo(() => {
    const unique = Array.from(new Set(teachers.map((t) => t.department))).sort();
    return ['All', ...unique];
  }, [teachers]);

  const filteredTeachers = teachers.filter((teacher) => {
    const matchesDept = selectedDept === 'All' || teacher.department === selectedDept;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      teacher.name.toLowerCase().includes(q) ||
      teacher.department.toLowerCase().includes(q) ||
      teacher.designation.toLowerCase().includes(q) ||
      teacher.bio.toLowerCase().includes(q);
    return matchesDept && matchesQuery;
  });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    if (
      name.trim().length < 2 ||
      designation.trim().length < 2 ||
      department.trim().length < 2 ||
      qualification.trim().length < 2 ||
      officeHours.trim().length < 2 ||
      bio.trim().length < 5
    ) {
      setFormError('Please fill in all faculty profile fields before saving.');
      return;
    }

    setSubmitting(true);
    try {
      await onAddTeacher({
        name: name.trim().slice(0, 80),
        designation: designation.trim().slice(0, 80),
        department: department.trim().slice(0, 80),
        qualification: qualification.trim().slice(0, 120),
        officeHours: officeHours.trim().slice(0, 80),
        bio: bio.trim().slice(0, 400),
      });
      setName('');
      setDesignation('');
      setQualification('');
      setOfficeHours('');
      setBio('');
      setShowAddForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save teacher profile.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
            Faculty Directory
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Meet the faculty members, department heads, and lecturers of Narsingdi Science College.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{showAddForm ? 'Close Form' : 'Add Teacher'}</span>
          </button>
        )}
      </div>

      {/* Admin Add Teacher Form */}
      {showAddForm && isAdmin && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Add Faculty Profile
          </h2>
          {formError && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Prof. Anisur Rahman"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Designation</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="Associate Professor"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Department</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Physics"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Academic Qualification</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={qualification}
                onChange={(e) => setQualification(e.target.value)}
                placeholder="M.Sc. in Physics, University of Dhaka"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Office Hours & Room</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={officeHours}
                onChange={(e) => setOfficeHours(e.target.value)}
                placeholder="Sun – Thu · 11:00 – 13:00 · Science Building 202"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-slate-600 mb-1">Introduction / Bio</label>
              <textarea
                rows={3}
                required
                minLength={5}
                maxLength={400}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Subjects taught, academic focus, or student club mentorship..."
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] disabled:opacity-50 rounded-lg"
            >
              {submitting ? 'Saving...' : 'Save Teacher'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Department Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-full md:w-fit overflow-x-auto no-scrollbar">
          {departments.map((dept) => (
            <button
              key={dept}
              type="button"
              onClick={() => setSelectedDept(dept)}
              className={`px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedDept === dept
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {dept}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search teacher or subject..."
            className="w-full pl-9 pr-3 py-2.5 sm:py-2 text-base sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942]"
          />
        </div>
      </div>

      {/* Faculty Grid */}
      {filteredTeachers.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 text-center text-sm text-slate-500">
          No faculty members match your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredTeachers.map((teacher) => (
            <article
              key={teacher.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between min-w-0"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-[#0f1e36] text-white font-display font-semibold text-base flex items-center justify-center shrink-0">
                      {getInitials(teacher.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span>{teacher.department}</span>
                        <span aria-hidden="true">·</span>
                        <span className="break-words">{teacher.designation}</span>
                      </p>
                      <h2 className="mt-0.5 font-display text-lg font-semibold text-slate-900 leading-snug break-words">
                        {teacher.name}
                      </h2>
                    </div>
                  </div>

                  {isAdmin && !teacher.isStarter && (
                    <button
                      type="button"
                      onClick={() => void onDeleteTeacher(teacher.id)}
                      aria-label={`Remove ${teacher.name}`}
                      className="p-2.5 sm:p-1.5 text-slate-400 hover:text-red-700 rounded transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <p className="mt-4 text-sm text-slate-600 leading-relaxed">
                  {teacher.bio}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                <p className="flex items-start gap-2">
                  <GraduationCap className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <span>{teacher.qualification}</span>
                </p>
                <p className="flex items-start gap-2">
                  <Clock className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <span>{teacher.officeHours}</span>
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
