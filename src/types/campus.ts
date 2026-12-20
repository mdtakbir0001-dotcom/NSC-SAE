export type CampusTab =
  | 'home'
  | 'routine'
  | 'notice'
  | 'teachers'
  | 'results'
  | 'magazine'
  | 'library'
  | 'more';

export type DayOfWeek = 'Sun' | 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Sat';
export type NoticeCategory = 'Academics' | 'Examinations' | 'Clubs' | 'Administration';
export type MagazineCategory = 'Science & Tech' | 'Campus Life' | 'Literature' | 'Opinion';
export type MagazineStatus = 'pending' | 'approved' | 'dismissed';
export type SemesterName =
  | 'Semester 1'
  | 'Semester 2'
  | 'Semester 3'
  | 'Semester 4'
  | 'Semester 5'
  | 'Semester 6'
  | 'Semester 7'
  | 'Semester 8';
export type ResultStatus = 'Passed' | 'Withheld' | 'Improvement';
export type AttachmentKind = 'pdf' | 'image';
export type AttachmentMimeType = 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp';

export interface DraftAttachment {
  fileName: string;
  mimeType: AttachmentMimeType;
  kind: AttachmentKind;
  sizeBytes: number;
  dataUrl: string;
}

export interface CampusAttachment extends DraftAttachment {
  id: string;
  authorId: string;
  visibility: 'campus' | 'review';
}

export interface ResultSheet {
  id: string;
  authorId: string;
  title: string;
  semester: SemesterName;
  department: string;
  attachmentId: string;
  attachmentName: string;
  attachmentKind: AttachmentKind;
  visibility: 'campus';
  createdAtLabel?: string;
}

export interface StudentProfile {
  uid: string;
  displayName: string;
  department: string;
  semester: string;
  rollNumber: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoutineSlot {
  id: string;
  ownerId: string;
  code: string;
  title: string;
  instructor: string;
  room: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  visibility?: 'campus';
  isStarter?: boolean;
}

export interface OfficialRoutineDoc {
  authorId: string;
  title: string;
  attachmentId: string;
  attachmentName: string;
  attachmentKind: AttachmentKind;
  mimeType: AttachmentMimeType;
  sizeBytes: number;
  visibility: 'campus';
  updatedAtLabel?: string;
}

export interface CampusNotice {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  category: NoticeCategory;
  body: string;
  pinned: boolean;
  visibility: 'campus';
  attachmentId?: string;
  attachmentName?: string;
  attachmentKind?: AttachmentKind;
  displayDate?: string;
  createdAtLabel?: string;
  isStarter?: boolean;
}

export interface MagazineArticle {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  subtitle: string;
  category: MagazineCategory;
  issue: string;
  readTime: string;
  body: string;
  featured: boolean;
  status?: MagazineStatus;
  reviewNote?: string;
  visibility: 'campus' | 'review';
  imageUrl?: string;
  attachmentId?: string;
  attachmentName?: string;
  attachmentKind?: AttachmentKind;
  displayDate?: string;
  createdAtLabel?: string;
  isStarter?: boolean;
}

export interface TeacherProfile {
  id: string;
  authorId: string;
  name: string;
  designation: string;
  department: string;
  qualification: string;
  officeHours: string;
  bio: string;
  visibility: 'campus';
  isStarter?: boolean;
}

export interface SubjectGrade {
  code: string;
  title: string;
  marks: number;
  grade: string;
  gp: number;
}

export interface SemesterResult {
  id: string;
  authorId: string;
  rollNumber: string;
  studentName: string;
  department: string;
  semester: SemesterName;
  gpa: number;
  status: ResultStatus;
  subjects: SubjectGrade[];
  visibility: 'campus';
  attachmentId?: string;
  attachmentName?: string;
  attachmentKind?: AttachmentKind;
  isStarter?: boolean;
}

export interface PrincipalProfile {
  authorId: string;
  name: string;
  designation: string;
  qualification: string;
  photoUrl: string;
  message: string;
  visibility: 'campus';
  isStarter?: boolean;
}

export interface LibraryBook {
  id: string;
  authorId: string;
  title: string;
  author: string;
  category: string;
  coverUrl: string;
  pdfUrl: string;
  isDemo: boolean;
  visibility: 'campus';
  isPreviewOnly?: boolean;
}

export const ALL_SEMESTERS: SemesterName[] = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
];

export const FIELD_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  timePattern: /^([01]\d|2[0-3]):[0-5]\d$/,
  displayName: { min: 1, max: 80 },
  department: { min: 1, max: 80 },
  semester: { min: 1, max: 32 },
  rollNumber: { min: 1, max: 32 },
  courseCode: { min: 2, max: 20 },
  courseTitle: { min: 2, max: 120 },
  instructor: { min: 2, max: 80 },
  room: { min: 1, max: 40 },
  noticeTitle: { min: 3, max: 140 },
  noticeBody: { min: 5, max: 1000 },
  articleTitle: { min: 3, max: 140 },
  articleSubtitle: { min: 3, max: 200 },
  articleIssue: { min: 2, max: 40 },
  articleReadTime: { min: 2, max: 24 },
  articleBody: { min: 20, max: 4000 },
  reviewNote: { min: 0, max: 300 },
  teacherName: { min: 2, max: 80 },
  teacherDesignation: { min: 2, max: 80 },
  teacherQualification: { min: 2, max: 120 },
  teacherOfficeHours: { min: 2, max: 80 },
  teacherBio: { min: 5, max: 400 },
  subjectTitle: { min: 2, max: 80 },
  gradeLabel: { min: 1, max: 8 },
  principalName: { min: 2, max: 80 },
  principalDesignation: { min: 2, max: 80 },
  principalQualification: { min: 0, max: 120 },
  principalPhotoUrl: { min: 0, max: 100000 },
  principalMessage: { min: 5, max: 500 },
  magazineImageUrl: { min: 0, max: 100000 },
  datePattern: /^\d{4}-\d{2}-\d{2}$/,
  attachmentName: { min: 1, max: 140 },
  attachmentMaxBytes: 700000,
  attachmentMaxDataUrl: 950000,
  sheetTitle: { min: 3, max: 140 },
  bookTitle: { min: 2, max: 140 },
  bookAuthor: { min: 2, max: 100 },
  bookCategory: { min: 2, max: 60 },
  bookCoverUrl: { min: 0, max: 100000 },
  bookPdfUrl: { min: 0, max: 1000 },
} as const;

export function clampText(value: string, max: number): string {
  return value.trim().slice(0, max);
}
