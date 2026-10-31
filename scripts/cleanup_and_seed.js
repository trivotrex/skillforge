const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://tcahgsqthimjpqwiyjan.supabase.co';
const supabaseSecretKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'sb_secret_DpmlbYD1p3500nw3yMohaQ_8G0vxila';

const admin = createClient(supabaseUrl, supabaseSecretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function run() {
  console.log('--- STARTING DATABASE CLEANUP & SEED AUDIT ---');

  // 1. DELETE TEST APPLICATIONS
  console.log('1. Cleaning test applications...');
  const { data: testApps, error: appErr } = await admin
    .from('applications')
    .select('id, message, role:roles_needed(role_title, project:organizations_or_projects(title))')
    .or('id.eq.faaa6466-4fbd-41b8-881e-a4599a6277f0,message.ilike.%TEST%');
  
  if (testApps && testApps.length > 0) {
    for (const app of testApps) {
      console.log(`Deleting test application: ${app.id}`);
      await admin.from('applications').delete().eq('id', app.id);
    }
  }

  // 2. DELETE TEST ROLES
  console.log('2. Cleaning test roles...');
  const { data: testRoles } = await admin
    .from('roles_needed')
    .select('id, role_title')
    .or('id.eq.7c4adbcf-de33-4642-93f0-266f8c71ac03,role_title.ilike.%TEST%');

  if (testRoles && testRoles.length > 0) {
    for (const r of testRoles) {
      console.log(`Deleting test role: ${r.id} (${r.role_title})`);
      await admin.from('roles_needed').delete().eq('id', r.id);
    }
  }

  // 3. DELETE TEST PROJECTS
  console.log('3. Cleaning test projects...');
  const { data: testProjects } = await admin
    .from('organizations_or_projects')
    .select('id, title')
    .or('id.eq.8d0164d2-ef10-40ef-846b-e30d4b75eace,title.ilike.%TEST%');

  if (testProjects && testProjects.length > 0) {
    for (const p of testProjects) {
      console.log(`Deleting test project: ${p.id} (${p.title})`);
      // Delete child roles & applications first
      const { data: childRoles } = await admin.from('roles_needed').select('id').eq('project_id', p.id);
      if (childRoles && childRoles.length > 0) {
        for (const cr of childRoles) {
          await admin.from('applications').delete().eq('role_id', cr.id);
          await admin.from('roles_needed').delete().eq('id', cr.id);
        }
      }
      await admin.from('organizations_or_projects').delete().eq('id', p.id);
    }
  }

  // 4. CLEAN UP GUERRILLA MAIL / DISPOSABLE PROFILES
  console.log('4. Cleaning disposable Guerrilla Mail profiles...');
  const { data: allUsers } = await admin.auth.admin.listUsers({ perPage: 100 });
  const disposableDomains = ['sharklasers.com', 'guerrillamail.com', 'guerrillamailblock.com', 'grr.la', 'guerrillamail.biz', 'guerrillamail.org', 'guerrillamail.de', 'spam4.me'];

  const testUserIds = [];
  if (allUsers?.users) {
    for (const u of allUsers.users) {
      const emailDomain = (u.email || '').split('@')[1] || '';
      if (disposableDomains.includes(emailDomain.toLowerCase())) {
        console.log(`Deleting disposable auth user: ${u.email} (${u.id})`);
        testUserIds.push(u.id);
        // Delete related DB records
        await admin.from('applications').delete().eq('applicant_id', u.id);
        await admin.from('profiles').delete().eq('id', u.id);
        await admin.auth.admin.deleteUser(u.id);
      }
    }
  }

  // Also check profiles table directly for disposable emails
  const { data: remainingProfiles } = await admin.from('profiles').select('id, college_email');
  if (remainingProfiles) {
    for (const p of remainingProfiles) {
      const domain = (p.college_email || '').split('@')[1] || '';
      if (disposableDomains.includes(domain.toLowerCase())) {
        console.log(`Deleting leftover disposable profile: ${p.college_email} (${p.id})`);
        await admin.from('applications').delete().eq('applicant_id', p.id);
        await admin.from('profiles').delete().eq('id', p.id);
        try { await admin.auth.admin.deleteUser(p.id); } catch (e) {}
      }
    }
  }

  // 5. FIX UNREALISTIC TALENT BIO IN PROFILES
  console.log('5. Auditing Nathaniel Bonafena profile bio...');
  const realisticBio = 'Informatics undergraduate & full-stack developer passionate about building campus-scale web platforms, student developer tools, and intuitive UI/UX design. Finalist in regional campus hackathons.';
  const { error: bioErr } = await admin
    .from('profiles')
    .update({
      bio: realisticBio,
      cohort_year: 2026,
      skill_tags: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'PostgreSQL / Supabase', 'UI/UX Design', 'Python'],
    })
    .ilike('college_email', '%nbonafena%');

  if (bioErr) console.error('Failed to update bio:', bioErr);
  else console.log('Successfully updated Nathaniel Bonafena bio to realistic college experience!');

  // 6. SEED 5 REALISTIC, HIGH-QUALITY CAMPUS PROFILES & PROJECTS IN CONSISTENT ENGLISH
  console.log('6. Seeding realistic student profiles & campus projects...');

  const seedStudents = [
    {
      email: 'adrian.pratama@ui.ac.id',
      password: 'CampusPassword2026!',
      fullName: 'Adrian Pratama',
      univId: 'univ-ui',
      faculty: 'Faculty of Computer Science',
      major: 'Computer Science',
      cohortYear: 2025,
      skills: ['Next.js', 'TypeScript', 'Tailwind CSS', 'PostgreSQL / Supabase', 'Node.js'],
      bio: 'Junior CS student passionate about full-stack web platforms and open-source campus tools. Experienced in building high-availability web apps.',
      portfolio: 'https://github.com/adrian-pratama',
      whatsapp: '6281234567890',
      telegram: '@adrianpratama',
      linkedin: 'https://linkedin.com/in/adrian-pratama'
    },
    {
      email: 'nadia.salsabila@itb.ac.id',
      password: 'CampusPassword2026!',
      fullName: 'Nadia Salsabila',
      univId: 'univ-itb',
      faculty: 'Faculty of Art and Design',
      major: 'Visual Communication Design',
      cohortYear: 2025,
      skills: ['Figma', 'UI/UX Design', 'Design Systems', 'Wireframing & Prototyping', 'User Research'],
      bio: 'Junior product designer focused on design systems, human-centered mobile interfaces, and accessible design.',
      portfolio: 'https://behance.net/nadiasalsa',
      whatsapp: '6281398765432',
      telegram: '@nadiasalsa',
      linkedin: 'https://linkedin.com/in/nadia-salsabila'
    },
    {
      email: 'kevin.jonathan@binus.ac.id',
      password: 'CampusPassword2026!',
      fullName: 'Kevin Jonathan',
      univId: 'univ-binus',
      faculty: 'School of Business Management',
      major: 'Business Management',
      cohortYear: 2024,
      skills: ['Project Management (Agile/Scrum)', 'Financial Modeling & Budgeting', 'Public Relations & Sponsorship', 'Pitch Deck & Presentation'],
      bio: 'Senior business student with track record managing multi-disciplinary teams and raising sponsorships for major campus festivals.',
      portfolio: 'https://linkedin.com/in/kevin-jonathan',
      whatsapp: '6281122334455',
      telegram: '@kevinj',
      linkedin: 'https://linkedin.com/in/kevin-jonathan'
    },
    {
      email: 'fikri.haikal@ugm.ac.id',
      password: 'CampusPassword2026!',
      fullName: 'Fikri Haikal',
      univId: 'univ-ugm',
      faculty: 'Faculty of Engineering',
      major: 'Electrical Engineering',
      cohortYear: 2024,
      skills: ['Python', 'Computer Vision (OpenCV)', 'Embedded Systems (C/C++, Arduino)', 'Machine Learning / AI', 'Robotics (ROS)'],
      bio: 'Robotics team lead specializing in embedded perception, computer vision algorithms, and flight controllers for autonomous UAVs.',
      portfolio: 'https://github.com/fikri-robotics',
      whatsapp: '6281898765432',
      telegram: '@fikri_ugm',
      linkedin: 'https://linkedin.com/in/fikri-haikal'
    },
    {
      email: 'sarah.wijaya@student.ub.ac.id',
      password: 'CampusPassword2026!',
      fullName: 'Sarah Wijaya',
      univId: 'univ-ub',
      faculty: 'Faculty of Computer Science',
      major: 'Information Systems',
      cohortYear: 2025,
      skills: ['React', 'Next.js', 'Figma', 'UI/UX Design', 'Content Writing & Copywriting'],
      bio: 'Information Systems sophomore designing and building user-centric campus applications. Active competitor in national hackathons.',
      portfolio: 'https://dribbble.com/sarahwijaya',
      whatsapp: '6281512345678',
      telegram: '@sarahwijaya',
      linkedin: 'https://linkedin.com/in/sarah-wijaya'
    }
  ];

  const studentUserMap = {};

  for (const s of seedStudents) {
    const { data: existingList } = await admin.auth.admin.listUsers({ perPage: 100 });
    let authUser = existingList?.users?.find(u => u.email === s.email);

    if (!authUser) {
      console.log(`Creating auth student: ${s.email}`);
      const { data: created, error: crErr } = await admin.auth.admin.createUser({
        email: s.email,
        password: s.password,
        email_confirm: true,
        user_metadata: { full_name: s.fullName }
      });
      if (crErr) console.error(`Error creating user ${s.email}:`, crErr);
      authUser = created?.user;
    }

    if (authUser) {
      studentUserMap[s.email] = authUser.id;
      // Upsert profile
      const { error: profErr } = await admin.from('profiles').upsert({
        id: authUser.id,
        full_name: s.fullName,
        college_email: s.email,
        university_id: s.univId,
        faculty: s.faculty,
        major: s.major,
        cohort_year: s.cohortYear,
        skill_tags: s.skills,
        bio: s.bio,
        portfolio_url: s.portfolio,
        whatsapp_number: s.whatsapp,
        telegram_handle: s.telegram,
        linkedin_url: s.linkedin,
        is_available_for_workmates: true,
      });
      if (profErr) console.error(`Error saving profile for ${s.fullName}:`, profErr);
    }
  }

  // 7. SEED 5 DIVERSE CAMPUS PROJECTS WITH ROLES
  const seedProjects = [
    {
      creatorEmail: 'adrian.pratama@ui.ac.id',
      univId: 'univ-ui',
      isCrossCampus: true,
      category: 'Student Project',
      status: 'Open',
      title: 'FoodRescue: Campus Food Surplus Redistribution Network',
      description: 'An open-source digital platform connecting university canteens, student organizations, and local dormitories to redistribute edible surplus food. Built with Next.js, real-time geolocation matching, and progressive web app capabilities.',
      roles: [
        {
          role_title: 'Lead Frontend Engineer',
          required_skills: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'],
          status: 'Open'
        },
        {
          role_title: 'UI/UX Product Designer',
          required_skills: ['Figma', 'UI/UX Design', 'Design Systems', 'Wireframing & Prototyping'],
          status: 'Open'
        },
        {
          role_title: 'Backend Systems Architect',
          required_skills: ['PostgreSQL / Supabase', 'Node.js', 'REST API Design'],
          status: 'Open'
        }
      ]
    },
    {
      creatorEmail: 'fikri.haikal@ugm.ac.id',
      univId: 'univ-ugm',
      isCrossCampus: true,
      category: 'Student Project',
      status: 'Open',
      title: 'Autonomous Obstacle-Avoiding UAV Quadcopter',
      description: 'Representing our university in the Kontes Robot Terbang Indonesia (KRTI) 2026. This project focuses on real-time computer vision obstacle avoidance algorithms running on lightweight companion computers with ROS2 telemetry integration.',
      roles: [
        {
          role_title: 'Computer Vision Engineer',
          required_skills: ['Python', 'Computer Vision (OpenCV)', 'Machine Learning / AI'],
          status: 'Open'
        },
        {
          role_title: 'Embedded Flight Firmware Engineer',
          required_skills: ['Embedded Systems (C/C++, Arduino)', 'Robotics (ROS)'],
          status: 'Open'
        }
      ]
    },
    {
      creatorEmail: 'kevin.jonathan@binus.ac.id',
      univId: 'univ-binus',
      isCrossCampus: false,
      category: 'Campus Event',
      status: 'Open',
      title: 'Dies Natalis 2026: Campus Music & Creative Arts Festival',
      description: 'The largest annual campus cultural festival featuring 12 university bands, student art showcases, and creative workshops. Looking for student leaders to spearhead sponsor relations, stage art direction, and digital media production.',
      roles: [
        {
          role_title: 'Head of Sponsorship & Corporate Partnerships',
          required_skills: ['Public Relations & Sponsorship', 'Financial Modeling & Budgeting', 'Pitch Deck & Presentation'],
          status: 'Open'
        },
        {
          role_title: 'Creative Art Director & Brand Designer',
          required_skills: ['Graphic Design (Photoshop/Illustrator)', 'Figma', 'Brand Identity'],
          status: 'Open'
        }
      ]
    },
    {
      creatorEmail: 'sarah.wijaya@student.ub.ac.id',
      univId: 'univ-ub',
      isCrossCampus: true,
      category: 'Hackathon Team',
      status: 'Open',
      title: 'National Inter-University FinTech Innovation Hackathon 2026',
      description: 'Assembling an elite cross-campus team to build an AI-powered micro-budgeting and savings application for college students in the national FinTech Innovation Challenge.',
      roles: [
        {
          role_title: 'Frontend Hacker & Interactive UI',
          required_skills: ['React', 'TypeScript', 'Tailwind CSS'],
          status: 'Open'
        },
        {
          role_title: 'Pitch Lead & Financial Modeler',
          required_skills: ['Pitch Deck & Presentation', 'Financial Modeling & Budgeting'],
          status: 'Open'
        }
      ]
    },
    {
      creatorEmail: 'nadia.salsabila@itb.ac.id',
      univId: 'univ-itb',
      isCrossCampus: true,
      category: 'Club/UKM',
      status: 'Open',
      title: 'EcoCampus: IoT Waste Sorting & Campus Sustainability Analytics',
      description: 'A student-led green campus initiative deploying smart sensors on campus recycling bins to log real-time fill rates and gamify student recycling competitions across faculties.',
      roles: [
        {
          role_title: 'IoT Embedded Systems Specialist',
          required_skills: ['Embedded Systems (C/C++, Arduino)', 'Python'],
          status: 'Open'
        },
        {
          role_title: 'Full Stack Dashboard Engineer',
          required_skills: ['React', 'PostgreSQL / Supabase', 'Tailwind CSS'],
          status: 'Open'
        }
      ]
    }
  ];

  for (const proj of seedProjects) {
    const creatorId = studentUserMap[proj.creatorEmail];
    if (!creatorId) {
      console.warn(`Creator ID missing for ${proj.creatorEmail}, skipping project.`);
      continue;
    }

    // Check if project with this title already exists
    const { data: existingP } = await admin
      .from('organizations_or_projects')
      .select('id')
      .eq('title', proj.title)
      .maybeSingle();

    let projectId = existingP?.id;
    if (!projectId) {
      console.log(`Inserting project: ${proj.title}`);
      const { data: newP, error: pErr } = await admin
        .from('organizations_or_projects')
        .insert({
          creator_id: creatorId,
          university_id: proj.univId,
          is_cross_campus: proj.isCrossCampus,
          category: proj.category,
          status: proj.status,
          title: proj.title,
          description: proj.description,
        })
        .select()
        .single();

      if (pErr) {
        console.error(`Error inserting project ${proj.title}:`, pErr);
        continue;
      }
      projectId = newP.id;
    }

    // Seed roles
    for (const r of proj.roles) {
      const { data: existingR } = await admin
        .from('roles_needed')
        .select('id')
        .eq('project_id', projectId)
        .eq('role_title', r.role_title)
        .maybeSingle();

      if (!existingR) {
        console.log(`  - Adding role: ${r.role_title} (${r.status})`);
        await admin.from('roles_needed').insert({
          project_id: projectId,
          role_title: r.role_title,
          required_skills: r.required_skills,
          status: r.status,
        });
      }
    }
  }

  console.log('--- DATABASE CLEANUP & SEED COMPLETED SUCCESSFULLY! ---');
}

run().catch((err) => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
