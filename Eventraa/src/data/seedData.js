import { hashPassword } from '../utils/auth.js';

export const DEMO_CREDENTIALS = {
  Student: [
    { email: 'aarav.sharma@campus.edu', password: 'Student@123', label: 'Aarav Sharma (Active)' },
    { email: 'sneha.rao@campus.edu', password: 'Student@123', label: 'Sneha Rao (Active)' },
    { email: 'rohan.v@campus.edu', password: 'Student@123', label: 'Rohan Verma (Suspended)' }
  ],
  Organizer: [
    { email: 'priya.patel@campus.edu', password: 'Organizer@123', label: 'Priya Patel (Tech Club)' },
    { email: 'kabir.m@campus.edu', password: 'Organizer@123', label: 'Kabir Mehta (Cultural Sec.)' }
  ],
  Admin: [
    { email: 'dean.events@campus.edu', password: 'Admin@123', label: 'ADMIN' }
  ]
};

export const INITIAL_USERS = [
  {
    id: 'usr_student_1',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@campus.edu',
    passwordHash: hashPassword('Student@123', 'seed_std_1'),
    rollNo: '22CS1045',
    role: 'Student',
    department: 'Computer Science & Engineering',
    status: 'Active',
    avatar: 'AS'
  },
  {
    id: 'usr_student_2',
    name: 'Sneha Rao',
    email: 'sneha.rao@campus.edu',
    passwordHash: hashPassword('Student@123', 'seed_std_2'),
    rollNo: '23EC2018',
    role: 'Student',
    department: 'Electronics & Communication',
    status: 'Active',
    avatar: 'SR'
  },
  {
    id: 'usr_student_3',
    name: 'Rohan Verma',
    email: 'rohan.v@campus.edu',
    passwordHash: hashPassword('Student@123', 'seed_std_3'),
    rollNo: '22ME3012',
    role: 'Student',
    department: 'Mechanical Engineering',
    status: 'Suspended',
    avatar: 'RV'
  },
  {
    id: 'usr_org_1',
    name: 'Priya Patel',
    email: 'priya.patel@campus.edu',
    passwordHash: hashPassword('Organizer@123', 'seed_org_1'),
    club: 'Tech & Coding Club Lead',
    role: 'Organizer',
    department: 'CSE / Innovation Cell',
    status: 'Active',
    avatar: 'PP'
  },
  {
    id: 'usr_org_2',
    name: 'Kabir Mehta',
    email: 'kabir.m@campus.edu',
    passwordHash: hashPassword('Organizer@123', 'seed_org_2'),
    club: 'Cultural & Arts Secretary',
    role: 'Organizer',
    department: 'Student Affairs',
    status: 'Active',
    avatar: 'KM'
  },
  {
    id: 'usr_admin_1',
    name: 'ADMIN',
    email: 'dean.events@campus.edu',
    passwordHash: hashPassword('Admin@123', 'seed_adm_1'),
    title: 'System Administrator',
    role: 'Admin',
    department: 'Administration',
    status: 'Active',
    avatar: 'AD'
  }
];

export const INITIAL_CATEGORIES = [
  { id: 'cat_tech', name: 'Technical', color: 'indigo', description: 'Hackathons, coding challenges, robotics & tech expos' },
  { id: 'cat_cult', name: 'Cultural', color: 'purple', description: 'Music fest, battle of bands, dance, theater & art' },
  { id: 'cat_work', name: 'Workshop', color: 'emerald', description: 'Hands-on bootcamps, masterclasses & labs' },
  { id: 'cat_sport', name: 'Sports', color: 'amber', description: 'Inter-department tournaments, athletics & matches' },
  { id: 'cat_sem', name: 'Seminar', color: 'blue', description: 'Guest lectures, panels & academic symposiums' },
];

export const INITIAL_EVENTS = [
  {
    id: 'evt_1',
    title: 'HackNova 2026: 24-Hour National Hackathon',
    category: 'Technical',
    date: '2026-11-28',
    startTime: '09:00 AM',
    endTime: '09:00 AM (Next Day)',
    venue: 'APJ Abdul Kalam Auditorium & Main Labs',
    capacity: 120,
    registeredCount: 88,
    organizerId: 'usr_org_1',
    organizerName: 'Priya Patel (Coding Club Lead)',
    description: 'The premier national hackathon at campus! 24 hours of non-stop innovation tackling real-world problems in AI, Web3, and HealthTech. Food, swags, and a prize pool of ₹1,00,000.',
    status: 'Approved',
    fee: 150,
    tags: ['Hackathon', 'AI', 'Coding']
  },
  {
    id: 'evt_2',
    title: 'Dhwani 2026: Inter-College Battle of Bands',
    category: 'Cultural',
    date: '2026-12-02',
    startTime: '05:30 PM',
    endTime: '10:00 PM',
    venue: 'Campus Open Air Amphitheatre',
    capacity: 350,
    registeredCount: 290,
    organizerId: 'usr_org_2',
    organizerName: 'Kabir Mehta (Cultural Secretary)',
    description: 'The loud, electrifying musical extravaganza! Top 10 college rock, fusion, and indie bands face off on the grand stage with celebrity judges and food stalls.',
    status: 'Approved',
    fee: 100,
    tags: ['Music', 'Concert', 'Bands']
  },
  {
    id: 'evt_3',
    title: 'Modern Cloud Architecture & Docker/K8s Workshop',
    category: 'Workshop',
    date: '2026-11-26',
    startTime: '10:00 AM',
    endTime: '02:00 PM',
    venue: 'CS Advanced Computing Lab 304',
    capacity: 50,
    registeredCount: 48,
    organizerId: 'usr_org_1',
    organizerName: 'Priya Patel (Coding Club Lead)',
    description: 'A deeply hands-on workshop guiding students through containerization, Kubernetes pods, Helm charts, and continuous deployment on Google Cloud.',
    status: 'Approved',
    fee: 250,
    tags: ['DevOps', 'Cloud', 'Kubernetes']
  },
  {
    id: 'evt_4',
    title: 'Inter-Department Badminton League (Men & Women)',
    category: 'Sports',
    date: '2026-11-30',
    startTime: '04:00 PM',
    endTime: '08:30 PM',
    venue: 'Indoor Sports Complex, Court 1 & 2',
    capacity: 64,
    registeredCount: 52,
    organizerId: 'usr_org_2',
    organizerName: 'Kabir Mehta (Sports Council)',
    description: 'Knockout badminton tournament across Singles and Doubles categories. Yonex tournament-grade shuttlecocks provided. Medals & trophies for finalists.',
    status: 'Approved',
    fee: 50,
    tags: ['Tournament', 'Badminton', 'Sports']
  },
  {
    id: 'evt_5',
    title: 'Quantum Frontiers & Responsible AI Symposium',
    category: 'Seminar',
    date: '2026-12-05',
    startTime: '02:00 PM',
    endTime: '05:00 PM',
    venue: 'Sir C.V. Raman Seminar Hall',
    capacity: 180,
    registeredCount: 140,
    organizerId: 'usr_org_1',
    organizerName: 'Priya Patel (Tech Club)',
    description: 'Distinguished lecture series featuring guest scientists from IISc & industry researchers discussing practical quantum algorithms and ethics of foundation models.',
    status: 'Approved',
    fee: 0,
    tags: ['Quantum', 'Research', 'AI Ethics']
  },
  {
    id: 'evt_6',
    title: 'RoboWars 2026: 15kg Combat Bot Championship',
    category: 'Technical',
    date: '2026-12-10',
    startTime: '11:00 AM',
    endTime: '06:00 PM',
    venue: 'Mechanical Quadrangle Steel Arena',
    capacity: 100,
    registeredCount: 0,
    organizerId: 'usr_org_1',
    organizerName: 'Priya Patel (Robotics Wing)',
    description: 'High-octane metal clashes! Custom wired and wireless 15kg combat bots fight in an armored hazard arena with flippers, spinners, and wedges.',
    status: 'Pending',
    fee: 200,
    tags: ['Robotics', 'Combat', 'Hardware']
  },
  {
    id: 'evt_7',
    title: 'RhythmScape: Western & Classical Solo Dance Contest',
    category: 'Cultural',
    date: '2026-12-12',
    startTime: '03:00 PM',
    endTime: '07:30 PM',
    venue: 'Main Auditorium Stage',
    capacity: 200,
    registeredCount: 0,
    organizerId: 'usr_org_2',
    organizerName: 'Kabir Mehta (Dance Society)',
    description: 'Solo competitive dance showdown across Classical, Contemporary, and Hip-hop. Professional choreographers judging stage presence, technique, and musicality.',
    status: 'Pending',
    fee: 100,
    tags: ['Dance', 'Competition', 'Solo']
  }
];

export const INITIAL_REGISTRATIONS = [
  {
    id: 'reg_101',
    eventId: 'evt_1',
    userId: 'usr_student_1',
    ticketCode: 'EVT-TECH-48921',
    registeredAt: '2026-11-20T10:30:00Z',
    status: 'Confirmed'
  },
  {
    id: 'reg_102',
    eventId: 'evt_3',
    userId: 'usr_student_1',
    ticketCode: 'EVT-WORK-91244',
    registeredAt: '2026-11-21T14:15:00Z',
    status: 'Confirmed'
  },
  {
    id: 'reg_103',
    eventId: 'evt_2',
    userId: 'usr_student_2',
    ticketCode: 'EVT-CULT-11082',
    registeredAt: '2026-11-22T09:00:00Z',
    status: 'Confirmed'
  },
  {
    id: 'reg_104',
    eventId: 'evt_1',
    userId: 'usr_student_2',
    ticketCode: 'EVT-TECH-50291',
    registeredAt: '2026-11-22T11:45:00Z',
    status: 'Confirmed'
  }
];

export const INITIAL_ATTENDANCE = [
  {
    id: 'att_1',
    eventId: 'evt_3',
    userId: 'usr_student_1',
    status: 'Present',
    markedAt: '2026-11-26T10:05:00Z'
  },
  {
    id: 'att_2',
    eventId: 'evt_1',
    userId: 'usr_student_1',
    status: 'Present',
    markedAt: '2026-11-28T09:15:00Z'
  },
  {
    id: 'att_3',
    eventId: 'evt_1',
    userId: 'usr_student_2',
    status: 'Absent',
    markedAt: '2026-11-28T09:30:00Z'
  }
];

export const INITIAL_FEEDBACK = [
  {
    id: 'fb_1',
    eventId: 'evt_3',
    userId: 'usr_student_1',
    userName: 'Aarav Sharma',
    rating: 5,
    comment: 'The live Kubernetes cluster deployment was super crisp! Got my test pods working in 30 minutes.',
    createdAt: '2026-11-26T14:30:00Z'
  },
  {
    id: 'fb_2',
    eventId: 'evt_1',
    userId: 'usr_student_2',
    userName: 'Sneha Rao',
    rating: 5,
    comment: 'High energy hackathon, mentorship rounds at 2 AM were really helpful for our project.',
    createdAt: '2026-11-29T10:00:00Z'
  }
];
