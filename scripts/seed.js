const { createClient } = require('@supabase/supabase-js');

const url = 'https://tcahgsqthimjpqwiyjan.supabase.co';
const secretKey = 'sb_secret_DpmlbYD1p3500nw3yMohaQ_8G0vxila';

const admin = createClient(url, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const PRESEEDED_UNIVERSITIES = [
  {
    id: 'univ-ui',
    name: 'Universitas Indonesia',
    short_name: 'UI',
    domains: ['ui.ac.id', 'mhs.ui.ac.id', 'alumni.ui.ac.id'],
    city: 'Depok, Jawa Barat',
    badge_color: 'bg-yellow-500 text-yellow-950 border-yellow-600',
  },
  {
    id: 'univ-itb',
    name: 'Institut Teknologi Bandung',
    short_name: 'ITB',
    domains: ['itb.ac.id', 'mahasiswa.itb.ac.id'],
    city: 'Bandung, Jawa Barat',
    badge_color: 'bg-sky-600 text-white border-sky-700',
  },
  {
    id: 'univ-ugm',
    name: 'Universitas Gadjah Mada',
    short_name: 'UGM',
    domains: ['ugm.ac.id', 'mail.ugm.ac.id'],
    city: 'Yogyakarta, D.I. Yogyakarta',
    badge_color: 'bg-amber-700 text-white border-amber-800',
  },
  {
    id: 'univ-binus',
    name: 'Bina Nusantara University',
    short_name: 'BINUS',
    domains: ['binus.ac.id', 'binus.edu'],
    city: 'Jakarta Barat, DKI Jakarta',
    badge_color: 'bg-orange-500 text-white border-orange-600',
  },
  {
    id: 'univ-ub',
    name: 'Universitas Brawijaya',
    short_name: 'UB',
    domains: ['ub.ac.id', 'student.ub.ac.id'],
    city: 'Malang, Jawa Timur',
    badge_color: 'bg-indigo-700 text-white border-indigo-800',
  },
  {
    id: 'univ-its',
    name: 'Institut Teknologi Sepuluh Nopember',
    short_name: 'ITS',
    domains: ['its.ac.id', 'student.its.ac.id'],
    city: 'Surabaya, Jawa Timur',
    badge_color: 'bg-blue-600 text-white border-blue-700',
  },
  {
    id: 'univ-unpad',
    name: 'Universitas Padjadjaran',
    short_name: 'UNPAD',
    domains: ['unpad.ac.id', 'mail.unpad.ac.id'],
    city: 'Sumedang, Jawa Barat',
    badge_color: 'bg-yellow-600 text-white border-yellow-700',
  },
  {
    id: 'univ-unair',
    name: 'Universitas Airlangga',
    short_name: 'UNAIR',
    domains: ['unair.ac.id', 'alumni.unair.ac.id'],
    city: 'Surabaya, Jawa Timur',
    badge_color: 'bg-amber-600 text-white border-amber-700',
  },
  {
    id: 'univ-telkom',
    name: 'Telkom University',
    short_name: 'Tel-U',
    domains: ['telkomuniversity.ac.id', 'student.telkomuniversity.ac.id'],
    city: 'Bandung, Jawa Barat',
    badge_color: 'bg-red-600 text-white border-red-700',
  },
  {
    id: 'univ-campus',
    name: 'National Campus Network (Demo & Sandbox)',
    short_name: 'Campus',
    domains: ['campus.ac.id', 'skillforge.edu'],
    city: 'Indonesia',
    badge_color: 'bg-emerald-600 text-white border-emerald-700',
  },
];

async function seed() {
  console.log('Seeding university data and multi-campus profiles to live Supabase...');

  // 1. Seed Universities
  for (const univ of PRESEEDED_UNIVERSITIES) {
    const { error: univErr } = await admin.from('universities').upsert({
      id: univ.id,
      name: univ.name,
      short_name: univ.short_name,
      domains: univ.domains,
      city: univ.city,
      badge_color: univ.badge_color,
    });
    if (univErr) {
      console.warn('Note on universities table upsert:', univErr.message);
    } else {
      console.log(`University seeded: ${univ.name} (${univ.short_name})`);
    }
  }

  // 2. Student Users
  const studentUsers = [
    {
      email: 'adrian@ui.ac.id',
      password: 'password123',
      fullName: 'Adrian Pratama',
      univId: 'univ-ui',
      major: 'Computer Science / Informatics',
      cohort_year: 2024,
      skills: ['Next.js', 'TypeScript', 'Tailwind CSS', 'PostgreSQL / Supabase', 'UI/UX Design'],
      bio: 'Junior CS student passionate about full-stack web applications and developer tools. Former hackathon finalist.',
      portfolio: 'https://github.com/adrian-pratama',
      whatsapp: '6281234567890',
      telegram: '@adrianpratama',
      linkedin: 'https://linkedin.com/in/adrian-pratama',
    },
    {
      email: 'nadia@itb.ac.id',
      password: 'password123',
      fullName: 'Nadia Salsabila',
      univId: 'univ-itb',
      major: 'Visual Communication Design (DKV)',
      cohort_year: 2023,
      skills: ['Figma', 'UI/UX Design', 'Graphic Design (Photoshop/Illustrator)', 'Video Editing (Premiere/After Effects)'],
      bio: 'Senior design student specializing in brand identity, user interface design systems, and multimedia motion graphics.',
      portfolio: 'https://behance.net/nadiasalsa',
      whatsapp: '6281398765432',
      telegram: '@nadiasalsa',
      linkedin: 'https://linkedin.com/in/nadia-salsabila',
    },
    {
      email: 'kevin@binus.ac.id',
      password: 'password123',
      fullName: 'Kevin Jonathan',
      univId: 'univ-binus',
      major: 'Management & Business',
      cohort_year: 2024,
      skills: ['Financial Modeling & Budgeting', 'Public Relations & Sponsorship', 'Project Management (Agile/Scrum)', 'Social Media Management (TikTok, IG)'],
      bio: 'Business student with experience raising over Rp 50M in corporate sponsorships for university national events.',
      portfolio: 'https://linkedin.com/in/kevin-jonathan',
      whatsapp: '6281122334455',
      telegram: '@kevinj',
      linkedin: 'https://linkedin.com/in/kevin-jonathan',
    },
    {
      email: 'fikri@ugm.ac.id',
      password: 'password123',
      fullName: 'Fikri Haikal',
      univId: 'univ-ugm',
      major: 'Electrical Engineering',
      cohort_year: 2023,
      skills: ['Embedded Systems (C/C++, Arduino)', 'Python', 'Computer Vision (OpenCV)', 'Machine Learning / AI'],
      bio: 'Robotics enthusiast focusing on sensor fusion, ROS, and autonomous UAV navigation systems.',
      portfolio: 'https://github.com/fikri-robotics',
      whatsapp: '6281765432100',
      telegram: '@fikrirobotics',
      linkedin: 'https://linkedin.com/in/fikri-haikal',
    },
    {
      email: 'sarah@student.ub.ac.id',
      password: 'password123',
      fullName: 'Sarah Wijaya',
      univId: 'univ-ub',
      major: 'Information Systems',
      cohort_year: 2025,
      skills: ['Figma', 'UI/UX Design', 'Wireframing & Prototyping', 'React', 'Content Writing & Copywriting'],
      bio: 'Passionate sophomore designing user-centric web & mobile experiences. Actively looking for hackathon workmates!',
      portfolio: 'https://dribbble.com/sarahwijaya',
      whatsapp: '6281512345678',
      telegram: '@sarahwijaya',
      linkedin: 'https://linkedin.com/in/sarah-wijaya',
    },
  ];

  const userIds = {};

  for (const u of studentUsers) {
    const { data: existingUsers } = await admin.auth.admin.listUsers();
    let userRecord = existingUsers?.users?.find((eu) => eu.email === u.email);

    if (!userRecord) {
      const { data: newUser, error: createErr } = await admin.auth.admin.createUser({
        email: u.email,
        password: u.password,
        email_confirm: true,
        user_metadata: { full_name: u.fullName },
      });
      if (createErr) {
        console.error('Error creating user ' + u.email + ':', createErr);
        continue;
      }
      userRecord = newUser.user;
    }

    userIds[u.email] = userRecord.id;

    // Upsert Profile
    const { error: profileErr } = await admin.from('profiles').upsert({
      id: userRecord.id,
      full_name: u.fullName,
      college_email: u.email,
      university_id: u.univId,
      major: u.major,
      cohort_year: u.cohort_year,
      skill_tags: u.skills,
      bio: u.bio,
      portfolio_url: u.portfolio,
      whatsapp_number: u.whatsapp,
      telegram_handle: u.telegram,
      linkedin_url: u.linkedin,
      is_available_for_workmates: true,
    });

    if (profileErr) {
      console.warn('Profile upsert note for ' + u.email + ':', profileErr.message);
    } else {
      console.log('Profile provisioned: ' + u.fullName + ' (' + u.email + ')');
    }
  }

  // 3. Projects
  const projectsData = [
    {
      creatorEmail: 'adrian@ui.ac.id',
      univId: 'univ-ui',
      is_cross_campus: false,
      title: 'GDSC Campus Solution: Food Rescue App',
      description:
        'We are building a real-time web & mobile platform connecting campus canteens and catering events with local student food banks to eliminate surplus food waste on campus. We need frontend coders and UX designers to build the V1 prototype ahead of the submission deadline.',
      category: 'Club/UKM',
      status: 'Open',
      roles: [
        {
          role_title: 'Lead Frontend Developer',
          required_skills: ['Next.js', 'TypeScript', 'Tailwind CSS'],
          status: 'Open',
        },
        {
          role_title: 'UI/UX Product Designer',
          required_skills: ['Figma', 'UI/UX Design'],
          status: 'Open',
        },
        {
          role_title: 'Backend & Database Engineer',
          required_skills: ['Node.js', 'PostgreSQL / Supabase'],
          status: 'Filled',
        },
      ],
    },
    {
      creatorEmail: 'fikri@ugm.ac.id',
      univId: 'univ-ugm',
      is_cross_campus: true,
      title: 'Autonomous Obstacle-Avoiding UAV Quadcopter',
      description:
        'Representing our university in the Kontes Robot Terbang Indonesia (KRTI) 2026. The project focuses on real-time computer vision detection of ground markers and obstacle avoidance algorithms using lightweight onboard companion computers.',
      category: 'Student Project',
      status: 'Open',
      roles: [
        {
          role_title: 'Computer Vision Engineer',
          required_skills: ['Python', 'Computer Vision (OpenCV)', 'Machine Learning / AI'],
          status: 'Open',
        },
        {
          role_title: 'Firmware & Flight Controller Hacker',
          required_skills: ['Embedded Systems (C/C++, Arduino)'],
          status: 'Open',
        },
      ],
    },
    {
      creatorEmail: 'sarah@student.ub.ac.id',
      univId: 'univ-ub',
      is_cross_campus: true,
      title: 'National Inter-University FinTech Hackathon 2026',
      description:
        'Assembling an elite cross-campus team to compete in the National FinTech Innovation Challenge. We need a strong frontend developer and a pitching/finance lead. Open to all universities!',
      category: 'Student Project',
      status: 'Open',
      roles: [
        {
          role_title: 'Frontend Hacker & Smart Contract UI',
          required_skills: ['React', 'TypeScript', 'Tailwind CSS'],
          status: 'Open',
        },
        {
          role_title: 'Pitch Lead & Financial Modeler',
          required_skills: ['Pitch Deck & Presentation', 'Financial Modeling & Budgeting'],
          status: 'Open',
        },
      ],
    },
  ];

  for (const p of projectsData) {
    const creatorId = userIds[p.creatorEmail];
    if (!creatorId) continue;

    const { data: existingProj } = await admin
      .from('organizations_or_projects')
      .select('id')
      .eq('title', p.title)
      .maybeSingle();

    let projectId = existingProj?.id;

    if (!projectId) {
      const { data: createdProj, error: projErr } = await admin
        .from('organizations_or_projects')
        .insert({
          creator_id: creatorId,
          university_id: p.univId,
          title: p.title,
          description: p.description,
          category: p.category,
          status: p.status,
          is_cross_campus: p.is_cross_campus,
        })
        .select()
        .single();

      if (projErr) {
        console.error('Error creating project:', projErr);
        continue;
      }
      projectId = createdProj.id;
      console.log('Project created: ' + p.title);
    }

    // Insert Roles
    for (const r of p.roles) {
      const { data: existingRole } = await admin
        .from('roles_needed')
        .select('id')
        .eq('project_id', projectId)
        .eq('role_title', r.role_title)
        .maybeSingle();

      if (!existingRole) {
        const { error: roleErr } = await admin.from('roles_needed').insert({
          project_id: projectId,
          role_title: r.role_title,
          required_skills: r.required_skills,
          status: r.status,
        });
        if (roleErr) console.error('Error creating role:', roleErr);
      }
    }
  }

  console.log('Seeding finished successfully!');
}

seed().catch(console.error);
