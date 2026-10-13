import { Profile, Project, RoleNeeded, Application } from '@/types/database';

export const INITIAL_PROFILES: Profile[] = [
  {
    id: 'user-demo-1',
    full_name: 'Adrian Pratama',
    major: 'Computer Science / Informatics',
    cohort_year: 2024,
    skill_tags: ['Next.js', 'TypeScript', 'Tailwind CSS', 'PostgreSQL / Supabase', 'UI/UX Design'],
    bio: 'Junior CS student passionate about full-stack web applications and developer tools. Former hackathon finalist.',
    portfolio_url: 'https://github.com/adrian-pratama',
    created_at: '2026-02-10T10:00:00Z',
  },
  {
    id: 'user-demo-2',
    full_name: 'Nadia Salsabila',
    major: 'Visual Communication Design (DKV)',
    cohort_year: 2023,
    skill_tags: ['Figma', 'UI/UX Design', 'Graphic Design (Photoshop/Illustrator)', 'Video Editing (Premiere/After Effects)'],
    bio: 'Senior design student specializing in brand identity, user interface design systems, and multimedia motion graphics.',
    portfolio_url: 'https://behance.net/nadiasalsa',
    created_at: '2026-02-12T14:30:00Z',
  },
  {
    id: 'user-demo-3',
    full_name: 'Kevin Jonathan',
    major: 'Management & Business',
    cohort_year: 2024,
    skill_tags: ['Financial Modeling', 'Public Relations & Sponsorship', 'Project Management (Agile/Scrum)', 'Social Media & Marketing'],
    bio: 'Business student with experience raising over Rp 50M in corporate sponsorships for university national events.',
    portfolio_url: 'https://linkedin.com/in/kevin-jonathan',
    created_at: '2026-02-15T09:15:00Z',
  },
  {
    id: 'user-demo-4',
    full_name: 'Fikri Haikal',
    major: 'Electrical Engineering',
    cohort_year: 2023,
    skill_tags: ['Embedded Systems (C/C++, Arduino)', 'Python', 'Computer Vision (OpenCV)', 'Machine Learning / AI'],
    bio: 'Robotics enthusiast focusing on sensor fusion, ROS, and autonomous UAV navigation systems.',
    portfolio_url: 'https://github.com/fikri-robotics',
    created_at: '2026-02-16T11:45:00Z',
  },
];

export const INITIAL_PROJECTS: Project[] = [
  {
    id: 'proj-1',
    creator_id: 'user-demo-1',
    title: 'GDSC Campus Solution: Food Rescue App',
    description:
      'We are building a real-time web & mobile platform connecting campus canteens and catering events with local student food banks to eliminate surplus food waste on campus. We need frontend coders and UX designers to build the V1 prototype ahead of the submission deadline.',
    category: 'Club/UKM',
    status: 'Open',
    created_at: '2026-03-01T08:00:00Z',
    creator: INITIAL_PROFILES[0],
  },
  {
    id: 'proj-2',
    creator_id: 'user-demo-4',
    title: 'Autonomous Obstacle-Avoiding UAV Quadcopter',
    description:
      'Representing our university in the Kontes Robot Terbang Indonesia (KRTI) 2026. The project focuses on real-time computer vision detection of ground markers and obstacle avoidance algorithms using lightweight onboard companion computers.',
    category: 'Student Project',
    status: 'Open',
    created_at: '2026-03-02T10:30:00Z',
    creator: INITIAL_PROFILES[3],
  },
  {
    id: 'proj-3',
    creator_id: 'user-demo-3',
    title: 'Dies Natalis 2026: Campus Music & Art Festival',
    description:
      'The biggest annual campus cultural fest featuring 12 indie artists, art exhibitions, and culinary bazaars expecting 6,000+ attendees. We are recruiting committee leads for ticketing systems, visual design branding, and corporate sponsorship outreach.',
    category: 'Campus Event',
    status: 'Open',
    created_at: '2026-03-03T14:15:00Z',
    creator: INITIAL_PROFILES[2],
  },
  {
    id: 'proj-4',
    creator_id: 'user-demo-1',
    title: 'Peer-to-Peer Campus Marketplace & Book Exchange',
    description:
      'A secure platform for students to rent, sell, and swap textbook bundles, lab coats, and engineering calculators using campus identity verification.',
    category: 'Student Project',
    status: 'Open',
    created_at: '2026-03-04T16:00:00Z',
    creator: INITIAL_PROFILES[0],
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
    created_at: '2026-03-01T08:00:00Z',
  },
  {
    id: 'role-1-2',
    project_id: 'proj-1',
    role_title: 'UI/UX Product Designer',
    required_skills: ['Figma', 'UI/UX Design'],
    status: 'Open',
    created_at: '2026-03-01T08:00:00Z',
  },
  {
    id: 'role-1-3',
    project_id: 'proj-1',
    role_title: 'Backend & Database Engineer',
    required_skills: ['Node.js', 'PostgreSQL / Supabase'],
    status: 'Filled',
    created_at: '2026-03-01T08:00:00Z',
  },

  // Proj 2 roles
  {
    id: 'role-2-1',
    project_id: 'proj-2',
    role_title: 'Computer Vision Engineer',
    required_skills: ['Python', 'Computer Vision (OpenCV)', 'Machine Learning / AI'],
    status: 'Open',
    created_at: '2026-03-02T10:30:00Z',
  },
  {
    id: 'role-2-2',
    project_id: 'proj-2',
    role_title: 'Firmware & Flight Controller Hacker',
    required_skills: ['Embedded Systems (C/C++, Arduino)'],
    status: 'Open',
    created_at: '2026-03-02T10:30:00Z',
  },

  // Proj 3 roles
  {
    id: 'role-3-1',
    project_id: 'proj-3',
    role_title: 'Head of Sponsorship & Partnerships',
    required_skills: ['Public Relations & Sponsorship', 'Financial Modeling'],
    status: 'Open',
    created_at: '2026-03-03T14:15:00Z',
  },
  {
    id: 'role-3-2',
    project_id: 'proj-3',
    role_title: 'Creative Art Director & Brand Designer',
    required_skills: ['Graphic Design (Photoshop/Illustrator)', 'Figma', 'Social Media & Marketing'],
    status: 'Open',
    created_at: '2026-03-03T14:15:00Z',
  },
  {
    id: 'role-3-3',
    project_id: 'proj-3',
    role_title: 'Event Operations & Logistics Officer',
    required_skills: ['Event Logistics & Operations', 'Project Management (Agile/Scrum)'],
    status: 'Open',
    created_at: '2026-03-03T14:15:00Z',
  },

  // Proj 4 roles
  {
    id: 'role-4-1',
    project_id: 'proj-4',
    role_title: 'Full-Stack Web Developer',
    required_skills: ['React', 'Next.js', 'PostgreSQL / Supabase'],
    status: 'Open',
    created_at: '2026-03-04T16:00:00Z',
  },
  {
    id: 'role-4-2',
    project_id: 'proj-4',
    role_title: 'Growth & Campus Community Marketer',
    required_skills: ['Social Media & Marketing', 'Public Relations & Sponsorship'],
    status: 'Open',
    created_at: '2026-03-04T16:00:00Z',
  },
];

export const INITIAL_APPLICATIONS: Application[] = [
  {
    id: 'app-1',
    role_id: 'role-1-2',
    applicant_id: 'user-demo-2',
    message:
      'Hi Adrian! I saw the GDSC Food Rescue initiative and loved the concept. I have designed three design systems in Figma and would love to build intuitive mobile workflows for both canteen staff and student volunteers.',
    status: 'Pending',
    created_at: '2026-03-02T12:00:00Z',
  },
  {
    id: 'app-2',
    role_id: 'role-3-1',
    applicant_id: 'user-demo-3',
    message:
      'Hi committee! I served as sponsorship co-lead for the national business symposium last semester and have direct contact channels with banking and FMCG campus sponsors.',
    status: 'Accepted',
    created_at: '2026-03-04T09:30:00Z',
  },
  {
    id: 'app-3',
    role_id: 'role-2-1',
    applicant_id: 'user-demo-1',
    message:
      'Hey Fikri, I have been tinkering with OpenCV Python scripts for my autonomous robotics coursework and want to gain hands-on drone experience.',
    status: 'Pending',
    created_at: '2026-03-05T14:20:00Z',
  },
];
