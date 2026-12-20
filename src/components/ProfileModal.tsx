import { ShieldCheck, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { StudentProfile } from '../types/campus';

interface ProfileModalProps {
  profile: StudentProfile;
  isAdmin?: boolean;
  onOpenAdminPanel?: () => void;
  onSave: (updated: Pick<StudentProfile, 'displayName' | 'department' | 'semester' | 'rollNumber'>) => Promise<void>;
  onSignOut: () => Promise<void>;
  onClose: () => void;
}

export function ProfileModal({
  profile,
  isAdmin = false,
  onOpenAdminPanel,
  onSave,
  onSignOut,
  onClose,
}: ProfileModalProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [department, setDepartment] = useState(profile.department);
  const [semester, setSemester] = useState(profile.semester);
  const [rollNumber, setRollNumber] = useState(profile.rollNumber);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!displayName.trim() || !department.trim() || !semester.trim() || !rollNumber.trim()) {
      setError('All academic profile fields are required.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        displayName: displayName.trim().slice(0, 80),
        department: department.trim().slice(0, 80),
        semester: semester.trim().slice(0, 32),
        rollNumber: rollNumber.trim().slice(0, 32),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 pb-safe space-y-5 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 id="profile-modal-title" className="font-display text-xl font-semibold text-slate-900">
            Student Academic Profile
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isAdmin && onOpenAdminPanel && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAdminPanel();
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0f1e36] hover:bg-[#173c5f] rounded-xl transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-amber-300" />
            <span>Open Admin Panel (Notices, Results, Magazine)</span>
          </button>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
            <input
              type="text"
              required
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Department / Major</label>
            <input
              type="text"
              required
              maxLength={80}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="Computer Science & Engineering"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Semester</label>
              <input
                type="text"
                required
                maxLength={32}
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                placeholder="Semester 5"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Roll / Student ID</label>
              <input
                type="text"
                required
                maxLength={32}
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="24CS1042"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0f2942] focus:bg-white"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors"
            >
              Sign Out
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-medium text-white bg-[#0f2942] hover:bg-[#173c5f] disabled:opacity-50 rounded-lg transition-colors"
              >
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
