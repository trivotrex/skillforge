const { createClient } = require('@supabase/supabase-js');

const url = 'https://tcahgsqthimjpqwiyjan.supabase.co';
const secretKey = 'sb_secret_DpmlbYD1p3500nw3yMohaQ_8G0vxila';

const admin = createClient(url, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function seed() {
  console.log('Seeding initial campus data to live Supabase...');

  const studentUsers = [
    {
      email: 'adrian@campus.ac.id',
      password: 'password123',
      fullName: 'Adrian Pratama',
      major: 'Computer Science / Informatics',
      cohort_year: 2024,
      skills: ['Next.js', 'TypeScript', 'Tailwind CSS', 'PostgreSQL / Supabase', 'UI/UX Design'],
      bio: 'Junior CS student passionate about full-stack web applications and developer tools. Former hackathon finalist.',
      portfolio: 'https://github.com/adrian-pratama',
    },
    {
      email: 'nadia@campus.ac.id',
      password: 'password123',
      fullName: 'Nadia Salsabila',
      major: 'Visual Communication Design (DKV)',
      cohort_year: 2023,
      skills: ['Figma', 'UI/UX Design', 'Graphic Design (Photoshop/Illustrator)', 'Video Editing (Premiere/After Effects)'],
      bio: 'Senior design student specializing in brand identity, user interface design systems, and multimedia motion graphics.',
      portfolio: 'https://behance.net/nadiasalsa',
    },
    {
      email: 'kevin@campus.ac.id',
      password: 'password123',
      fullName: 'Kevin Jonathan',
      major: 'Management & Business',
      cohort_year: 2024,
      skills: ['Financial Modeling', 'Public Relations & Sponsorship', 'Project Management (Agile/Scrum)', 'Social Media & Marketing'],
      bio: 'Business student with experience raising over Rp 50M in corporate sponsorships for university national events.',
      portfolio: 'https://linkedin.com/in/kevin-jonathan',
    },
    {
      email: 'fikri@campus.ac.id',
      password: 'password123',
      fullName: 'Fikri Haikal',
      major: 'Electrical Engineering',
      cohort_year: 2023,
      skills: ['Embedded Systems (C/C++, Arduino)', 'Python', 'Computer Vision (OpenCV)', 'Machine Learning / AI'],
      bio: 'Robotics enthusiast focusing on sensor fusion, ROS, and autonomous UAV navigation systems.',
      portfolio: 'https://github.com/fikri-robotics',
    },
  ];

  const userIds = {};

  for (const u of studentUsers) {
    // Check if user already exists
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
      major: u.major,
      cohort_year: u.cohort_year,
      skill_tags: u.skills,
      bio: u.bio,
      portfolio_url: u.portfolio,
    });

    if (profileErr) {
      console.error('Error upserting profile for ' + u.email + ':', profileErr);
    } else {
      console.log('Profile provisioned: ' + u.fullName + ' (' + u.email + ')');
    }
  }

  // Create Projects
  const projectsData = [
    {
      creatorEmail: 'adrian@campus.ac.id',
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
      creatorEmail: 'fikri@campus.ac.id',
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
      creatorEmail: 'kevin@campus.ac.id',
      title: 'Dies Natalis 2026: Campus Music & Art Festival',
      description:
        'The biggest annual campus cultural fest featuring 12 indie artists, art exhibitions, and culinary bazaars expecting 6,000+ attendees. We are recruiting committee leads for ticketing systems, visual design branding, and corporate sponsorship outreach.',
      category: 'Campus Event',
      status: 'Open',
      roles: [
        {
          role_title: 'Head of Sponsorship & Partnerships',
          required_skills: ['Public Relations & Sponsorship', 'Financial Modeling'],
          status: 'Open',
        },
        {
          role_title: 'Creative Art Director & Brand Designer',
          required_skills: ['Graphic Design (Photoshop/Illustrator)', 'Figma', 'Social Media & Marketing'],
          status: 'Open',
        },
        {
          role_title: 'Event Operations & Logistics Officer',
          required_skills: ['Event Logistics & Operations', 'Project Management (Agile/Scrum)'],
          status: 'Open',
        },
      ],
    },
  ];

  for (const p of projectsData) {
    const creatorId = userIds[p.creatorEmail];
    if (!creatorId) continue;

    // Check if project title exists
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
          title: p.title,
          description: p.description,
          category: p.category,
          status: p.status,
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

  console.log('Seeding completed successfully!');
}

seed().catch(console.error);
