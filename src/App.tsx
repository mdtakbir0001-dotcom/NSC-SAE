import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AdminPanelModal } from './components/AdminPanelModal';
import { AttachmentViewerModal } from './components/AttachmentViewerModal';
import { ClassRoutineView } from './components/ClassRoutineView';
import { DeveloperCat } from './components/DeveloperCat';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeView } from './components/HomeView';
import { LibraryView } from './components/LibraryView';
import { MagazineView } from './components/MagazineView';
import { MoreView } from './components/MoreView';
import { NoticeBoardView } from './components/NoticeBoardView';
import { OfflineBanner } from './components/OfflineBanner';
import { PrincipalEditModal } from './components/PrincipalEditModal';
import { ProfileModal } from './components/ProfileModal';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { ResultsView } from './components/ResultsView';
import { ScrollToTopButton } from './components/ScrollToTopButton';
import { TeachersView } from './components/TeachersView';
import { TopNav } from './components/TopNav';
import {
  INITIAL_LIBRARY_BOOKS,
  INITIAL_MAGAZINE_RECORDS,
  INITIAL_NOTICE_RECORDS,
  INITIAL_RESULT_RECORDS,
} from './data/initialSeedData';
import {
  STARTER_PRINCIPAL,
  STARTER_ROUTINE,
  STARTER_TEACHERS,
} from './data/starterCampusData';
import { formatDisplayDate, getTodayIsoDate } from './lib/dateFormat';
import { OperationType, auth, db, googleProvider, handleFirestoreError } from './lib/firebase';
import {
  FIELD_LIMITS,
  clampText,
  type CampusAttachment,
  type CampusNotice,
  type CampusTab,
  type DraftAttachment,
  type LibraryBook,
  type MagazineArticle,
  type OfficialRoutineDoc,
  type PrincipalProfile,
  type ResultSheet,
  type RoutineSlot,
  type SemesterName,
  type SemesterResult,
  type StudentProfile,
  type TeacherProfile,
} from './types/campus';

const PRIMARY_ADMIN_EMAIL = 'md.takbir0001@gmail.com';

function generateSafeId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${randomPart}`;
}

function CampusPortal() {
  const [activeTab, setActiveTab] = useState<CampusTab>('home');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authNotice, setAuthNotice] = useState('');
  const [isAdminDoc, setIsAdminDoc] = useState(false);

  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Shared campus Class Routine state (read-only for students, managed by Admin)
  const [liveRoutine, setLiveRoutine] = useState<RoutineSlot[]>([]);
  const [importingStarter, setImportingStarter] = useState(false);

  // Shared College Notice, Teachers, Results, Magazine & Principal info
  const [liveNotices, setLiveNotices] = useState<CampusNotice[]>([]);
  const [liveMagazine, setLiveMagazine] = useState<MagazineArticle[]>([]);
  const [reviewQueueArticles, setReviewQueueArticles] = useState<MagazineArticle[]>([]);
  const [mySubmissions, setMySubmissions] = useState<MagazineArticle[]>([]);
  const [liveTeachers, setLiveTeachers] = useState<TeacherProfile[]>([]);
  const [liveResults, setLiveResults] = useState<SemesterResult[]>([]);
  const [liveResultSheets, setLiveResultSheets] = useState<ResultSheet[]>([]);
  const [liveLibraryBooks, setLiveLibraryBooks] = useState<LibraryBook[]>([]);
  const [libraryBooksLoaded, setLibraryBooksLoaded] = useState(false);
  const [librarySeeded, setLibrarySeeded] = useState<boolean | null>(null);
  const [livePrincipal, setLivePrincipal] = useState<PrincipalProfile | null>(null);
  const [liveOfficialRoutine, setLiveOfficialRoutine] = useState<OfficialRoutineDoc | null>(null);
  const [showPrincipalModal, setShowPrincipalModal] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const migrationAttemptedRef = useRef(false);
  const libraryMigrationAttemptedRef = useRef(false);

  // Attachment viewer modal + client cache (fetches file bytes on demand only!)
  const attachmentCacheRef = useRef<Map<string, CampusAttachment>>(new Map());
  const [viewerState, setViewerState] = useState<{
    open: boolean;
    title: string;
    attachment: CampusAttachment | null;
    loading: boolean;
    error: string;
  }>({ open: false, title: '', attachment: null, loading: false, error: '' });

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      (user.email === PRIMARY_ADMIN_EMAIL || isAdminDoc),
  );

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfile(null);
        setIsAdminDoc(false);
        setReviewQueueArticles([]);
        setMySubmissions([]);
      }
    });
    return unsubscribe;
  }, []);

  // Sync student profile & admin doc status when signed in
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;
    const uid = user.uid;
    const profileRef = doc(db, 'users', uid);

    async function syncUserAndRole() {
      try {
        const [profileSnap, adminSnap] = await Promise.all([
          getDoc(profileRef),
          getDoc(doc(db, 'admins', uid)).catch(() => null),
        ]);
        if (cancelled) return;
        setIsAdminDoc(Boolean(adminSnap?.exists()));

        if (profileSnap.exists()) {
          setProfile(profileSnap.data() as StudentProfile);
        } else {
          const initialProfile: StudentProfile = {
            uid,
            displayName: clampText(user?.displayName || 'NSC Student', FIELD_LIMITS.displayName.max),
            department: 'Science & Technology',
            semester: 'Session 2026',
            rollNumber: `NSC-${uid.slice(0, 6).toUpperCase()}`,
          };
          await setDoc(profileRef, {
            ...initialProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          if (!cancelled) {
            setProfile(initialProfile);
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      }
    }

    void syncUserAndRole();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Shared College Routine, Notices, Teachers, Results & Magazine listeners
  useEffect(() => {
    const routinesQuery = query(
      collection(db, 'routines'),
      where('visibility', '==', 'campus'),
      limit(40),
    );
    const unsubRoutines = onSnapshot(
      routinesQuery,
      (snapshot) => {
        const rows: RoutineSlot[] = snapshot.docs.map((d) => ({
          ...(d.data() as Omit<RoutineSlot, 'id'>),
          id: d.id,
        }));
        setLiveRoutine(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'routines');
      },
    );

    const noticesQuery = query(
      collection(db, 'notices'),
      where('visibility', '==', 'campus'),
      limit(30),
    );
    const unsubNotices = onSnapshot(
      noticesQuery,
      (snapshot) => {
        const rows: CampusNotice[] = snapshot.docs.map((d) => {
          const data = d.data() as Omit<CampusNotice, 'id'> & { createdAt?: { toDate?: () => Date } };
          const serverLabel = data.createdAt?.toDate
            ? data.createdAt.toDate().toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })
            : undefined;
          return {
            ...data,
            id: d.id,
            createdAtLabel: formatDisplayDate(data.displayDate, serverLabel),
          };
        });
        setLiveNotices(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'notices');
      },
    );

    const magazineQuery = query(
      collection(db, 'magazine'),
      where('visibility', '==', 'campus'),
      limit(30),
    );
    const unsubMagazine = onSnapshot(
      magazineQuery,
      (snapshot) => {
        const rows: MagazineArticle[] = snapshot.docs.map((d) => {
          const data = d.data() as Omit<MagazineArticle, 'id'> & {
            createdAt?: { toDate?: () => Date };
          };
          const serverLabel = data.createdAt?.toDate
            ? data.createdAt.toDate().toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })
            : undefined;
          return {
            ...data,
            id: d.id,
            createdAtLabel: formatDisplayDate(data.displayDate, serverLabel),
          };
        });
        setLiveMagazine(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'magazine');
      },
    );

    const teachersQuery = query(
      collection(db, 'teachers'),
      where('visibility', '==', 'campus'),
      limit(40),
    );
    const unsubTeachers = onSnapshot(
      teachersQuery,
      (snapshot) => {
        const rows: TeacherProfile[] = snapshot.docs.map((d) => ({
          ...(d.data() as Omit<TeacherProfile, 'id'>),
          id: d.id,
        }));
        setLiveTeachers(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'teachers');
      },
    );

    const resultsQuery = query(
      collection(db, 'results'),
      where('visibility', '==', 'campus'),
      limit(60),
    );
    const unsubResults = onSnapshot(
      resultsQuery,
      (snapshot) => {
        const rows: SemesterResult[] = snapshot.docs.map((d) => ({
          ...(d.data() as Omit<SemesterResult, 'id'>),
          id: d.id,
        }));
        setLiveResults(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'results');
      },
    );

    const resultSheetsQuery = query(
      collection(db, 'resultSheets'),
      where('visibility', '==', 'campus'),
      limit(40),
    );
    const unsubResultSheets = onSnapshot(
      resultSheetsQuery,
      (snapshot) => {
        const rows: ResultSheet[] = snapshot.docs.map((d) => {
          const data = d.data() as Omit<ResultSheet, 'id'> & { createdAt?: { toDate?: () => Date } };
          const dateLabel = data.createdAt?.toDate
            ? data.createdAt.toDate().toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })
            : undefined;
          return {
            ...data,
            id: d.id,
            createdAtLabel: dateLabel,
          };
        });
        setLiveResultSheets(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'resultSheets');
      },
    );

    const principalRef = doc(db, 'collegeInfo', 'principal');
    const unsubPrincipal = onSnapshot(
      principalRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setLivePrincipal(snapshot.data() as PrincipalProfile);
        } else {
          setLivePrincipal(null);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'collegeInfo/principal');
      },
    );

    const officialRoutineRef = doc(db, 'collegeInfo', 'officialRoutine');
    const unsubOfficialRoutine = onSnapshot(
      officialRoutineRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data() as Omit<OfficialRoutineDoc, 'updatedAtLabel'> & {
            updatedAt?: { toDate?: () => Date };
          };
          const updatedAtLabel = data.updatedAt?.toDate
            ? data.updatedAt.toDate().toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })
            : undefined;
          setLiveOfficialRoutine({
            ...data,
            updatedAtLabel,
          });
        } else {
          setLiveOfficialRoutine(null);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'collegeInfo/officialRoutine');
      },
    );

    const libraryQuery = query(
      collection(db, 'libraryBooks'),
      where('visibility', '==', 'campus'),
      limit(60),
    );
    const unsubLibrary = onSnapshot(
      libraryQuery,
      (snapshot) => {
        const rows: LibraryBook[] = snapshot.docs.map((d) => ({
          ...(d.data() as Omit<LibraryBook, 'id'>),
          id: d.id,
        }));
        setLiveLibraryBooks(rows);
        setLibraryBooksLoaded(true);
      },
      (error) => {
        setLibraryBooksLoaded(true);
        handleFirestoreError(error, OperationType.LIST, 'libraryBooks');
      },
    );

    return () => {
      unsubRoutines();
      unsubNotices();
      unsubMagazine();
      unsubTeachers();
      unsubResults();
      unsubResultSheets();
      unsubLibrary();
      unsubPrincipal();
      unsubOfficialRoutine();
    };
  }, []);

  // Scoped Magazine moderation queue (Admin) or personal submission tracker (Student)
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setReviewQueueArticles([]);
      setMySubmissions([]);
      return;
    }

    if (isAdmin) {
      setMySubmissions([]);
      const reviewQuery = query(
        collection(db, 'magazine'),
        where('visibility', '==', 'review'),
        limit(40),
      );
      const unsubReview = onSnapshot(
        reviewQuery,
        (snapshot) => {
          const rows: MagazineArticle[] = snapshot.docs.map((d) => {
            const data = d.data() as Omit<MagazineArticle, 'id'> & {
              createdAt?: { toDate?: () => Date };
            };
            const dateLabel = data.createdAt?.toDate
              ? data.createdAt.toDate().toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : undefined;
            return {
              ...data,
              id: d.id,
              createdAtLabel: dateLabel,
            };
          });
          setReviewQueueArticles(rows);
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, 'magazine/review');
        },
      );
      return unsubReview;
    }

    setReviewQueueArticles([]);
    const myPostsQuery = query(
      collection(db, 'magazine'),
      where('authorId', '==', user.uid),
      limit(25),
    );
    const unsubMine = onSnapshot(
      myPostsQuery,
      (snapshot) => {
        const rows: MagazineArticle[] = snapshot.docs
          .map((d) => {
            const data = d.data() as Omit<MagazineArticle, 'id'> & {
              createdAt?: { toDate?: () => Date };
            };
            const dateLabel = data.createdAt?.toDate
              ? data.createdAt.toDate().toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : undefined;
            return {
              ...data,
              id: d.id,
              createdAtLabel: dateLabel,
            };
          })
          .filter((row) => row.visibility === 'review' || row.status === 'pending' || row.status === 'dismissed');
        setMySubmissions(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, `magazine/author/${user.uid}`);
      },
    );
    return unsubMine;
  }, [authReady, user, isAdmin]);

  // One-time migration: move initial Notice, Result & Magazine records into Firestore
  // guarded by collegeInfo/seedStatus so deleted items never reappear.
  useEffect(() => {
    if (!authReady || !user || !isAdmin || migrationAttemptedRef.current) return;
    migrationAttemptedRef.current = true;
    const adminUid = user.uid;

    async function migrateInitialRecordsOnce() {
      try {
        const sentinelRef = doc(db, 'collegeInfo', 'seedStatus');
        const sentinelSnap = await getDoc(sentinelRef);
        if (sentinelSnap.exists()) return;

        const batch = writeBatch(db);
        const existingChecks = await Promise.all([
          ...INITIAL_NOTICE_RECORDS.map((n) => getDoc(doc(db, 'notices', n.id)).catch(() => null)),
          ...INITIAL_RESULT_RECORDS.map((r) => getDoc(doc(db, 'results', r.id)).catch(() => null)),
          ...INITIAL_MAGAZINE_RECORDS.map((m) => getDoc(doc(db, 'magazine', m.id)).catch(() => null)),
        ]);

        let cursor = 0;
        INITIAL_NOTICE_RECORDS.forEach((n) => {
          const snap = existingChecks[cursor++];
          if (!snap?.exists()) {
            batch.set(doc(db, 'notices', n.id), {
              authorId: adminUid,
              authorName: n.authorName,
              title: n.title,
              category: n.category,
              body: n.body,
              pinned: n.pinned,
              displayDate: n.displayDate,
              visibility: 'campus',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        });

        INITIAL_RESULT_RECORDS.forEach((r) => {
          const snap = existingChecks[cursor++];
          if (!snap?.exists()) {
            batch.set(doc(db, 'results', r.id), {
              authorId: adminUid,
              rollNumber: r.rollNumber,
              studentName: r.studentName,
              department: r.department,
              semester: r.semester,
              gpa: r.gpa,
              status: r.status,
              subjects: r.subjects,
              visibility: 'campus',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        });

        INITIAL_MAGAZINE_RECORDS.forEach((m) => {
          const snap = existingChecks[cursor++];
          if (!snap?.exists()) {
            batch.set(doc(db, 'magazine', m.id), {
              authorId: adminUid,
              authorName: m.authorName,
              title: m.title,
              subtitle: m.subtitle,
              category: m.category,
              issue: m.issue,
              readTime: m.readTime,
              body: m.body,
              featured: m.featured,
              status: 'approved',
              visibility: 'campus',
              displayDate: m.displayDate,
              imageUrl: m.imageUrl,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        });

        batch.set(sentinelRef, {
          seededBy: adminUid,
          noticesSeeded: true,
          resultsSeeded: true,
          magazineSeeded: true,
          visibility: 'campus',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await batch.commit();
        setAuthNotice('Initial Notices, Results, and Magazine entries are now stored in Firebase. You can edit or delete them anytime from the Admin Panel.');
      } catch (error) {
        console.error('One-time initial data migration failed', error);
      }
    }

    void migrateInitialRecordsOnce();
  }, [authReady, user, isAdmin]);

  // One-time migration: seed 5 demo Library books into Firestore on first Admin sign-in,
  // guarded by collegeInfo/librarySeedStatus so deleted books never reappear.
  useEffect(() => {
    if (!authReady || !user || !isAdmin || libraryMigrationAttemptedRef.current) return;
    libraryMigrationAttemptedRef.current = true;
    const adminUid = user.uid;

    async function migrateLibraryBooksOnce() {
      try {
        const sentinelRef = doc(db, 'collegeInfo', 'librarySeedStatus');
        const sentinelSnap = await getDoc(sentinelRef);
        if (sentinelSnap.exists()) {
          setLibrarySeeded(true);
          return;
        }

        const batch = writeBatch(db);
        const existingChecks = await Promise.all(
          INITIAL_LIBRARY_BOOKS.map((b) => getDoc(doc(db, 'libraryBooks', b.id)).catch(() => null)),
        );

        INITIAL_LIBRARY_BOOKS.forEach((b, idx) => {
          if (!existingChecks[idx]?.exists()) {
            batch.set(doc(db, 'libraryBooks', b.id), {
              authorId: adminUid,
              title: clampText(b.title, FIELD_LIMITS.bookTitle.max),
              author: clampText(b.author, FIELD_LIMITS.bookAuthor.max),
              category: clampText(b.category, FIELD_LIMITS.bookCategory.max),
              coverUrl: b.coverUrl,
              pdfUrl: b.pdfUrl,
              isDemo: b.isDemo,
              visibility: 'campus',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        });

        batch.set(sentinelRef, {
          seededBy: adminUid,
          librarySeeded: true,
          visibility: 'campus',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await batch.commit();
        setLibrarySeeded(true);
      } catch (error) {
        console.error('One-time library seed failed', error);
      }
    }

    void migrateLibraryBooksOnce();
  }, [authReady, user, isAdmin]);

  const previewLibraryBooks: LibraryBook[] = useMemo(
    () =>
      INITIAL_LIBRARY_BOOKS.map((b) => ({
        ...b,
        authorId: 'preview',
        visibility: 'campus' as const,
        isPreviewOnly: true,
      })),
    [],
  );

  const isSignedIn = Boolean(user);
  const routine = liveRoutine.length > 0 ? liveRoutine : STARTER_ROUTINE;
  const principal = livePrincipal ?? STARTER_PRINCIPAL;
  // Notices, Results, and Magazine are loaded strictly from live Firestore (no hardcoded demo arrays).
  const notices = liveNotices;
  const articles = liveMagazine;
  const results = liveResults;
  const teachers = useMemo(() => [...liveTeachers, ...STARTER_TEACHERS], [liveTeachers]);
  const isLibraryPreviewMode =
    libraryBooksLoaded && liveLibraryBooks.length === 0 && !(isAdmin && librarySeeded === true);
  const libraryBooks = useMemo(() => {
    const list = isLibraryPreviewMode ? previewLibraryBooks : liveLibraryBooks;
    return [...list].sort((a, b) => a.category.localeCompare(b.category) || a.title.localeCompare(b.title));
  }, [isLibraryPreviewMode, previewLibraryBooks, liveLibraryBooks]);

  async function handleSignIn() {
    setAuthNotice('');
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code = (error as { code?: string }).code || '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setAuthNotice('Sign-in could not be completed. Please allow popups and try again.');
      }
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSignOut() {
    await signOut(auth);
    setShowProfileModal(false);
  }

  async function handleSaveProfile(
    updated: Pick<StudentProfile, 'displayName' | 'department' | 'semester' | 'rollNumber'>,
  ) {
    if (!user) return;
    const path = `users/${user.uid}`;
    const payload = {
      displayName: clampText(updated.displayName, FIELD_LIMITS.displayName.max),
      department: clampText(updated.department, FIELD_LIMITS.department.max),
      semester: clampText(updated.semester, FIELD_LIMITS.semester.max),
      rollNumber: clampText(updated.rollNumber, FIELD_LIMITS.rollNumber.max),
      updatedAt: serverTimestamp(),
    };
    try {
      await updateDoc(doc(db, 'users', user.uid), payload);
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              ...updated,
            }
          : null,
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  async function handleImportStarterRoutine() {
    if (!user || !isAdmin) return;
    setImportingStarter(true);
    try {
      const batch = writeBatch(db);
      STARTER_ROUTINE.forEach((slot) => {
        const id = generateSafeId('slot');
        batch.set(doc(db, 'routines', id), {
          ownerId: user.uid,
          code: slot.code,
          title: slot.title,
          instructor: slot.instructor,
          room: slot.room,
          dayOfWeek: slot.dayOfWeek,
          startTime: slot.startTime,
          endTime: slot.endTime,
          visibility: 'campus',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'routines');
    } finally {
      setImportingStarter(false);
    }
  }

  async function handleAddRoutineSlot(input: Omit<RoutineSlot, 'id' | 'ownerId' | 'visibility'>) {
    if (!user || !isAdmin) return;
    const id = generateSafeId('slot');
    try {
      await setDoc(doc(db, 'routines', id), {
        ownerId: user.uid,
        code: clampText(input.code, FIELD_LIMITS.courseCode.max),
        title: clampText(input.title, FIELD_LIMITS.courseTitle.max),
        instructor: clampText(input.instructor, FIELD_LIMITS.instructor.max),
        room: clampText(input.room, FIELD_LIMITS.room.max),
        dayOfWeek: input.dayOfWeek,
        startTime: input.startTime,
        endTime: input.endTime,
        visibility: 'campus',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `routines/${id}`);
    }
  }

  async function handleUpdateRoutineSlot(
    slotId: string,
    input: Omit<RoutineSlot, 'id' | 'ownerId' | 'visibility'>,
  ) {
    if (!user || !isAdmin) {
      throw new Error('Only authorized admins can edit routine entries.');
    }
    if (!slotId || !FIELD_LIMITS.idPattern.test(slotId)) {
      throw new Error('Invalid routine entry ID.');
    }
    const existing = liveRoutine.find((r) => r.id === slotId);
    try {
      await updateDoc(doc(db, 'routines', slotId), {
        code: clampText(input.code, FIELD_LIMITS.courseCode.max),
        title: clampText(input.title, FIELD_LIMITS.courseTitle.max),
        instructor: clampText(input.instructor, FIELD_LIMITS.instructor.max),
        room: clampText(input.room || existing?.room || 'NSC', FIELD_LIMITS.room.max),
        dayOfWeek: input.dayOfWeek,
        startTime: input.startTime,
        endTime: input.endTime,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `routines/${slotId}`);
    }
  }

  async function handleDeleteRoutineSlot(slotId: string) {
    if (!user || !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'routines', slotId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `routines/${slotId}`);
    }
  }

  async function handleFetchAttachment(attachmentId: string): Promise<CampusAttachment | null> {
    const cached = attachmentCacheRef.current.get(attachmentId);
    if (cached) return cached;
    const snap = await getDoc(doc(db, 'attachments', attachmentId));
    if (!snap.exists()) return null;
    const loaded: CampusAttachment = {
      ...(snap.data() as Omit<CampusAttachment, 'id'>),
      id: snap.id,
    };
    attachmentCacheRef.current.set(attachmentId, loaded);
    return loaded;
  }

  async function handleSaveOfficialRoutine(title: string, attachment: DraftAttachment) {
    if (!user || !isAdmin) return;
    const oldAttachmentId = liveOfficialRoutine?.attachmentId;
    const newAttachmentId = generateSafeId('att');
    const safeFileName = clampText(attachment.fileName, FIELD_LIMITS.attachmentName.max);
    const cleanTitle = clampText(title, FIELD_LIMITS.sheetTitle.max);
    const officialRef = doc(db, 'collegeInfo', 'officialRoutine');

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'attachments', newAttachmentId), {
        authorId: user.uid,
        fileName: safeFileName,
        mimeType: attachment.mimeType,
        kind: attachment.kind,
        sizeBytes: Math.min(FIELD_LIMITS.attachmentMaxBytes, Math.max(1, attachment.sizeBytes)),
        dataUrl: attachment.dataUrl,
        visibility: 'campus',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (liveOfficialRoutine) {
        batch.update(officialRef, {
          title: cleanTitle,
          attachmentId: newAttachmentId,
          attachmentName: safeFileName,
          attachmentKind: attachment.kind,
          mimeType: attachment.mimeType,
          sizeBytes: Math.min(FIELD_LIMITS.attachmentMaxBytes, Math.max(1, attachment.sizeBytes)),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(officialRef, {
          authorId: user.uid,
          title: cleanTitle,
          attachmentId: newAttachmentId,
          attachmentName: safeFileName,
          attachmentKind: attachment.kind,
          mimeType: attachment.mimeType,
          sizeBytes: Math.min(FIELD_LIMITS.attachmentMaxBytes, Math.max(1, attachment.sizeBytes)),
          visibility: 'campus',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();

      if (oldAttachmentId && oldAttachmentId !== newAttachmentId) {
        attachmentCacheRef.current.delete(oldAttachmentId);
        await deleteDoc(doc(db, 'attachments', oldAttachmentId)).catch(() => null);
      }
    } catch (error) {
      handleFirestoreError(
        error,
        liveOfficialRoutine ? OperationType.UPDATE : OperationType.CREATE,
        'collegeInfo/officialRoutine',
      );
    }
  }

  async function handleDeleteOfficialRoutine() {
    if (!user || !isAdmin || !liveOfficialRoutine) return;
    const oldAttachmentId = liveOfficialRoutine.attachmentId;
    try {
      await deleteDoc(doc(db, 'collegeInfo', 'officialRoutine'));
      if (oldAttachmentId) {
        attachmentCacheRef.current.delete(oldAttachmentId);
        await deleteDoc(doc(db, 'attachments', oldAttachmentId)).catch(() => null);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'collegeInfo/officialRoutine');
    }
  }

  async function handleOpenAttachment(attachmentId: string, title: string) {
    const cached = attachmentCacheRef.current.get(attachmentId);
    if (cached) {
      setViewerState({ open: true, title, attachment: cached, loading: false, error: '' });
      return;
    }

    setViewerState({ open: true, title, attachment: null, loading: true, error: '' });
    try {
      const snap = await getDoc(doc(db, 'attachments', attachmentId));
      if (!snap.exists()) {
        setViewerState({
          open: true,
          title,
          attachment: null,
          loading: false,
          error: 'This attachment is no longer available.',
        });
        return;
      }
      const loaded: CampusAttachment = {
        ...(snap.data() as Omit<CampusAttachment, 'id'>),
        id: snap.id,
      };
      attachmentCacheRef.current.set(attachmentId, loaded);
      setViewerState({ open: true, title, attachment: loaded, loading: false, error: '' });
    } catch (error) {
      console.error('Failed to open attachment', error);
      setViewerState({
        open: true,
        title,
        attachment: null,
        loading: false,
        error: 'Could not load this file right now.',
      });
    }
  }

  async function handleCreateNotice(
    input: Omit<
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
  ) {
    if (!user || !isAdmin) return;
    const id = generateSafeId('notice');
    const authorName = clampText(
      profile?.displayName || user.displayName || 'NSC Administration',
      FIELD_LIMITS.displayName.max,
    );
    try {
      const batch = writeBatch(db);
      let attachmentMeta: Record<string, string> = {};

      if (attachment) {
        const attachmentId = generateSafeId('att');
        batch.set(doc(db, 'attachments', attachmentId), {
          authorId: user.uid,
          fileName: clampText(attachment.fileName, FIELD_LIMITS.attachmentName.max),
          mimeType: attachment.mimeType,
          kind: attachment.kind,
          sizeBytes: Math.min(FIELD_LIMITS.attachmentMaxBytes, Math.max(1, attachment.sizeBytes)),
          dataUrl: attachment.dataUrl,
          visibility: 'campus',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        attachmentMeta = {
          attachmentId,
          attachmentName: clampText(attachment.fileName, FIELD_LIMITS.attachmentName.max),
          attachmentKind: attachment.kind,
        };
      }

      const cleanDate =
        input.displayDate && FIELD_LIMITS.datePattern.test(input.displayDate)
          ? input.displayDate
          : getTodayIsoDate();

      batch.set(doc(db, 'notices', id), {
        authorId: user.uid,
        authorName,
        title: clampText(input.title, FIELD_LIMITS.noticeTitle.max),
        category: input.category,
        body: clampText(input.body, FIELD_LIMITS.noticeBody.max),
        pinned: isAdmin ? Boolean(pinned) : false,
        displayDate: cleanDate,
        visibility: 'campus',
        ...attachmentMeta,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `notices/${id}`);
    }
  }

  async function handleTogglePinNotice(notice: CampusNotice) {
    if (!user || !isAdmin) return;
    try {
      await updateDoc(doc(db, 'notices', notice.id), {
        pinned: !notice.pinned,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notices/${notice.id}`);
    }
  }

  async function handleUpdateNotice(
    noticeId: string,
    input: Pick<CampusNotice, 'title' | 'category' | 'body' | 'pinned' | 'displayDate'>,
    attachment?: DraftAttachment | null,
    removeAttachment?: boolean,
  ) {
    if (!user || !isAdmin) return;
    const existing = liveNotices.find((n) => n.id === noticeId);
    const oldAttachmentId = existing?.attachmentId;
    try {
      const batch = writeBatch(db);
      const updatePayload: Record<string, unknown> = {
        title: clampText(input.title, FIELD_LIMITS.noticeTitle.max),
        category: input.category,
        body: clampText(input.body, FIELD_LIMITS.noticeBody.max),
        pinned: Boolean(input.pinned),
        updatedAt: serverTimestamp(),
      };
      if (input.displayDate && FIELD_LIMITS.datePattern.test(input.displayDate)) {
        updatePayload.displayDate = input.displayDate;
      }

      if (attachment) {
        const attachmentId = generateSafeId('att');
        batch.set(doc(db, 'attachments', attachmentId), {
          authorId: user.uid,
          fileName: clampText(attachment.fileName, FIELD_LIMITS.attachmentName.max),
          mimeType: attachment.mimeType,
          kind: attachment.kind,
          sizeBytes: Math.min(FIELD_LIMITS.attachmentMaxBytes, Math.max(1, attachment.sizeBytes)),
          dataUrl: attachment.dataUrl,
          visibility: 'campus',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        updatePayload.attachmentId = attachmentId;
        updatePayload.attachmentName = clampText(attachment.fileName, FIELD_LIMITS.attachmentName.max);
        updatePayload.attachmentKind = attachment.kind;
      } else if (removeAttachment && oldAttachmentId) {
        updatePayload.attachmentId = deleteField();
        updatePayload.attachmentName = deleteField();
        updatePayload.attachmentKind = deleteField();
      }

      batch.update(doc(db, 'notices', noticeId), updatePayload);
      await batch.commit();

      if ((attachment || removeAttachment) && oldAttachmentId) {
        attachmentCacheRef.current.delete(oldAttachmentId);
        await deleteDoc(doc(db, 'attachments', oldAttachmentId)).catch(() => null);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notices/${noticeId}`);
    }
  }

  async function handleDeleteNotice(notice: CampusNotice) {
    if (!user || !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'notices', notice.id));
      if (notice.attachmentId) {
        attachmentCacheRef.current.delete(notice.attachmentId);
        await deleteDoc(doc(db, 'attachments', notice.attachmentId)).catch(() => null);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `notices/${notice.id}`);
    }
  }

  async function handleCreateLibraryBook(
    input: Omit<LibraryBook, 'id' | 'authorId' | 'visibility' | 'isPreviewOnly'>,
  ) {
    if (!user || !isAdmin) return;
    const id = generateSafeId('book');
    try {
      await setDoc(doc(db, 'libraryBooks', id), {
        authorId: user.uid,
        title: clampText(input.title, FIELD_LIMITS.bookTitle.max),
        author: clampText(input.author, FIELD_LIMITS.bookAuthor.max),
        category: clampText(input.category, FIELD_LIMITS.bookCategory.max),
        coverUrl: input.coverUrl.trim().slice(0, FIELD_LIMITS.bookCoverUrl.max),
        pdfUrl: input.pdfUrl.trim().slice(0, FIELD_LIMITS.bookPdfUrl.max),
        isDemo: Boolean(input.isDemo),
        visibility: 'campus',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `libraryBooks/${id}`);
    }
  }

  async function handleUpdateLibraryBook(
    bookId: string,
    input: Pick<LibraryBook, 'title' | 'author' | 'category' | 'coverUrl' | 'pdfUrl' | 'isDemo'>,
  ) {
    if (!user || !isAdmin) return;
    try {
      await updateDoc(doc(db, 'libraryBooks', bookId), {
        title: clampText(input.title, FIELD_LIMITS.bookTitle.max),
        author: clampText(input.author, FIELD_LIMITS.bookAuthor.max),
        category: clampText(input.category, FIELD_LIMITS.bookCategory.max),
        coverUrl: input.coverUrl.trim().slice(0, FIELD_LIMITS.bookCoverUrl.max),
        pdfUrl: input.pdfUrl.trim().slice(0, FIELD_LIMITS.bookPdfUrl.max),
        isDemo: Boolean(input.isDemo),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `libraryBooks/${bookId}`);
    }
  }

  async function handleDeleteLibraryBook(book: LibraryBook) {
    if (!user || !isAdmin || book.isPreviewOnly) return;
    try {
      await deleteDoc(doc(db, 'libraryBooks', book.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `libraryBooks/${book.id}`);
    }
  }

  async function handleCreateArticle(
    input: Omit<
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
  ) {
    if (!user) return;
    const id = generateSafeId('mag');
    const authorName = clampText(
      profile?.displayName || user.displayName || 'NSC Contributor',
      FIELD_LIMITS.displayName.max,
    );
    const targetStatus = isAdmin ? 'approved' : 'pending';
    const targetVisibility = isAdmin ? 'campus' : 'review';
    try {
      const batch = writeBatch(db);
      let attachmentMeta: Record<string, string> = {};

      if (attachment) {
        const attachmentId = generateSafeId('att');
        batch.set(doc(db, 'attachments', attachmentId), {
          authorId: user.uid,
          fileName: clampText(attachment.fileName, FIELD_LIMITS.attachmentName.max),
          mimeType: attachment.mimeType,
          kind: attachment.kind,
          sizeBytes: Math.min(FIELD_LIMITS.attachmentMaxBytes, Math.max(1, attachment.sizeBytes)),
          dataUrl: attachment.dataUrl,
          visibility: targetVisibility,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        attachmentMeta = {
          attachmentId,
          attachmentName: clampText(attachment.fileName, FIELD_LIMITS.attachmentName.max),
          attachmentKind: attachment.kind,
        };
      }

      const cleanDate =
        input.displayDate && FIELD_LIMITS.datePattern.test(input.displayDate)
          ? input.displayDate
          : getTodayIsoDate();
      const articlePayload: Record<string, unknown> = {
        authorId: user.uid,
        authorName,
        title: clampText(input.title, FIELD_LIMITS.articleTitle.max),
        subtitle: clampText(input.subtitle, FIELD_LIMITS.articleSubtitle.max),
        category: input.category,
        issue: clampText(input.issue, FIELD_LIMITS.articleIssue.max),
        readTime: clampText(input.readTime, FIELD_LIMITS.articleReadTime.max),
        body: clampText(input.body, FIELD_LIMITS.articleBody.max),
        featured: isAdmin ? Boolean(featured) : false,
        status: targetStatus,
        visibility: targetVisibility,
        displayDate: cleanDate,
        ...attachmentMeta,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (input.imageUrl) {
        articlePayload.imageUrl = input.imageUrl.trim().slice(0, FIELD_LIMITS.magazineImageUrl.max);
      }

      batch.set(doc(db, 'magazine', id), articlePayload);

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `magazine/${id}`);
    }
  }

  async function handleUpdateArticle(
    articleId: string,
    input: Pick<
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
  ) {
    if (!user || !isAdmin) return;
    const existing =
      liveMagazine.find((a) => a.id === articleId) ||
      reviewQueueArticles.find((a) => a.id === articleId);
    const oldAttachmentId = existing?.attachmentId;
    try {
      const batch = writeBatch(db);
      const updatePayload: Record<string, unknown> = {
        authorName: clampText(input.authorName || existing?.authorName || 'NSC Editorial', FIELD_LIMITS.displayName.max),
        title: clampText(input.title, FIELD_LIMITS.articleTitle.max),
        subtitle: clampText(input.subtitle, FIELD_LIMITS.articleSubtitle.max),
        category: input.category,
        issue: clampText(input.issue, FIELD_LIMITS.articleIssue.max),
        readTime: clampText(input.readTime, FIELD_LIMITS.articleReadTime.max),
        body: clampText(input.body, FIELD_LIMITS.articleBody.max),
        featured: Boolean(input.featured),
        imageUrl: (input.imageUrl || '').trim().slice(0, FIELD_LIMITS.magazineImageUrl.max),
        updatedAt: serverTimestamp(),
      };
      if (input.displayDate && FIELD_LIMITS.datePattern.test(input.displayDate)) {
        updatePayload.displayDate = input.displayDate;
      }

      if (attachment) {
        const attachmentId = generateSafeId('att');
        batch.set(doc(db, 'attachments', attachmentId), {
          authorId: user.uid,
          fileName: clampText(attachment.fileName, FIELD_LIMITS.attachmentName.max),
          mimeType: attachment.mimeType,
          kind: attachment.kind,
          sizeBytes: Math.min(FIELD_LIMITS.attachmentMaxBytes, Math.max(1, attachment.sizeBytes)),
          dataUrl: attachment.dataUrl,
          visibility: existing?.visibility || 'campus',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        updatePayload.attachmentId = attachmentId;
        updatePayload.attachmentName = clampText(attachment.fileName, FIELD_LIMITS.attachmentName.max);
        updatePayload.attachmentKind = attachment.kind;
      } else if (removeAttachment && oldAttachmentId) {
        updatePayload.attachmentId = deleteField();
        updatePayload.attachmentName = deleteField();
        updatePayload.attachmentKind = deleteField();
      }

      batch.update(doc(db, 'magazine', articleId), updatePayload);
      await batch.commit();

      if ((attachment || removeAttachment) && oldAttachmentId) {
        attachmentCacheRef.current.delete(oldAttachmentId);
        await deleteDoc(doc(db, 'attachments', oldAttachmentId)).catch(() => null);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `magazine/${articleId}`);
    }
  }

  async function handleApproveArticle(article: MagazineArticle, featured: boolean) {
    if (!user || !isAdmin) return;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'magazine', article.id), {
        status: 'approved',
        visibility: 'campus',
        featured: Boolean(featured),
        reviewNote: '',
        updatedAt: serverTimestamp(),
      });
      if (article.attachmentId) {
        batch.update(doc(db, 'attachments', article.attachmentId), {
          visibility: 'campus',
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `magazine/${article.id}`);
    }
  }

  async function handleDismissArticle(article: MagazineArticle, reviewNote: string) {
    if (!user || !isAdmin) return;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'magazine', article.id), {
        status: 'dismissed',
        visibility: 'review',
        featured: false,
        reviewNote: clampText(reviewNote, FIELD_LIMITS.reviewNote.max),
        updatedAt: serverTimestamp(),
      });
      if (article.attachmentId && article.visibility === 'campus') {
        batch.update(doc(db, 'attachments', article.attachmentId), {
          visibility: 'review',
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `magazine/${article.id}`);
    }
  }

  async function handleToggleFeatureArticle(article: MagazineArticle) {
    if (!user || !isAdmin) return;
    try {
      await updateDoc(doc(db, 'magazine', article.id), {
        featured: !article.featured,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `magazine/${article.id}`);
    }
  }

  async function handleDeleteArticle(article: MagazineArticle) {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'magazine', article.id));
      if (article.attachmentId) {
        attachmentCacheRef.current.delete(article.attachmentId);
        await deleteDoc(doc(db, 'attachments', article.attachmentId)).catch(() => null);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `magazine/${article.id}`);
    }
  }

  async function handleAddTeacher(
    input: Omit<TeacherProfile, 'id' | 'authorId' | 'visibility'>,
  ) {
    if (!user || !isAdmin) return;
    const id = generateSafeId('teacher');
    try {
      await setDoc(doc(db, 'teachers', id), {
        authorId: user.uid,
        name: clampText(input.name, FIELD_LIMITS.teacherName.max),
        designation: clampText(input.designation, FIELD_LIMITS.teacherDesignation.max),
        department: clampText(input.department, FIELD_LIMITS.department.max),
        qualification: clampText(input.qualification, FIELD_LIMITS.teacherQualification.max),
        officeHours: clampText(input.officeHours, FIELD_LIMITS.teacherOfficeHours.max),
        bio: clampText(input.bio, FIELD_LIMITS.teacherBio.max),
        visibility: 'campus',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `teachers/${id}`);
    }
  }

  async function handleDeleteTeacher(teacherId: string) {
    if (!user || !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'teachers', teacherId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `teachers/${teacherId}`);
    }
  }

  async function handlePublishResult(
    input: Omit<
      SemesterResult,
      'id' | 'authorId' | 'visibility' | 'attachmentId' | 'attachmentName' | 'attachmentKind'
    >,
    attachment: DraftAttachment | null,
  ) {
    if (!user || !isAdmin) return;
    const id = generateSafeId('res');
    try {
      const batch = writeBatch(db);
      let attachmentMeta: Record<string, string> = {};

      if (attachment) {
        const attachmentId = generateSafeId('att');
        batch.set(doc(db, 'attachments', attachmentId), {
          authorId: user.uid,
          fileName: clampText(attachment.fileName, FIELD_LIMITS.attachmentName.max),
          mimeType: attachment.mimeType,
          kind: attachment.kind,
          sizeBytes: Math.min(FIELD_LIMITS.attachmentMaxBytes, Math.max(1, attachment.sizeBytes)),
          dataUrl: attachment.dataUrl,
          visibility: 'campus',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        attachmentMeta = {
          attachmentId,
          attachmentName: clampText(attachment.fileName, FIELD_LIMITS.attachmentName.max),
          attachmentKind: attachment.kind,
        };
      }

      batch.set(doc(db, 'results', id), {
        authorId: user.uid,
        rollNumber: clampText(input.rollNumber, FIELD_LIMITS.rollNumber.max),
        studentName: clampText(input.studentName, FIELD_LIMITS.displayName.max),
        department: clampText(input.department, FIELD_LIMITS.department.max),
        semester: input.semester,
        gpa: Math.min(5, Math.max(0, Number(input.gpa))),
        status: input.status,
        subjects: input.subjects.slice(0, 15).map((s) => ({
          code: clampText(s.code, FIELD_LIMITS.courseCode.max),
          title: clampText(s.title, FIELD_LIMITS.subjectTitle.max),
          marks: Math.min(100, Math.max(0, Number(s.marks))),
          grade: clampText(s.grade, FIELD_LIMITS.gradeLabel.max),
          gp: Math.min(5, Math.max(0, Number(s.gp))),
        })),
        visibility: 'campus',
        ...attachmentMeta,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `results/${id}`);
    }
  }

  async function handleUpdateResult(
    resultId: string,
    input: Omit<
      SemesterResult,
      'id' | 'authorId' | 'visibility' | 'attachmentId' | 'attachmentName' | 'attachmentKind'
    >,
    attachment?: DraftAttachment | null,
    removeAttachment?: boolean,
  ) {
    if (!user || !isAdmin) return;
    const existing = liveResults.find((r) => r.id === resultId);
    const oldAttachmentId = existing?.attachmentId;
    try {
      const batch = writeBatch(db);
      const updatePayload: Record<string, unknown> = {
        rollNumber: clampText(input.rollNumber, FIELD_LIMITS.rollNumber.max),
        studentName: clampText(input.studentName, FIELD_LIMITS.displayName.max),
        department: clampText(input.department, FIELD_LIMITS.department.max),
        semester: input.semester,
        gpa: Math.min(5, Math.max(0, Number(input.gpa))),
        status: input.status,
        subjects: input.subjects.slice(0, 15).map((s) => ({
          code: clampText(s.code, FIELD_LIMITS.courseCode.max),
          title: clampText(s.title, FIELD_LIMITS.subjectTitle.max),
          marks: Math.min(100, Math.max(0, Number(s.marks))),
          grade: clampText(s.grade, FIELD_LIMITS.gradeLabel.max),
          gp: Math.min(5, Math.max(0, Number(s.gp))),
        })),
        updatedAt: serverTimestamp(),
      };

      if (attachment) {
        const attachmentId = generateSafeId('att');
        batch.set(doc(db, 'attachments', attachmentId), {
          authorId: user.uid,
          fileName: clampText(attachment.fileName, FIELD_LIMITS.attachmentName.max),
          mimeType: attachment.mimeType,
          kind: attachment.kind,
          sizeBytes: Math.min(FIELD_LIMITS.attachmentMaxBytes, Math.max(1, attachment.sizeBytes)),
          dataUrl: attachment.dataUrl,
          visibility: 'campus',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        updatePayload.attachmentId = attachmentId;
        updatePayload.attachmentName = clampText(attachment.fileName, FIELD_LIMITS.attachmentName.max);
        updatePayload.attachmentKind = attachment.kind;
      } else if (removeAttachment && oldAttachmentId) {
        updatePayload.attachmentId = deleteField();
        updatePayload.attachmentName = deleteField();
        updatePayload.attachmentKind = deleteField();
      }

      batch.update(doc(db, 'results', resultId), updatePayload);
      await batch.commit();

      if ((attachment || removeAttachment) && oldAttachmentId) {
        attachmentCacheRef.current.delete(oldAttachmentId);
        await deleteDoc(doc(db, 'attachments', oldAttachmentId)).catch(() => null);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `results/${resultId}`);
    }
  }

  async function handleDeleteResult(result: SemesterResult) {
    if (!user || !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'results', result.id));
      if (result.attachmentId) {
        attachmentCacheRef.current.delete(result.attachmentId);
        await deleteDoc(doc(db, 'attachments', result.attachmentId)).catch(() => null);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `results/${result.id}`);
    }
  }

  async function handlePublishResultSheet(
    input: { title: string; semester: SemesterName; department: string },
    attachment: DraftAttachment,
  ) {
    if (!user || !isAdmin) return;
    const sheetId = generateSafeId('sheet');
    const attachmentId = generateSafeId('att');
    const safeFileName = clampText(attachment.fileName, FIELD_LIMITS.attachmentName.max);
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'attachments', attachmentId), {
        authorId: user.uid,
        fileName: safeFileName,
        mimeType: attachment.mimeType,
        kind: attachment.kind,
        sizeBytes: Math.min(FIELD_LIMITS.attachmentMaxBytes, Math.max(1, attachment.sizeBytes)),
        dataUrl: attachment.dataUrl,
        visibility: 'campus',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'resultSheets', sheetId), {
        authorId: user.uid,
        title: clampText(input.title, FIELD_LIMITS.sheetTitle.max),
        semester: input.semester,
        department: clampText(input.department, FIELD_LIMITS.department.max),
        attachmentId,
        attachmentName: safeFileName,
        attachmentKind: attachment.kind,
        visibility: 'campus',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `resultSheets/${sheetId}`);
    }
  }

  async function handleDeleteResultSheet(sheet: ResultSheet) {
    if (!user || !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'resultSheets', sheet.id));
      attachmentCacheRef.current.delete(sheet.attachmentId);
      await deleteDoc(doc(db, 'attachments', sheet.attachmentId)).catch(() => null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `resultSheets/${sheet.id}`);
    }
  }

  async function handleSavePrincipal(
    updated: Pick<PrincipalProfile, 'name' | 'designation' | 'qualification' | 'photoUrl' | 'message'>,
  ) {
    if (!user || !isAdmin) return;
    const principalRef = doc(db, 'collegeInfo', 'principal');
    const cleanPayload = {
      name: clampText(updated.name, FIELD_LIMITS.principalName.max),
      designation: clampText(updated.designation, FIELD_LIMITS.principalDesignation.max),
      qualification: clampText(updated.qualification, FIELD_LIMITS.principalQualification.max),
      photoUrl: clampText(updated.photoUrl, FIELD_LIMITS.principalPhotoUrl.max),
      message: clampText(updated.message, FIELD_LIMITS.principalMessage.max),
    };
    try {
      if (livePrincipal) {
        await updateDoc(principalRef, {
          ...cleanPayload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(principalRef, {
          authorId: user.uid,
          ...cleanPayload,
          visibility: 'campus',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(
        error,
        livePrincipal ? OperationType.UPDATE : OperationType.CREATE,
        'collegeInfo/principal',
      );
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f8fa] text-slate-900">
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        profile={profile}
        authLoading={authLoading}
        isAdmin={isAdmin}
        onSignIn={() => void handleSignIn()}
        onOpenProfile={() => setShowProfileModal(true)}
      />

      <PWAInstallBanner />

      {authNotice && (
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="bg-amber-50 border border-amber-200 text-amber-900 text-sm rounded-lg px-4 py-3 flex items-center justify-between gap-4">
            <span>{authNotice}</span>
            <button
              type="button"
              onClick={() => setAuthNotice('')}
              className="text-xs font-medium underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full min-w-0 mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-7">
        {activeTab === 'home' && (
          <HomeView
            routine={routine}
            notices={notices}
            hasLiveRoutine={liveRoutine.length > 0}
            principal={principal}
            isSignedIn={isSignedIn}
            isAdmin={isAdmin}
            profile={profile}
            importingStarter={importingStarter}
            officialRoutine={liveOfficialRoutine}
            onAddSlot={handleAddRoutineSlot}
            onUpdateSlot={handleUpdateRoutineSlot}
            onDeleteSlot={handleDeleteRoutineSlot}
            onImportStarter={handleImportStarterRoutine}
            onFetchAttachment={handleFetchAttachment}
            onSaveOfficialRoutine={handleSaveOfficialRoutine}
            onDeleteOfficialRoutine={handleDeleteOfficialRoutine}
            onOpenAttachment={(attId, title) => void handleOpenAttachment(attId, title)}
            onEditPrincipal={() => setShowPrincipalModal(true)}
            onSignIn={() => void handleSignIn()}
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'routine' && (
          <ClassRoutineView
            routine={routine}
            hasLiveRoutine={liveRoutine.length > 0}
            isAdmin={isAdmin}
            importingStarter={importingStarter}
            officialRoutine={liveOfficialRoutine}
            onAddSlot={handleAddRoutineSlot}
            onUpdateSlot={handleUpdateRoutineSlot}
            onDeleteSlot={handleDeleteRoutineSlot}
            onImportStarter={handleImportStarterRoutine}
            onFetchAttachment={handleFetchAttachment}
            onSaveOfficialRoutine={handleSaveOfficialRoutine}
            onDeleteOfficialRoutine={handleDeleteOfficialRoutine}
            onOpenAttachment={(attId, title) => void handleOpenAttachment(attId, title)}
          />
        )}

        {activeTab === 'notice' && (
          <NoticeBoardView
            notices={notices}
            isAdmin={isAdmin}
            onCreateNotice={handleCreateNotice}
            onUpdateNotice={handleUpdateNotice}
            onTogglePin={handleTogglePinNotice}
            onDeleteNotice={handleDeleteNotice}
            onOpenAttachment={(attId, title) => void handleOpenAttachment(attId, title)}
          />
        )}

        {activeTab === 'teachers' && (
          <TeachersView
            teachers={teachers}
            isAdmin={isAdmin}
            onAddTeacher={handleAddTeacher}
            onDeleteTeacher={handleDeleteTeacher}
          />
        )}

        {activeTab === 'results' && (
          <ResultsView
            results={results}
            resultSheets={liveResultSheets}
            isAdmin={isAdmin}
            onPublishResult={handlePublishResult}
            onUpdateResult={handleUpdateResult}
            onDeleteResult={handleDeleteResult}
            onPublishResultSheet={handlePublishResultSheet}
            onDeleteResultSheet={handleDeleteResultSheet}
            onOpenAttachment={(attId, title) => void handleOpenAttachment(attId, title)}
          />
        )}

        {activeTab === 'library' && (
          <LibraryView
            books={libraryBooks}
            isAdmin={isAdmin}
            isPreviewMode={isLibraryPreviewMode}
            onCreateBook={handleCreateLibraryBook}
            onUpdateBook={handleUpdateLibraryBook}
            onDeleteBook={handleDeleteLibraryBook}
          />
        )}

        {activeTab === 'magazine' && (
          <MagazineView
            articles={articles}
            reviewArticles={reviewQueueArticles}
            mySubmissions={mySubmissions}
            currentUid={user?.uid ?? null}
            currentUserName={profile?.displayName || user?.displayName || ''}
            isAdmin={isAdmin}
            onCreateArticle={handleCreateArticle}
            onUpdateArticle={handleUpdateArticle}
            onApproveArticle={handleApproveArticle}
            onDismissArticle={handleDismissArticle}
            onToggleFeature={handleToggleFeatureArticle}
            onDeleteArticle={handleDeleteArticle}
            onOpenAttachment={(attId, title) => void handleOpenAttachment(attId, title)}
            onSignIn={() => void handleSignIn()}
          />
        )}
        {activeTab === 'more' && (
          <MoreView
            teachersCount={teachers.length}
            magazineCount={articles.length}
            libraryCount={libraryBooks.length}
            pendingReviewCount={reviewQueueArticles.filter((a) => (a.status ?? 'pending') === 'pending').length}
            isSignedIn={isSignedIn}
            isAdmin={isAdmin}
            profile={profile}
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSignIn={() => void handleSignIn()}
            onOpenProfile={() => setShowProfileModal(true)}
            onEditPrincipal={() => setShowPrincipalModal(true)}
            onOpenAdminPanel={() => setShowAdminPanel(true)}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-10 sm:mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 text-center sm:text-left">
          <p>Narsingdi Science College — Home, Routine, Notice, Teachers, Results, Library &amp; Magazine</p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <button type="button" onClick={() => setActiveTab('home')} className="hover:text-slate-900">
              Home
            </button>
            <button type="button" onClick={() => setActiveTab('routine')} className="hover:text-slate-900">
              Class Routine
            </button>
            <button type="button" onClick={() => setActiveTab('notice')} className="hover:text-slate-900">
              Notice
            </button>
            <button type="button" onClick={() => setActiveTab('teachers')} className="hover:text-slate-900">
              Teachers
            </button>
            <button type="button" onClick={() => setActiveTab('results')} className="hover:text-slate-900">
              Results
            </button>
            <button type="button" onClick={() => setActiveTab('library')} className="hover:text-slate-900">
              Library
            </button>
            <button type="button" onClick={() => setActiveTab('magazine')} className="hover:text-slate-900">
              Magazine
            </button>
          </div>
        </div>
        <div className="bg-[#0f1e36] border-t border-[#1e3354] pb-[76px] md:pb-0">
          <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-7 sm:py-8 flex justify-center">
            <div className="w-full sm:w-auto flex items-center justify-between gap-3 sm:gap-7 px-3.5 sm:px-8 py-4 sm:py-5 rounded-2xl bg-gradient-to-b from-white to-slate-50 border border-slate-200 border-t-[3px] border-t-[#1d4ed8] shadow-xl">
              <div className="min-w-0 text-left">
                <p className="text-[11px] font-semibold tracking-wider text-slate-500">
                  Designed &amp; Developed by
                </p>
                <div className="mt-1 flex items-center gap-1.5 sm:gap-2.5 font-display text-[15px] sm:text-2xl font-bold text-[#0f1e36] tracking-tight leading-tight whitespace-nowrap">
                  <span>Zerror IT</span>
                  <span aria-hidden="true" className="h-3.5 sm:h-5 w-px bg-slate-300 shrink-0" />
                  <span>MD. Yeasin</span>
                </div>
                <div aria-hidden="true" className="my-2 h-px w-16 bg-slate-200" />
                <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-snug whitespace-nowrap">
                  NSCian • Batch 2024–25
                </p>
              </div>

              <div className="shrink-0 pl-2.5 sm:pl-6 border-l border-slate-200 flex items-center justify-center">
                <DeveloperCat />
              </div>
            </div>
          </div>
        </div>
      </footer>

      <OfflineBanner />
      <ScrollToTopButton />

      {showProfileModal && profile && (
        <ProfileModal
          profile={profile}
          isAdmin={isAdmin}
          onOpenAdminPanel={() => setShowAdminPanel(true)}
          onSave={handleSaveProfile}
          onSignOut={handleSignOut}
          onClose={() => setShowProfileModal(false)}
        />
      )}

      {showAdminPanel && isAdmin && (
        <AdminPanelModal
          notices={notices}
          results={results}
          articles={articles}
          libraryBooks={libraryBooks}
          onCreateNotice={handleCreateNotice}
          onUpdateNotice={handleUpdateNotice}
          onDeleteNotice={handleDeleteNotice}
          onPublishResult={handlePublishResult}
          onUpdateResult={handleUpdateResult}
          onDeleteResult={handleDeleteResult}
          onCreateArticle={handleCreateArticle}
          onUpdateArticle={handleUpdateArticle}
          onDeleteArticle={handleDeleteArticle}
          onCreateBook={handleCreateLibraryBook}
          onUpdateBook={handleUpdateLibraryBook}
          onDeleteBook={handleDeleteLibraryBook}
          onClose={() => setShowAdminPanel(false)}
        />
      )}

      {showPrincipalModal && isAdmin && (
        <PrincipalEditModal
          principal={principal}
          onSave={handleSavePrincipal}
          onClose={() => setShowPrincipalModal(false)}
        />
      )}

      {viewerState.open && (
        <AttachmentViewerModal
          title={viewerState.title}
          attachment={viewerState.attachment}
          loading={viewerState.loading}
          error={viewerState.error}
          onClose={() =>
            setViewerState({ open: false, title: '', attachment: null, loading: false, error: '' })
          }
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CampusPortal />
    </ErrorBoundary>
  );
}
