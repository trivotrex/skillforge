import { Profile, Project, RoleNeeded, Application, Invitation } from '@/types/database';
import { PRESEEDED_UNIVERSITIES } from './universities';

export const INITIAL_PROFILES: Profile[] = [
  {
    id: 'user-demo-1',
    full_name: 'Adrian Pratama',
    college_email: 'adrian@ui.ac.id',
    university_id: 'univ-ui',
    university: PRESEEDED_UNIVERSITIES[0], // UI
    faculty: 'Faculty of Computer Science (Fasilkom)',
    major: 'Computer Science / Informatics',
    cohort_year: 2024,
    skill_tags: ['Next.js', 'TypeScript', 'Tailwind CSS', 'PostgreSQL / Supabase', 'UI/UX Design'],
    bio: 'Junior CS student passionate about full-stack web applications and developer tools. Former hackathon finalist.',
    portfolio_url: 'https://github.com/adrian-pratama',
    whatsapp_number: '6281234567890',
    telegram_handle: '@adrianpratama',
    linkedin_url: 'https://linkedin.com/in/adrian-pratama',
    github_url: 'https://github.com/adrian-pratama',
    is_available_for_workmates: true,
    created_at: '2026-02-10T10:00:00Z',
  },
  {
    id: 'user-demo-2',
    full_name: 'Nadia Salsabila',
    college_email: 'nadia@itb.ac.id',
    university_id: 'univ-itb',
    university: PRESEEDED_UNIVERSITIES[1], // ITB
    faculty: 'Faculty of Art and Design (FSRD)',
    major: 'Visual Communication Design (DKV)',
    cohort_year: 2023,
    skill_tags: ['Figma', 'UI/UX Design', 'Graphic Design (Photoshop/Illustrator)', 'Video Editing (Premiere/After Effects)'],
    bio: 'Senior design student specializing in brand identity, user interface design systems, and multimedia motion graphics.',
    portfolio_url: 'https://behance.net/nadiasalsa',
    whatsapp_number: '6281398765432',
    telegram_handle: '@nadiasalsa',
    linkedin_url: 'https://linkedin.com/in/nadia-salsabila',
    is_available_for_workmates: true,
    created_at: '2026-02-12T14:30:00Z',
  },
  {
    id: 'user-demo-3',
    full_name: 'Kevin Jonathan',
    college_email: 'kevin@binus.ac.id',
    university_id: 'univ-binus',
    university: PRESEEDED_UNIVERSITIES[3], // BINUS
    faculty: 'BINUS Business School',
    major: 'Management & Business',
    cohort_year: 2024,
    skill_tags: ['Financial Modeling & Budgeting', 'Public Relations & Sponsorship', 'Project Management (Agile/Scrum)', 'Social Media Management (TikTok, IG)'],
    bio: 'Business student with experience raising over Rp 50M in corporate sponsorships for university national events.',
    portfolio_url: 'https://linkedin.com/in/kevin-jonathan',
    whatsapp_number: '6281122334455',
    telegram_handle: '@kevinj',
    linkedin_url: 'https://linkedin.com/in/kevin-jonathan',
    is_available_for_workmates: true,
    created_at: '2026-02-15T09:15:00Z',
  },
  {
    id: 'user-demo-4',
    full_name: 'Fikri Haikal',
    college_email: 'fikri@ugm.ac.id',
    university_id: 'univ-ugm',
    university: PRESEEDED_UNIVERSITIES[2], // UGM
    faculty: 'Faculty of Engineering (FT)',
    major: 'Electrical Engineering',
    cohort_year: 2023,
    skill_tags: ['Embedded Systems (C/C++, Arduino)', 'Python', 'Computer Vision (OpenCV)', 'Machine Learning / AI'],
    bio: 'Robotics enthusiast focusing on sensor fusion, ROS, and autonomous UAV navigation systems.',
    portfolio_url: 'https://github.com/fikri-robotics',
    whatsapp_number: '6281765432100',
    telegram_handle: '@fikrirobotics',
    linkedin_url: 'https://linkedin.com/in/fikri-haikal',
    github_url: 'https://github.com/fikri-robotics',
    is_available_for_workmates: false,
    created_at: '2026-02-16T11:45:00Z',
  },
  {
    id: 'user-demo-5',
    full_name: 'Sarah Wijaya',
    college_email: 'sarah@student.ub.ac.id',
    university_id: 'univ-ub',
    university: PRESEEDED_UNIVERSITIES[4], // UB
    faculty: 'Faculty of Computer Science (FILKOM)',
    major: 'Information Systems',
    cohort_year: 2025,
    skill_tags: ['Figma', 'UI/UX Design', 'Wireframing & Prototyping', 'Content Writing & Copywriting', 'React'],
    bio: 'Passionate sophomore designing user-centric web & mobile experiences. Actively looking for hackathon workmates!',
    portfolio_url: 'https://dribbble.com/sarahwijaya',
    whatsapp_number: '6281512345678',
    telegram_handle: '@sarahwijaya',
    linkedin_url: 'https://linkedin.com/in/sarah-wijaya',
    is_available_for_workmates: true,
    created_at: '2026-02-18T10:00:00Z',
  },
];

export const INITIAL_PROJECTS: Project[] = [
  {
    id: 'proj-1',
    creator_id: 'user-demo-1',
    university_id: 'univ-ui',
    university: PRESEEDED_UNIVERSITIES[0],
    title: 'GDSC Campus Solution: Food Rescue App',
    description:
      'We are building a real-time web & mobile platform connecting campus canteens and catering events with local student food banks to eliminate surplus food waste on campus. We need frontend coders and UX designers to build the V1 prototype ahead of the submission deadline.',
    category: 'Club/UKM',
    status: 'Open',
    is_cross_campus: false,
    created_at: '2026-03-01T08:00:00Z',
    creator: INITIAL_PROFILES[0],
  },
  {
    id: 'proj-2',
    creator_id: 'user-demo-4',
    university_id: 'univ-ugm',
    university: PRESEEDED_UNIVERSITIES[2],
    title: 'Autonomous Obstacle-Avoiding UAV Quadcopter',
    description:
      'Representing our university in the Kontes Robot Terbang Indonesia (KRTI) 2026. The project focuses on real-time computer vision detection of ground markers and obstacle avoidance algorithms using lightweight onboard companion computers.',
    category: 'Hackathon Team',
    status: 'Open',
    is_cross_campus: true,
    created_at: '2026-03-02T10:30:00Z',
    creator: INITIAL_PROFILES[3],
  },
  {
    id: 'proj-3',
    creator_id: 'user-demo-3',
    university_id: 'univ-binus',
    university: PRESEEDED_UNIVERSITIES[3],
    title: 'Dies Natalis 2026: Campus Music & Art Festival',
    description:
      'The biggest annual campus cultural fest featuring 12 indie artists, art exhibitions, and culinary bazaars expecting 6,000+ attendees. We are recruiting committee leads for ticketing systems, visual design branding, and corporate sponsorship outreach.',
    category: 'Campus Event',
    status: 'Open',
    is_cross_campus: false,
    created_at: '2026-03-03T14:15:00Z',
    creator: INITIAL_PROFILES[2],
  },
  {
    id: 'proj-4',
    creator_id: 'user-demo-1',
    university_id: 'univ-ui',
    university: PRESEEDED_UNIVERSITIES[0],
    title: 'Peer-to-Peer Campus Marketplace & Book Exchange',
    description:
      'A secure platform for students to rent, sell, and swap textbook bundles, lab coats, and engineering calculators using campus identity verification.',
    category: 'Student Project',
    status: 'Open',
    is_cross_campus: false,
    created_at: '2026-03-04T16:00:00Z',
    creator: INITIAL_PROFILES[0],
  },
  {
    id: 'proj-5',
    creator_id: 'user-demo-5',
    university_id: 'univ-ub',
    university: PRESEEDED_UNIVERSITIES[4],
    title: 'National Inter-University FinTech Hackathon 2026',
    description:
      'Assembling an elite cross-campus team to compete in the National FinTech Innovation Challenge. We need a strong frontend developer and a pitching/finance lead. Open to all universities!',
    category: 'Hackathon Team',
    status: 'Open',
    is_cross_campus: true,
    created_at: '2026-03-05T09:00:00Z',
    creator: INITIAL_PROFILES[4],
  },
];

export const INITIAL_ROLES: RoleNeeded[] = [
  // Proj 1 roles
  {
    id: 'role-1-1',
    project_id: 'proj-1',
    role_title: 'Lead Frontend Developer',
    required_skills: ['Next.js', 'TypeScript', 'Tailwind CSS'],
    status: 'Open',
    created_at: '2026-03-01T08:05:00Z',
  },
  {
    id: 'role-1-2',
    project_id: 'proj-1',
    role_title: 'UI/UX Product Designer',
    required_skills: ['Figma', 'UI/UX Design'],
    status: 'Open',
    created_at: '2026-03-01T08:05:00Z',
  },
  {
    id: 'role-1-3',
    project_id: 'proj-1',
    role_title: 'Backend & Database Engineer',
    required_skills: ['Node.js', 'PostgreSQL / Supabase'],
    status: 'Filled',
    created_at: '2026-03-01T08:05:00Z',
  },
  // Proj 2 roles
  {
    id: 'role-2-1',
    project_id: 'proj-2',
    role_title: 'Computer Vision Engineer',
    required_skills: ['Python', 'Computer Vision (OpenCV)', 'Machine Learning / AI'],
    status: 'Open',
    created_at: '2026-03-02T10:35:00Z',
  },
  {
    id: 'role-2-2',
    project_id: 'proj-2',
    role_title: 'Firmware & Flight Controller Hacker',
    required_skills: ['Embedded Systems (C/C++, Arduino)'],
    status: 'Open',
    created_at: '2026-03-02T10:35:00Z',
  },
  // Proj 3 roles
  {
    id: 'role-3-1',
    project_id: 'proj-3',
    role_title: 'Head of Sponsorship & Partnerships',
    required_skills: ['Public Relations & Sponsorship', 'Financial Modeling & Budgeting'],
    status: 'Open',
    created_at: '2026-03-03T14:20:00Z',
  },
  {
    id: 'role-3-2',
    project_id: 'proj-3',
    role_title: 'Creative Art Director & Brand Designer',
    required_skills: ['Graphic Design (Photoshop/Illustrator)', 'Figma'],
    status: 'Open',
    created_at: '2026-03-03T14:20:00Z',
  },
  // Proj 4 roles
  {
    id: 'role-4-1',
    project_id: 'proj-4',
    role_title: 'Full Stack React Engineer',
    required_skills: ['React', 'Next.js', 'PostgreSQL / Supabase'],
    status: 'Open',
    created_at: '2026-03-04T16:05:00Z',
  },
  // Proj 5 roles (Inter-University Hackathon)
  {
    id: 'role-5-1',
    project_id: 'proj-5',
    role_title: 'Frontend Hacker & Smart Contract UI',
    required_skills: ['React', 'TypeScript', 'Tailwind CSS'],
    status: 'Open',
    created_at: '2026-03-05T09:05:00Z',
  },
  {
    id: 'role-5-2',
    project_id: 'proj-5',
    role_title: 'Pitch Lead & Financial Modeler',
    required_skills: ['Pitch Deck & Presentation', 'Financial Modeling & Budgeting'],
    status: 'Open',
    created_at: '2026-03-05T09:05:00Z',
  },
];

export const INITIAL_APPLICATIONS: Application[] = [
  {
    id: 'app-1',
    role_id: 'role-1-2',
    applicant_id: 'user-demo-2', // Nadia applying for UI/UX Product Designer
    message:
      'Hi Adrian! I am a senior design student at ITB with extensive Figma and design system experience. I would love to collaborate on the food rescue app wireframes.',
    status: 'Accepted',
    created_at: '2026-03-02T16:00:00Z',
  },
  {
    id: 'role-app-2',
    role_id: 'role-3-1',
    applicant_id: 'user-demo-3', // Kevin
    message:
      'I previously led corporate sponsorship for national events, securing multi-tier funding packages. Excited to lead this team!',
    status: 'Pending',
    created_at: '2026-03-04T11:00:00Z',
  },
];

export const INITIAL_INVITATIONS: Invitation[] = [
  {
    id: 'inv-1',
    project_id: 'proj-5',
    role_id: 'role-5-1',
    candidate_id: 'user-demo-1',
    inviter_id: 'user-demo-5',
    custom_message:
      'Hey Adrian! Saw your Next.js and frontend work. We are competing in the National FinTech Hackathon and would love to have you as our lead hacker!',
    status: 'Pending',
    created_at: '2026-03-05T10:00:00Z',
    project: INITIAL_PROJECTS[4],
    role: INITIAL_ROLES[8],
    candidate: INITIAL_PROFILES[0],
    inviter: INITIAL_PROFILES[4],
  },
];
