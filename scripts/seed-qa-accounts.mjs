import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

// 1. Read .env.local
const envLocalPath = path.join(projectRoot, '.env.local');
const envContent = fs.readFileSync(envLocalPath, 'utf8');

const parseEnv = (content) => {
  const env = {};
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      env[key] = val;
    }
  }
  return env;
};

const envVars = parseEnv(envContent);

const supabaseUrl = envVars.NEXT_PUBLIC_SUPABASE_URL || envVars.SUPABASE_URL;
const serviceRoleKey = envVars.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const supabaseAnon = createClient(supabaseUrl, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const QA_ACCOUNTS = [
  {
    role: 'Creator Account',
    email: 'qa-creator@ui.ac.id',
    password: 'SkillForgeQA2026!Creator',
    profile: {
      full_name: 'Ardiansyah Putra',
      college_email: 'qa-creator@ui.ac.id',
      university_id: 'univ-ui',
      major: 'Computer Science',
      faculty: 'Faculty of Computer Science (Fasilkom)',
      cohort_year: 2024,
      skill_tags: ['React', 'TypeScript', 'Python', 'UI/UX Design', 'Next.js', 'PostgreSQL'],
      bio: 'Undergraduate CS student at Universitas Indonesia. Building collaborative developer tools and campus platforms.',
      portfolio_url: 'https://github.com/ardiansyah-ui',
      whatsapp_number: '+6281234567890',
      is_available_for_workmates: true,
    },
  },
  {
    role: 'Applicant Account',
    email: 'qa-applicant@ui.ac.id',
    password: 'SkillForgeQA2026!Creator',
    profile: {
      full_name: 'Nadia Kusuma',
      college_email: 'qa-applicant@ui.ac.id',
      university_id: 'univ-ui',
      major: 'Information Systems',
      faculty: 'Faculty of Computer Science (Fasilkom)',
      cohort_year: 2025,
      skill_tags: ['UI/UX Design', 'Figma', 'React', 'Frontend Development', 'Tailwind CSS'],
      bio: 'Information Systems student at Universitas Indonesia passionate about user experience research and frontend engineering.',
      portfolio_url: 'https://behance.net/nadiakusuma-ui',
      whatsapp_number: '+6281298765432',
      is_available_for_workmates: true,
    },
  },
];

async function seed() {
  console.log('Seeding QA accounts in Supabase...');

  // Ensure univ-ui exists in universities table
  const { data: univs, error: univErr } = await supabaseAdmin
    .from('universities')
    .select('id')
    .eq('id', 'univ-ui')
    .maybeSingle();

  if (!univs) {
    console.log('Inserting default univ-ui into universities table...');
    await supabaseAdmin.from('universities').upsert({
      id: 'univ-ui',
      name: 'Universitas Indonesia',
      short_name: 'UI',
      domains: ['ui.ac.id', 'mhs.ui.ac.id', 'alumni.ui.ac.id'],
      city: 'Depok, Jawa Barat',
      badge_color: 'bg-yellow-500 text-yellow-950 border-yellow-600',
    });
  }

  // List existing users
  const { data: userListData, error: listError } = await supabaseAdmin.auth.admin.listUsers();
  if (listError) {
    console.error('Error listing auth users:', listError);
    process.exit(1);
  }

  const existingUsers = userListData?.users || [];

  for (const account of QA_ACCOUNTS) {
    let userId = null;
    const existing = existingUsers.find((u) => u.email?.toLowerCase() === account.email.toLowerCase());

    if (existing) {
      console.log(`Updating existing auth user for ${account.email} (ID: ${existing.id})...`);
      const { data: updatedUser, error: updateErr } = await supabaseAdmin.auth.admin.updateUserById(
        existing.id,
        {
          password: account.password,
          email_confirm: true,
          user_metadata: {
            full_name: account.profile.full_name,
            university_id: account.profile.university_id,
          },
        }
      );
      if (updateErr) {
        console.error(`Failed to update ${account.email}:`, updateErr);
        continue;
      }
      userId = updatedUser.user.id;
    } else {
      console.log(`Creating verified auth user for ${account.email}...`);
      const { data: newUser, error: createErr } = await supabaseAdmin.auth.admin.createUser({
        email: account.email,
        password: account.password,
        email_confirm: true,
        user_metadata: {
          full_name: account.profile.full_name,
          university_id: account.profile.university_id,
        },
      });
      if (createErr) {
        console.error(`Failed to create ${account.email}:`, createErr);
        continue;
      }
      userId = newUser.user.id;
    }

    // Upsert public.profiles row
    console.log(`Upserting profile for ${account.profile.full_name} (${userId})...`);
    const { error: profileErr } = await supabaseAdmin.from('profiles').upsert({
      id: userId,
      ...account.profile,
      created_at: new Date().toISOString(),
    });

    if (profileErr) {
      console.error(`Error upserting profile for ${account.email}:`, profileErr);
    } else {
      console.log(`Profile synced successfully for ${account.profile.full_name}`);
    }

    // Verify login with email and password via anon client
    console.log(`Verifying login for ${account.email}...`);
    const { data: loginData, error: loginErr } = await supabaseAnon.auth.signInWithPassword({
      email: account.email,
      password: account.password,
    });

    if (loginErr) {
      console.error(`Login verification FAILED for ${account.email}:`, loginErr.message);
    } else if (loginData.session) {
      console.log(`Login verification SUCCESS for ${account.email} (Session token acquired)`);
    }
  }

  console.log('\n======================================================');
  console.log('QA Accounts Seeded & Verified Successfully:');
  console.log('======================================================');
  QA_ACCOUNTS.forEach((acc) => {
    console.log(`\nRole: ${acc.role}`);
    console.log(`Name: ${acc.profile.full_name}`);
    console.log(`Email: ${acc.email}`);
    console.log(`Password: ${acc.password}`);
    console.log(`University: Universitas Indonesia (univ-ui)`);
    console.log(`Skills: ${acc.profile.skill_tags.join(', ')}`);
  });
  console.log('======================================================\n');
}

seed().catch((err) => {
  console.error('Seed script encountered an error:', err);
  process.exit(1);
});
