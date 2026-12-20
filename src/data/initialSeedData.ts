import type {
  MagazineCategory,
  NoticeCategory,
  ResultStatus,
  SemesterName,
  SubjectGrade,
} from '../types/campus';

/**
 * One-time initial records migrated into Firestore on first Admin sign-in.
 * Never rendered directly from frontend code — all Notice, Result, and Magazine
 * entries displayed to students come live from Firestore.
 */
export const INITIAL_NOTICE_RECORDS: Array<{
  id: string;
  authorName: string;
  title: string;
  category: NoticeCategory;
  body: string;
  pinned: boolean;
  displayDate: string;
}> = [
  {
    id: 'nsc-notice-exam-routine',
    authorName: 'Office of the Principal, NSC',
    title: 'Final Term & Pre-Test Examination Routine Published',
    category: 'Examinations',
    body: 'The examination routine and room seating plan for Narsingdi Science College are now finalized. Students must bring their college ID card and admit slip 20 minutes before the start of each exam.',
    pinned: true,
    displayDate: '2026-12-14',
  },
  {
    id: 'nsc-notice-lab-notebook',
    authorName: 'Academic Coordination Desk',
    title: 'Practical Lab Notebook Verification Schedule',
    category: 'Academics',
    body: 'Physics, Chemistry, Biology, and ICT practical notebooks must be signed by the respective department lecturers before December 24 in Science Building Labs 1–3.',
    pinned: false,
    displayDate: '2026-12-13',
  },
  {
    id: 'nsc-notice-library-bus',
    authorName: 'College Administration',
    title: 'Updated College Library & Bus Service Timings',
    category: 'Administration',
    body: 'The Central Reading Hall will remain open until 17:30 during exam preparation week. Morning college transport departs from Narsingdi town points at 08:00.',
    pinned: false,
    displayDate: '2026-12-11',
  },
  {
    id: 'nsc-notice-magazine-call',
    authorName: 'NSC Editorial & Science Club',
    title: 'Call for Articles: Annual Narsingdi Science College Magazine',
    category: 'Clubs',
    body: 'Students are invited to submit science essays, campus stories, and poems directly in the Magazine section before December 30 for inclusion in the Winter Print Issue.',
    pinned: false,
    displayDate: '2026-12-10',
  },
];

export const INITIAL_RESULT_RECORDS: Array<{
  id: string;
  rollNumber: string;
  studentName: string;
  department: string;
  semester: SemesterName;
  gpa: number;
  status: ResultStatus;
  subjects: SubjectGrade[];
}> = [
  {
    id: 'nsc-res-s1-101',
    rollNumber: 'NSC-2026-101',
    studentName: 'Mehedi Hasan',
    department: 'Science Division',
    semester: 'Semester 1',
    gpa: 4.88,
    status: 'Passed',
    subjects: [
      { code: 'PHY 101', title: 'Mechanics, Waves & Optics', marks: 86, grade: 'A+', gp: 5.0 },
      { code: 'MAT 105', title: 'Differential Calculus & Vectors', marks: 82, grade: 'A+', gp: 5.0 },
      { code: 'CHE 104', title: 'Organic & Analytical Chemistry', marks: 78, grade: 'A', gp: 4.5 },
      { code: 'ICT 202', title: 'Programming & Digital Logic', marks: 91, grade: 'A+', gp: 5.0 },
    ],
  },
  {
    id: 'nsc-res-s2-101',
    rollNumber: 'NSC-2026-101',
    studentName: 'Mehedi Hasan',
    department: 'Science Division',
    semester: 'Semester 2',
    gpa: 4.94,
    status: 'Passed',
    subjects: [
      { code: 'PHY 102', title: 'Electricity & Magnetism', marks: 88, grade: 'A+', gp: 5.0 },
      { code: 'MAT 106', title: 'Integral Calculus & Matrices', marks: 85, grade: 'A+', gp: 5.0 },
      { code: 'BIO 103', title: 'Cell Biology & Genetics', marks: 79, grade: 'A', gp: 4.75 },
      { code: 'ENG 102', title: 'Academic English & Composition', marks: 84, grade: 'A+', gp: 5.0 },
    ],
  },
  {
    id: 'nsc-res-s3-204',
    rollNumber: 'NSC-2025-204',
    studentName: 'Sadia Afrin',
    department: 'Science Division',
    semester: 'Semester 3',
    gpa: 4.75,
    status: 'Passed',
    subjects: [
      { code: 'PHY 201', title: 'Thermodynamics & Statistical Physics', marks: 81, grade: 'A+', gp: 5.0 },
      { code: 'CHE 202', title: 'Physical Chemistry & Kinetics', marks: 76, grade: 'A', gp: 4.5 },
      { code: 'MAT 203', title: 'Ordinary Differential Equations', marks: 80, grade: 'A+', gp: 5.0 },
      { code: 'ICT 205', title: 'Database Management Systems', marks: 77, grade: 'A', gp: 4.5 },
    ],
  },
  {
    id: 'nsc-res-s4-312',
    rollNumber: 'NSC-2024-312',
    studentName: 'Tariqul Islam',
    department: 'Science Division',
    semester: 'Semester 4',
    gpa: 4.63,
    status: 'Passed',
    subjects: [
      { code: 'PHY 204', title: 'Modern Physics & Quantum Intro', marks: 78, grade: 'A', gp: 4.5 },
      { code: 'MAT 206', title: 'Linear Algebra & Optimization', marks: 83, grade: 'A+', gp: 5.0 },
      { code: 'BIO 204', title: 'Plant Physiology & Ecology', marks: 74, grade: 'A', gp: 4.25 },
      { code: 'ICT 208', title: 'Structured C & Web Fundamentals', marks: 81, grade: 'A+', gp: 5.0 },
    ],
  },
];

export const INITIAL_MAGAZINE_RECORDS: Array<{
  id: string;
  authorName: string;
  title: string;
  subtitle: string;
  category: MagazineCategory;
  issue: string;
  readTime: string;
  featured: boolean;
  displayDate: string;
  imageUrl: string;
  body: string;
}> = [
  {
    id: 'nsc-mag-innovation-lab',
    authorName: 'Rafiqul Islam · Science Club',
    title: 'Inside Our Student Innovation Lab: Building Low-Cost Weather Sensors',
    subtitle: 'How a group of Narsingdi Science College students calibrated microcontroller weather stations for campus rooftops.',
    category: 'Science & Tech',
    issue: 'Winter Issue · Vol. 12',
    readTime: '4 min read',
    featured: true,
    displayDate: '2026-12-12',
    imageUrl: '/assets/images/event_tech_symposium_1797320929986.jpg',
    body: `Every Tuesday afternoon after regular lectures end, the second-floor electronics bench inside the Narsingdi Science College Innovation Lab hums with soldering irons, oscilloscopes, and lively debate.\n\nThis semester, a five-student team set out to design an affordable microclimate logger capable of measuring ambient temperature, humidity, and barometric shifts across the campus courtyard. Using off-the-shelf sensors and careful breadboard calibration, the group compared their live readings against regional meteorological logs.\n\nThe project began as a curiosity during an ICT practical session and quickly evolved into an interdisciplinary collaboration between Physics and Chemistry students. By documenting every schematic openly for junior batches, the team hopes next year's science fair will feature an entire network of student-built environmental monitors.`,
  },
  {
    id: 'nsc-mag-cultural-evening',
    authorName: 'Tasnim Tabassum · Literary Society',
    title: 'Lanterns in the Courtyard: Reflections from Our Winter Cultural Evening',
    subtitle: 'Poetry, acoustic strings, and parliamentary debates brought every batch together under the twilight sky.',
    category: 'Campus Life',
    issue: 'Winter Issue · Vol. 12',
    readTime: '3 min read',
    featured: false,
    displayDate: '2026-12-08',
    imageUrl: '/assets/images/event_cultural_fest_1797320931093.jpg',
    body: `By five in the evening, the stone steps of the Narsingdi Science College courtyard had transformed into an open-air amphitheater. Strings of warm amber bulbs stretched between the academic blocks as students settled in with notebooks and hot tea.\n\nThe evening opened with the finals of the Inter-Batch Parliamentary Debate, followed by original Bangla and English poetry recitations and an acoustic set from the college music collective. For many first-year students, it was their first time sharing the stage in front of the entire college.\n\nEvents like these remind us that scientific inquiry thrives alongside art, literature, and community.`,
  },
  {
    id: 'nsc-mag-deep-reading',
    authorName: 'Dr. Kamrul Hasan · Faculty Column',
    title: 'The Art of Deep Reading in an Age of Instant Summaries',
    subtitle: 'Why spending an uninterrupted hour in the Central Reading Hall still transforms how we master mathematics and science.',
    category: 'Opinion',
    issue: 'Winter Issue · Vol. 12',
    readTime: '5 min read',
    featured: false,
    displayDate: '2026-12-04',
    imageUrl: '/assets/images/campus_library_study_1797320930997.jpg',
    body: `Walk into the Central Reading Hall at nine in the morning and you will notice something rare: unhurried focus. Long oak tables, open problem notebooks, and the quiet turning of textbook pages create an atmosphere that no phone screen can replicate.\n\nIn mathematics and physics especially, true understanding rarely comes from skimming solved answers. It emerges when you sit with a difficult proof for twenty minutes, test edge cases on scratch paper, and discover why a theorem holds.\n\nAs final examinations approach, consider setting aside one device-free hour each day in the library. Your future self—and your curiosity—will thank you.`,
  },
];

export const INITIAL_LIBRARY_BOOKS: Array<{
  id: string;
  title: string;
  author: string;
  category: string;
  coverUrl: string;
  pdfUrl: string;
  isDemo: boolean;
}> = [
  {
    id: 'nsc-book-physics',
    title: 'HSC Physics — Demo Book',
    author: 'Department of Physics, NSC (Sample)',
    category: 'Physics',
    coverUrl: '',
    pdfUrl: '',
    isDemo: true,
  },
  {
    id: 'nsc-book-chemistry',
    title: 'HSC Chemistry — Demo Book',
    author: 'Department of Chemistry, NSC (Sample)',
    category: 'Chemistry',
    coverUrl: '',
    pdfUrl: '',
    isDemo: true,
  },
  {
    id: 'nsc-book-mathematics',
    title: 'HSC Mathematics — Demo Book',
    author: 'Department of Mathematics, NSC (Sample)',
    category: 'Mathematics',
    coverUrl: '',
    pdfUrl: '',
    isDemo: true,
  },
  {
    id: 'nsc-book-biology',
    title: 'HSC Biology — Demo Book',
    author: 'Department of Biology, NSC (Sample)',
    category: 'Biology',
    coverUrl: '',
    pdfUrl: '',
    isDemo: true,
  },
  {
    id: 'nsc-book-english',
    title: 'HSC English — Demo Book',
    author: 'Department of English, NSC (Sample)',
    category: 'English',
    coverUrl: '',
    pdfUrl: '',
    isDemo: true,
  },
];

