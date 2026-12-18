import type {
  CompetitionMajorDivision,
  CompetitionMeta,
  Profile,
  ProjectCategory,
  ProjectWithRoles,
} from '@/types/database';
import { isProjectExpired, parseProjectDeadlineMs } from '@/lib/projectDeadline';

function makeCuratorProfile(
  id: string,
  organizer: string,
  isVerified: boolean
): Profile {
  return {
    id,
    full_name: organizer,
    major: 'Penyelenggara Kompetisi',
    cohort_year: 2026,
    skill_tags: [],
    bio: null,
    is_verified_committee: isVerified,
    committee_name: isVerified ? organizer : null,
  };
}

const DIVISION_KEYWORD_PRESETS: Record<CompetitionMajorDivision, readonly string[]> = {
  'IT & Tech': [
    'it',
    'imt',
    'isb',
    'informatika',
    'sistem informasi',
    'tech',
    'teknologi',
    'coding',
    'programming',
    'developer',
    'software',
  ],
  'Business & Management (IBM)': [
    'ibm',
    'business',
    'bisnis',
    'manajemen',
    'management',
    'entrepreneurship',
    'kewirausahaan',
    'startup',
    'akuntansi',
    'ekonomi',
  ],
  'Design & Creative (VCD)': [
    'vcd',
    'dkv',
    'desain',
    'design',
    'kreatif',
    'creative',
    'visual',
    'grafis',
    'poster',
  ],
  'Communication & Media': [
    'fikom',
    'komunikasi',
    'communication',
    'media',
    'konten',
    'content',
    'jurnalistik',
    'storytelling',
  ],
  'Research & Academic': [
    'riset',
    'research',
    'akademik',
    'ilmiah',
    'karya tulis',
    'lkti',
    'esai',
    'essay',
    'paper',
  ],
};

/**
 * Auto-enriches any competition with bilingual (ID + EN) searchable keywords
 * based on its major division, sub-track, fee, team size, proximity, and custom tags.
 * Use this helper for all existing and future curated posters so users can find
 * competitions effortlessly from any search term or acronym.
 */
export function buildCompetitionKeywords(params: {
  major_division: CompetitionMajorDivision;
  sub_track: string;
  registration_fee: string;
  team_capacity: string;
  location_label: string;
  near_uc?: boolean;
  trust_tier: 'verified' | 'community';
  extra: string[];
}): string[] {
  const tags = new Set<string>();
  const add = (val: string) => {
    const clean = val.trim().toLowerCase();
    if (clean) tags.add(clean);
  };

  for (const preset of DIVISION_KEYWORD_PRESETS[params.major_division]) {
    add(preset);
  }
  add(params.major_division);
  add(params.sub_track);
  add(params.location_label);

  if (/gratis|free/i.test(params.registration_fee)) {
    add('gratis');
    add('free');
    add('no fee');
  }
  if (/individu|individual|perorangan|solo/i.test(params.team_capacity)) {
    add('individu');
    add('individual');
    add('solo');
  }
  if (/tim|team|grup|anggota|orang|members/i.test(params.team_capacity)) {
    add('tim');
    add('team');
    add('kelompok');
  }
  if (params.near_uc) {
    add('near uc');
    add('dekat uc');
    add('universitas ciputra');
    add('uc');
    add('surabaya');
    add('jawa timur');
    add('jatim');
    add('east java');
  }
  if (/online|daring/i.test(params.location_label)) {
    add('online');
    add('daring');
    add('remote');
  }
  if (/global|internasional|international/i.test(params.location_label)) {
    add('global');
    add('internasional');
    add('international');
  }
  if (params.trust_tier === 'verified') {
    add('verified');
    add('resmi');
    add('official');
  } else {
    add('community');
    add('komunitas');
    add('independen');
  }

  for (const item of params.extra) {
    add(item);
  }

  return Array.from(tags);
}

interface CuratedCompetitionSeed {
  id: string;
  creator_id: string;
  university_id?: string;
  title: string;
  description: string;
  category: ProjectCategory;
  application_deadline: string;
  time_commitment: string;
  team_size: number;
  poster_url: string;
  created_at: string;
  meta: Omit<CompetitionMeta, 'keywords'> & { extra_keywords: string[] };
}

function createCuratedCompetition(seed: CuratedCompetitionSeed): ProjectWithRoles {
  const isVerified = seed.meta.trust_tier === 'verified';
  const keywords = buildCompetitionKeywords({
    major_division: seed.meta.major_division,
    sub_track: seed.meta.sub_track,
    registration_fee: seed.meta.registration_fee,
    team_capacity: seed.meta.team_capacity,
    location_label: seed.meta.location_label,
    near_uc: seed.meta.near_uc,
    trust_tier: seed.meta.trust_tier,
    extra: seed.meta.extra_keywords,
  });

  const competition_meta: CompetitionMeta = {
    major_division: seed.meta.major_division,
    sub_track: seed.meta.sub_track,
    trust_tier: seed.meta.trust_tier,
    trust_reason: seed.meta.trust_reason,
    prize_pool: seed.meta.prize_pool,
    registration_fee: seed.meta.registration_fee,
    team_capacity: seed.meta.team_capacity,
    location_label: seed.meta.location_label,
    near_uc: seed.meta.near_uc,
    rundown: seed.meta.rundown,
    registration_url: seed.meta.registration_url,
    organizer_name: seed.meta.organizer_name,
    contact: seed.meta.contact,
    keywords,
  };

  return {
    id: seed.id,
    creator_id: seed.creator_id,
    ...(seed.university_id ? { university_id: seed.university_id } : {}),
    creator: makeCuratorProfile(seed.creator_id, seed.meta.organizer_name, isVerified),
    title: seed.title,
    description: seed.description,
    category: seed.category,
    status: 'Open',
    is_cross_campus: true,
    application_deadline: seed.application_deadline,
    time_commitment: seed.time_commitment,
    team_size: seed.team_size,
    poster_url: seed.poster_url,
    // Strictly never auto-verify: only verified official institutional organizers get is_official=true
    is_official: isVerified,
    official_label: isVerified ? seed.meta.organizer_name : null,
    competition_meta,
    created_at: seed.created_at,
    roles: [],
  };
}

/**
 * Curated active, upcoming Indonesian & global student competitions open to
 * Indonesian mahasiswa (including Universitas Ciputra Surabaya).
 *
 * Every organizer has been individually audited for trustworthiness:
 * - `verified` (`is_official: true`): official .ac.id/.edu university, .go.id ministry,
 *   .or.id academic association, or established global tech/UN institution.
 * - `community` (`is_official: false`): legitimate independent/non-campus organizer
 *   without automatic verified checkmark.
 *
 * Sorted chronologically by soonest registration deadline first.
 */
const COMPETITION_SEEDS: CuratedCompetitionSeed[] = [
  // =========================================================================
  // 2026-12-12
  // =========================================================================
  {
    id: 'comp-lkti-unik-kadiri-2026',
    creator_id: 'curator-unik-kadiri-2026',
    title: 'Lomba Karya Tulis Ilmiah Nasional Universitas Kadiri 2026',
    description:
      'Kompetisi karya tulis ilmiah nasional bidang ekonomi kreatif digital & keberlanjutan oleh BEM FEB Universitas Kadiri (Jawa Timur) untuk tim mahasiswa aktif D3/D4/S1 se-Indonesia.',
    category: 'Business Case / Plan',
    application_deadline: '2026-12-12T23:59:59+07:00',
    time_commitment: 'Deadline 12 Des 2026',
    team_size: 3,
    poster_url: '/posters/competitions/lkti-unik-kadiri-2026.png',
    created_at: '2026-12-11T10:00:00+07:00',
    meta: {
      major_division: 'Business & Management (IBM)',
      sub_track: 'Digital Economy & LKTI',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan BEM Fakultas Ekonomi dan Bisnis Universitas Kadiri dengan portal resmi bemfebunik.id.',
      prize_pool: 'Uang pembinaan + Piala + Sertifikat Nasional',
      registration_fee: 'Mulai Rp10.000 / tim',
      team_capacity: 'Tim 2–3 mahasiswa (1 kampus)',
      location_label: 'Kediri, Jawa Timur · Online Final',
      near_uc: true,
      rundown: [
        { stage: 'Pendaftaran & Pengumpulan KTI', date: '18 Nov – 12 Des 2026' },
        { stage: 'Penilaian Karya', date: '13 – 15 Des 2026' },
        { stage: 'Pengumuman Finalis', date: '16 Des 2026' },
        { stage: 'Presentasi Final (Daring)', date: '18 Des 2026' },
        { stage: 'Pengumuman Juara', date: '20 Des 2026' },
      ],
      registration_url: 'https://lkti.bemfebunik.id',
      organizer_name: 'BEM FEB Universitas Kadiri',
      contact: 'Web bemfebunik.id · IG @bemfeb.unik',
      extra_keywords: ['ekonomi kreatif', 'digital economy', 'kediri', 'feb', 'lkti', 'bisnis'],
    },
  },
  {
    id: 'comp-fespora-uin-madura-2026',
    creator_id: 'curator-fespora-2026',
    title: 'Lomba Esai Nasional FESPORA ke-29 UIN Madura 2026',
    description:
      'Lomba esai nasional individu bagi mahasiswa D3/D4/S1 se-Indonesia bertema "Peran Generasi Muda dalam Mewujudkan Transformasi Sosial melalui Inovasi dan Pemikiran Kritis" (pendidikan, teknologi, kesehatan, lingkungan, ekonomi).',
    category: 'PKM / Research Paper',
    application_deadline: '2026-12-12T23:59:59+07:00',
    time_commitment: 'Deadline 12 Des 2026',
    team_size: 1,
    poster_url: '/posters/competitions/fespora-uin-madura-2026.png',
    created_at: '2026-12-11T09:55:00+07:00',
    meta: {
      major_division: 'Research & Academic',
      sub_track: 'National Essay',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan UKM Pengembangan Intelektual & Riset Universitas Islam Negeri (UIN) Madura (edisi ke-29).',
      prize_pool: 'Uang pembinaan + Piala + Sertifikat Nasional',
      registration_fee: 'Berbayar (Gel. 3 — cek poster/juknis)',
      team_capacity: 'Individu (D3/D4/S1)',
      location_label: 'Madura, Jawa Timur · Final Luring',
      near_uc: true,
      rundown: [
        { stage: 'Pendaftaran & Pengumpulan Gel. 3', date: 's.d. 12 Des 2026' },
        { stage: 'Babak Final (Luring di UIN Madura)', date: '24 Des 2026' },
      ],
      registration_url: 'https://bit.ly/4jdMo1Q',
      organizer_name: 'UKM PI & Riset UIN Madura',
      contact: 'IG @ukm.pidanriset.uinmadura · WA 0877-5768-6507 (Nuril)',
      extra_keywords: ['madura', 'uin', 'fespora', 'esai', 'transformasi sosial', 'inovasi'],
    },
  },
  {
    id: 'comp-surat-ibu-pertiwi-2026',
    creator_id: 'curator-kemenbud-pfi-2026',
    title: 'Lomba Menulis Surat untuk Ibu Pertiwi 2026',
    description:
      'Kompetisi nasional gratis kategori Perguruan Tinggi (mahasiswa aktif S1) oleh Kementerian Kebudayaan RI & PFI: menulis surat tangan asli 800–1.200 kata bertema "Untuk Ibu Pertiwi".',
    category: 'Competition / Lomba',
    application_deadline: '2026-12-12T23:59:59+07:00',
    time_commitment: 'Gratis · 12 Des 2026',
    team_size: 1,
    poster_url: '/posters/competitions/surat-ibu-pertiwi-2026.png',
    created_at: '2026-12-11T09:50:00+07:00',
    meta: {
      major_division: 'Communication & Media',
      sub_track: 'Creative Letter Writing',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Kementerian Kebudayaan Republik Indonesia bersama Perkumpulan Filatelis Indonesia (PFI).',
      prize_pool: 'Hadiah Utama Nasional + Sertifikat Kementerian',
      registration_fee: 'Gratis',
      team_capacity: 'Individu (Mahasiswa S1)',
      location_label: 'Nasional · Pendaftaran Online + Pos',
      rundown: [
        { stage: 'Pendaftaran Online & Cap Pos', date: '11 Nov – 12 Des 2026' },
        { stage: 'Seleksi Administrasi', date: '11 – 14 Des 2026' },
        { stage: 'Penilaian Juri', date: '15 – 22 Des 2026' },
        { stage: 'Pengumuman Finalis', date: '23 Des 2026' },
        { stage: 'Pengumuman Pemenang', date: '28 Des 2026' },
      ],
      registration_url: 'https://lombamenulissurat.id/',
      organizer_name: 'Kementerian Kebudayaan RI',
      contact: 'Web lombamenulissurat.id',
      extra_keywords: ['kementerian', 'menulis', 'surat', 'kebudayaan', 'sastra', 'komunikasi'],
    },
  },
  {
    id: 'comp-phi-legal-opinion-2026',
    creator_id: 'curator-phi-2026',
    title: 'National Legal Opinion Competition PHI 2026/2027',
    description:
      'Kompetisi penulisan dan presentasi Legal Opinion nasional bagi mahasiswa aktif S1/D3/D4 Hukum & Syariah bertema "Post-Mining Obligations: Menagih Tanggung Jawab Hukum Reklamasi dan Pemulihan Lahan Pascatambang".',
    category: 'PKM / Research Paper',
    application_deadline: '2026-12-12T23:59:59+07:00',
    time_commitment: 'Deadline 12 Des 2026',
    team_size: 3,
    poster_url: '/posters/competitions/phi-legal-opinion-2026.png',
    created_at: '2026-12-11T09:45:00+07:00',
    meta: {
      major_division: 'Research & Academic',
      sub_track: 'Legal Opinion / Law',
      trust_tier: 'community',
      trust_reason:
        'Organisasi komunitas hukum independen (paluhukumindonesia.co.id); bukan penyelenggara kampus .ac.id — pastikan baca juknis sebelum membayar.',
      prize_pool: 'Uang pembinaan + Sertifikat Nasional',
      registration_fee: 'Berbayar (Gel. 2 — cek formulir)',
      team_capacity: 'Tim 1–3 mahasiswa Hukum/Syariah',
      location_label: 'Online · Nasional (Zoom)',
      rundown: [
        { stage: 'Pendaftaran Gelombang 2', date: 's.d. 12 Des 2026' },
        { stage: 'Pengumpulan Berkas Legal Opinion', date: 'Maks. 3 Jan 2027' },
        { stage: 'Presentasi Final (Zoom)', date: '23 Jan 2027' },
      ],
      registration_url: 'https://forms.gle/mBGaZq9MiAoC5PU96',
      organizer_name: 'Palu Hukum Indonesia (PHI)',
      contact: 'paluhukumindonesia.co.id · IG @palu.hukumindonesia · WA 0822-1138-4764',
      extra_keywords: ['hukum', 'law', 'legal opinion', 'syariah', 'tambang', 'lingkungan'],
    },
  },

  // =========================================================================
  // 2026-12-14
  // =========================================================================
  {
    id: 'comp-puisi-iom-indonesia-2026',
    creator_id: 'curator-iom-2026',
    title: 'Kompetisi Puisi IOM Indonesia 2026 (UN Migration)',
    description:
      'Kompetisi puisi gratis memperingati International Migrants Day 2026 bertema "Beyond the Journey" (Bahasa Indonesia atau Inggris) oleh IOM Indonesia & PBB.',
    category: 'Competition / Lomba',
    application_deadline: '2026-12-14T23:59:59+07:00',
    time_commitment: 'Gratis · 14 Des 2026',
    team_size: 1,
    poster_url: '/posters/competitions/puisi-iom-indonesia-2026.png',
    created_at: '2026-12-11T09:40:00+07:00',
    meta: {
      major_division: 'Communication & Media',
      sub_track: 'Poetry & Creative Writing',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan International Organization for Migration (IOM / PBB) Indonesia melalui domain resmi indonesia.iom.int.',
      prize_pool: 'Hadiah Pemenang + Apresiasi Resmi IOM/PBB',
      registration_fee: 'Gratis',
      team_capacity: 'Individu (Mahasiswa & Umum)',
      location_label: 'Online · Awarding Jakarta (M Bloc)',
      rundown: [
        { stage: 'Batas Publikasi & Pengumpulan Puisi', date: '14 Des 2026' },
        { stage: 'Pengumuman Pemenang (M Bloc Space)', date: '18 Des 2026' },
      ],
      registration_url: 'https://indonesia.iom.int/id/PoemIMD2026',
      organizer_name: 'IOM Indonesia / PBB',
      contact: 'indonesia.iom.int · @IOMIndonesia · @UNIndonesia',
      extra_keywords: ['puisi', 'poetry', 'un', 'pbb', 'iom', 'migran', 'menulis', 'bilingual'],
    },
  },

  // =========================================================================
  // 2026-12-15
  // =========================================================================
  {
    id: 'comp-qnx-global-hackathon-2026',
    creator_id: 'curator-qnx-2026',
    title: 'QNX Global Hackathon 2026',
    description:
      'Hackathon global oleh QNX (BlackBerry) berhadiah $50,000 USD: bangun proyek real-time OS, robotics, IoT, atau sistem embedded menggunakan QNX SDP 8.0 (gratis via QNX Everywhere).',
    category: 'Hackathon',
    application_deadline: '2026-12-16T02:00:00+07:00',
    time_commitment: 'Gratis · $50K Prize',
    team_size: 4,
    poster_url: '/posters/competitions/qnx-global-hackathon-2026.jpg',
    created_at: '2026-12-11T09:35:00+07:00',
    meta: {
      major_division: 'IT & Tech',
      sub_track: 'Hackathon / Embedded & AI',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan QNX / BlackBerry Ltd. dengan status Managed by Devpost.',
      prize_pool: '$50,000 USD cash + Swag + Exec Coffee Chat',
      registration_fee: 'Gratis (QNX SDP 8.0 gratis)',
      team_capacity: 'Individu atau Tim (18+)',
      location_label: 'Online · Global (Open to Indonesia)',
      rundown: [
        { stage: 'Registration & Submission', date: '2 Nov – 15 Des 2026 (16 Des 02:00 WIB)' },
        { stage: 'Judging & Community Voting', date: '15 – 29 Jan 2027' },
        { stage: 'Winners Announced', date: '4 Feb 2027' },
      ],
      registration_url: 'https://qnx.devpost.com/',
      organizer_name: 'QNX / BlackBerry',
      contact: 'qnx.devpost.com',
      extra_keywords: ['hackathon', 'qnx', 'blackberry', 'iot', 'robotics', 'embedded', 'c++', 'devpost'],
    },
  },
  {
    id: 'comp-techfiesta-27-pict',
    creator_id: 'curator-pict-2027',
    title: "TechFiesta'27 International Hackathon & Pitch (PICT)",
    description:
      'Kompetisi FinTech, EdTech, Healthcare, dan AgTech oleh Pune Institute of Computer Technology (PICT .edu): babak 1 berupa Idea & Business Pitch Deck, dilanjutkan Grand Finale 24-Hour Hackathon (akomodasi online untuk tim internasional).',
    category: 'Business Case / Plan',
    application_deadline: '2026-12-15T23:59:59+07:00',
    time_commitment: 'Deadline 15 Des 2026',
    team_size: 6,
    poster_url: '/posters/competitions/techfiesta-27-pict.png',
    created_at: '2026-12-11T09:30:00+07:00',
    meta: {
      major_division: 'Business & Management (IBM)',
      sub_track: 'FinTech Pitch & Hackathon',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Pune Institute of Computer Technology (PICT) melalui domain universitas terverifikasi pict.edu.',
      prize_pool: '₹350,000+ INR (~Rp65 Juta+)',
      registration_fee: '₹600–700 / tim (~Rp115–135rb)',
      team_capacity: 'Tim 1–6 mahasiswa (S1/Teknik)',
      location_label: 'Online · Internasional (PICT .edu)',
      rundown: [
        { stage: 'Registration Deadline', date: '15 Des 2026' },
        { stage: 'Idea & PPT Pitch Submission', date: '16 – 20 Des 2026' },
        { stage: 'Online Evaluation', date: '26 Des 2026 – 10 Jan 2027' },
        { stage: 'Round 1 Results', date: '20 Jan 2027' },
        { stage: 'Grand Finale (24h Hackathon)', date: '20 – 21 Feb 2027' },
      ],
      registration_url: 'https://techfiesta.pict.edu/',
      organizer_name: 'PICT (pict.edu)',
      contact: 'Email inc@pict.edu (wajib email untuk tim internasional)',
      extra_keywords: ['fintech', 'edtech', 'healthcare', 'pitch deck', 'business pitch', 'hackathon', 'startup'],
    },
  },
  {
    id: 'comp-artikel-ilmiah-unuja-2026',
    creator_id: 'curator-unuja-2026',
    title: 'Lomba Penulisan Artikel Ilmiah Nasional 2026 UNUJA',
    description:
      'Kompetisi artikel ilmiah gratis oleh Universitas Nurul Jadid (Probolinggo, Jawa Timur) dengan 7 bidang kajian termasuk AI, Teknologi Informasi, Ekonomi, Kesehatan, Pendidikan, Psikologi, dan Islamic Studies.',
    category: 'PKM / Research Paper',
    application_deadline: '2026-12-15T16:00:00+07:00',
    time_commitment: 'Gratis · 15 Des 2026',
    team_size: 3,
    poster_url: '/posters/competitions/artikel-ilmiah-unuja-2026.png',
    created_at: '2026-12-11T09:25:00+07:00',
    meta: {
      major_division: 'Research & Academic',
      sub_track: 'Scientific Article (AI/Econ/Health)',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Lembaga Pembinaan Pondok Mahasiswa Universitas Nurul Jadid (UNUJA) Probolinggo.',
      prize_pool: 'Uang pembinaan + Sertifikat Nasional',
      registration_fee: 'Gratis',
      team_capacity: 'Individu atau Tim maks. 3 mahasiswa',
      location_label: 'Probolinggo, Jawa Timur · Online',
      near_uc: true,
      rundown: [
        { stage: 'Pendaftaran & Pengumpulan Artikel', date: '15 Nov – 15 Des 2026 (16:00 WIB)' },
        { stage: 'Pengumuman Pemenang', date: '15 Jan 2027' },
        { stage: 'Pemberian Hadiah', date: '17 Jan 2027' },
      ],
      registration_url: 'https://bit.ly/Lomba_Artikel_Ilmiah_Unuja_2026',
      organizer_name: 'Universitas Nurul Jadid (UNUJA)',
      contact: 'IG @kemahasiswaan_unuja · WA 0878-5995-8003 (Anisa)',
      extra_keywords: ['unuja', 'probolinggo', 'artikel ilmiah', 'ai', 'teknologi informasi', 'ekonomi', 'psikologi'],
    },
  },
  {
    id: 'comp-nasyid-nusantara-cover-2026',
    creator_id: 'curator-nasyid-2026',
    title: 'Nasyid Nusantara Cover Competition 2026',
    description:
      'Kompetisi video cover lagu religi gratis berhadiah total Rp15 juta melalui Instagram Reels, terbuka bagi mahasiswa, pelajar, dan umum (Solo maupun Grup 2–8 orang).',
    category: 'Content & Media Production',
    application_deadline: '2026-12-15T23:59:59+07:00',
    time_commitment: 'Gratis · Rp15 Juta',
    team_size: 8,
    poster_url: '/posters/competitions/nasyid-nusantara-cover-2026.png',
    created_at: '2026-12-11T09:20:00+07:00',
    meta: {
      major_division: 'Communication & Media',
      sub_track: 'Video Reels / Music Cover',
      trust_tier: 'community',
      trust_reason:
        'Komunitas seni Nasyid Nusantara Pusat (gratis tanpa biaya pendaftaran; organisasi non-kampus).',
      prize_pool: 'Total Rp15.000.000',
      registration_fee: 'Gratis',
      team_capacity: 'Solo atau Grup 2–8 orang',
      location_label: 'Online · Instagram Reels',
      rundown: [
        { stage: 'Pendaftaran & Unggah Video Reels', date: '1 – 15 Des 2026' },
        { stage: 'Penjurian & Voting', date: '16 – 20 Des 2026' },
        { stage: 'Pengumuman Pemenang', date: '25 Des 2026' },
      ],
      registration_url: 'https://forms.gle/Y7nJkZ8z395qffrz5',
      organizer_name: 'Nasyid Nusantara Pusat',
      contact: 'IG @nasyid.nusantarapusat · WA 0882-1199-2421',
      extra_keywords: ['video', 'reels', 'musik', 'cover', 'nasyid', 'instagram'],
    },
  },

  // =========================================================================
  // 2026-12-18
  // =========================================================================
  {
    id: 'comp-hetic-founders-ai-2026',
    creator_id: 'curator-hetic-2026',
    title: 'AI Agents for Founders Challenge — HETIC 2026',
    description:
      'Kompetisi startup & entrepreneurship mahasiswa global oleh HETIC University (Prancis): bangun AI agent untuk founder workflows (ideation, market research, go-to-market, investor prep) dengan penilaian UX & critical thinking.',
    category: 'Business Case / Plan',
    application_deadline: '2026-12-19T05:00:00+07:00',
    time_commitment: 'Gratis · €1,000 Prize',
    team_size: 4,
    poster_url: '/posters/competitions/hetic-founders-ai-2026.png',
    created_at: '2026-12-11T09:15:00+07:00',
    meta: {
      major_division: 'Business & Management (IBM)',
      sub_track: 'Startup Founders & AI UX',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan HETIC (Grande École of Digital & Web, Prancis) dengan verifikasi email akademik hetic.fr.',
      prize_pool: '€1,000 EUR (€600 / €250 / €150 Design Award)',
      registration_fee: 'Gratis (model AI gratis/open-weight)',
      team_capacity: 'Tim 2–4 mahasiswa aktif (18+)',
      location_label: 'Online · Global (College Students)',
      rundown: [
        { stage: 'Submission Period', date: '16 Nov – 18 Des 2026 (19 Des 05:00 WIB)' },
        { stage: 'Judging Period', date: '19 Des 2026 – 8 Jan 2027' },
        { stage: 'Winners Announced', date: '11 – 12 Jan 2027' },
      ],
      registration_url: 'https://ai-agents-founders-hetic-26.devpost.com/',
      organizer_name: 'HETIC University (France)',
      contact: 'ai-agents-founders-hetic-26.devpost.com',
      extra_keywords: ['founders', 'startup', 'go-to-market', 'ai agents', 'ux', 'business', 'devpost'],
    },
  },
  {
    id: 'comp-video-100detik-panas-bumi-2026',
    creator_id: 'curator-pge-2026',
    title: 'Kompetisi Video 100 Detik Cerita Panas Bumi 2026',
    description:
      'Kompetisi video kreatif gratis berhadiah total Rp10 juta oleh Danantara Indonesia & Pertamina Geothermal Energy (PGE): buat konten Instagram Reels maks. 100 detik tentang potensi energi panas bumi Indonesia.',
    category: 'Content & Media Production',
    application_deadline: '2026-12-18T23:59:59+07:00',
    time_commitment: 'Gratis · Rp10 Juta',
    team_size: 1,
    poster_url: '/posters/competitions/video-100detik-panas-bumi-2026.png',
    created_at: '2026-12-11T09:10:00+07:00',
    meta: {
      major_division: 'Communication & Media',
      sub_track: 'Short Video / Reels',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Danantara Indonesia bersama PT Pertamina Geothermal Energy Tbk (@pge.pertamina).',
      prize_pool: 'Total Rp10.000.000',
      registration_fee: 'Gratis',
      team_capacity: 'Individu (Mahasiswa & Umum)',
      location_label: 'Online · Nasional (Instagram Reels)',
      rundown: [
        { stage: 'Batas Unggah Video Reels', date: '18 Des 2026' },
        { stage: 'Pengumuman Pemenang', date: '21 Des 2026' },
      ],
      registration_url: 'https://www.instagram.com/pge.pertamina/',
      organizer_name: 'Pertamina Geothermal Energy',
      contact: 'IG @pge.pertamina · #Energreeneration #100DetikPanasBumi',
      extra_keywords: ['video', 'reels', 'pertamina', 'bumn', 'energi', 'geothermal', 'film', 'konten'],
    },
  },

  // =========================================================================
  // 2026-12-20
  // =========================================================================
  {
    id: 'comp-accelora-esai-2026',
    creator_id: 'curator-accelora-esai-2026',
    title: 'Lomba Esai ACCELORA Competition 2026: UMKM Cerdas Finansial',
    description:
      'Kompetisi esai nasional bidang akuntansi, fintech, dan manajemen arus kas UMKM bertema "Membangun UMKM Cerdas Finansial di Era Digital" oleh CASH Universitas Harkat Negeri.',
    category: 'Business Case / Plan',
    application_deadline: '2026-12-20T23:59:59+07:00',
    time_commitment: 'Biaya Rp20rb · 20 Des',
    team_size: 1,
    poster_url: '/posters/competitions/accelora-esai-2026.png',
    created_at: '2026-12-11T09:05:00+07:00',
    meta: {
      major_division: 'Business & Management (IBM)',
      sub_track: 'Accounting & UMKM Finance',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Community of Accounting Smart Humanist (CASH) Prodi S1 Akuntansi Universitas Harkat Negeri.',
      prize_pool: 'Uang pembinaan + Sertifikat Nasional',
      registration_fee: 'Rp20.000 / peserta',
      team_capacity: 'Individu (D3/D4/S1 & SMA)',
      location_label: 'Online · Nasional',
      rundown: [
        { stage: 'Pendaftaran & Pengumpulan Karya', date: '16 Nov – 20 Des 2026' },
        { stage: 'Penilaian Karya', date: '21 – 22 Des 2026' },
        { stage: 'Pengumuman Pemenang', date: '23 Des 2026' },
      ],
      registration_url: 'https://forms.gle/HPGATswdjB3wpqhq6',
      organizer_name: 'CASH Univ. Harkat Negeri',
      contact: 'IG @cash_harkatnegeri · WA 0895-3354-32196 (Rizki)',
      extra_keywords: ['umkm', 'fintech', 'akuntansi', 'finansial', 'keuangan', 'esai', 'bisnis'],
    },
  },
  {
    id: 'comp-accelora-infografis-2026',
    creator_id: 'curator-accelora-info-2026',
    title: 'Lomba Infografis ACCELORA Competition 2026',
    description:
      'Lomba desain infografis individu untuk mahasiswa aktif D3/D4/S1 bertema "Membangun UMKM Cerdas Finansial di Era Digital" (literasi keuangan, pencatatan transaksi, fintech).',
    category: 'UI/UX & Product Design',
    application_deadline: '2026-12-20T23:59:59+07:00',
    time_commitment: 'Deadline 20 Des 2026',
    team_size: 1,
    poster_url: '/posters/competitions/accelora-infografis-2026.png',
    created_at: '2026-12-11T09:00:00+07:00',
    meta: {
      major_division: 'Design & Creative (VCD)',
      sub_track: 'Infographic Design',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Community of Accounting Smart Humanist (CASH) Prodi S1 Akuntansi Universitas Harkat Negeri.',
      prize_pool: 'Uang pembinaan + Sertifikat Nasional',
      registration_fee: 'Berbayar (cek formulir resmi)',
      team_capacity: 'Individu (D3/D4/S1 & SMA)',
      location_label: 'Online · Nasional',
      rundown: [
        { stage: 'Pendaftaran & Pengumpulan Karya', date: '16 Nov – 20 Des 2026 (23:59 WIB)' },
        { stage: 'Penilaian Karya', date: '21 – 22 Des 2026' },
        { stage: 'Pengumuman Pemenang', date: '23 Des 2026' },
      ],
      registration_url: 'https://forms.gle/2cDAKTTqjcPjreL97',
      organizer_name: 'CASH Univ. Harkat Negeri',
      contact: 'IG @cash_harkatnegeri · WA 0877-7331-8288 (Keisya)',
      extra_keywords: ['infografis', 'infographic', 'poster', 'desain grafis', 'umkm', 'finansial'],
    },
  },
  {
    id: 'comp-desain-logo-yamuger-2026',
    creator_id: 'curator-yamuger-2026',
    title: 'Lomba Desain Logo HUT ke-60 YAMUGER 2026',
    description:
      'Kompetisi desain logo gratis berhadiah Rp5 juta oleh Yayasan Musik Gereja (YAMUGER) Indonesia: rancang logo HUT ke-60 YAMUGER (tanpa AI, warna biru, unsur musik).',
    category: 'UI/UX & Product Design',
    application_deadline: '2026-12-20T23:59:59+07:00',
    time_commitment: 'Gratis · Rp5 Juta',
    team_size: 1,
    poster_url: '/posters/competitions/desain-logo-yamuger-2026.png',
    created_at: '2026-12-11T08:55:00+07:00',
    meta: {
      major_division: 'Design & Creative (VCD)',
      sub_track: 'Logo & Brand Identity',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Yayasan Musik Gereja (YAMUGER) Indonesia (berdiri 1967, domain resmi yamuger.or.id).',
      prize_pool: 'Rp5.000.000 (Pemenang Utama)',
      registration_fee: 'Gratis',
      team_capacity: 'Individu (Mahasiswa & Umum)',
      location_label: 'Online · Nasional',
      rundown: [
        { stage: 'Batas Pengiriman Karya (Email)', date: '20 Des 2026' },
        { stage: 'Pengumuman Pemenang', date: '5 Jan 2027' },
      ],
      registration_url: 'https://www.yamuger.or.id',
      organizer_name: 'YAMUGER Indonesia',
      contact: 'Email yamugerindonesia2020@gmail.com · IG @yamugerindonesia',
      extra_keywords: ['logo', 'branding', 'brand identity', 'ilustrasi', 'vektor', 'desain grafis'],
    },
  },

  // =========================================================================
  // 2026-12-22
  // =========================================================================
  {
    id: 'comp-codegeist-2026',
    creator_id: 'curator-atlassian-2026',
    title: 'Codegeist 2026 by Atlassian (Web & AI Apps)',
    description:
      'Hackathon web & AI global terbesar Atlassian berhadiah $120,000 USD: bangun aplikasi web serverless Forge atau remote AI agent untuk ekosistem Jira, Confluence, dan Bitbucket.',
    category: 'Web App',
    application_deadline: '2026-12-23T03:00:00+07:00',
    time_commitment: 'Gratis · $120K Prize',
    team_size: 4,
    poster_url: '/posters/competitions/codegeist-2026.png',
    created_at: '2026-12-11T08:50:00+07:00',
    meta: {
      major_division: 'IT & Tech',
      sub_track: 'Web Development & AI Agents',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Atlassian Pty Ltd dengan status Managed by Devpost.',
      prize_pool: '$120,000 USD in cash',
      registration_fee: 'Gratis',
      team_capacity: 'Individu atau Tim',
      location_label: 'Online · Global (Open to Indonesia)',
      rundown: [
        { stage: 'Registration & Submission', date: '27 Okt – 22 Des 2026 (23 Des 03:00 WIB)' },
        { stage: 'Judging Period', date: '5 Jan – 3 Feb 2027' },
        { stage: 'Winners Announced', date: '15 Feb 2027' },
      ],
      registration_url: 'https://codegeist2026.devpost.com/',
      organizer_name: 'Atlassian',
      contact: 'codegeist2026.devpost.com',
      extra_keywords: ['web dev', 'web development', 'react', 'typescript', 'atlassian', 'forge', 'ai', 'hackathon', 'devpost'],
    },
  },
  {
    id: 'comp-dioscorides-unbi-2027',
    creator_id: 'curator-dioscorides-2027',
    title: 'Poster Competition DIOSCORIDES Student Competition 2027',
    description:
      'Lomba poster infografik nasional bagi mahasiswa D3/S1 oleh HIMAFARMA Universitas Bali Internasional bertema "Digital Health Innovation: Bridging Science and Technology for a Healthier Generation".',
    category: 'Competition / Lomba',
    application_deadline: '2026-12-22T23:59:59+07:00',
    time_commitment: 'Deadline 22 Des 2026',
    team_size: 3,
    poster_url: '/posters/competitions/dioscorides-unbi-2027.png',
    created_at: '2026-12-11T08:45:00+07:00',
    meta: {
      major_division: 'Design & Creative (VCD)',
      sub_track: 'Digital Health Poster',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan HIMAFARMA Universitas Bali Internasional (UNBI) dengan final luring di kampus UNBI.',
      prize_pool: 'Uang pembinaan + Piala + Sertifikat Nasional',
      registration_fee: 'Berbayar (Gel. 2 — cek guidebook)',
      team_capacity: 'Individu atau Tim maks. 3 mahasiswa',
      location_label: 'Online · Final Luring Bali (UNBI)',
      rundown: [
        { stage: 'Pendaftaran Gelombang 2', date: 's.d. 22 Des 2026' },
        { stage: 'Pengumpulan Karya Poster', date: '16 – 19 Jan 2027' },
        { stage: 'Final Luring di UNBI', date: '18 Feb 2027' },
      ],
      registration_url: 'https://forms.gle/KaFF9Qro7NgSp6sx9',
      organizer_name: 'HIMAFARMA UNBI',
      contact: 'linktr.ee/dsc.himafarmaaaunbi · IG @dsc.himafarmaunbi · WA 0898-0597-149',
      extra_keywords: ['poster', 'infografis', 'kesehatan', 'digital health', 'farmasi', 'kedokteran', 'bali'],
    },
  },

  // =========================================================================
  // 2026-12-25
  // =========================================================================
  {
    id: 'comp-mukernas-bem-pesantren-2026',
    creator_id: 'curator-bem-pesantren-2026',
    title: 'Lomba Esai Ilmiah Mukernas BEM Pesantren 2026',
    description:
      'Lomba esai ilmiah gratis bagi mahasiswa & santri se-Indonesia bertema "Rekonstruksi Peradaban Pesantren: Integrasi Nilai Keislaman, Inovasi, dan Transformasi Sosial untuk Masa Depan Berkelanjutan".',
    category: 'PKM / Research Paper',
    application_deadline: '2026-12-25T23:59:59+07:00',
    time_commitment: 'Gratis · 25 Des 2026',
    team_size: 1,
    poster_url: '/posters/competitions/mukernas-bem-pesantren-2026.png',
    created_at: '2026-12-11T08:40:00+07:00',
    meta: {
      major_division: 'Research & Academic',
      sub_track: 'Scientific Essay',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Badan Eksekutif Mahasiswa (BEM) Pesantren Seluruh Indonesia (gratis tanpa pungutan biaya).',
      prize_pool: 'Uang pembinaan + Sertifikat Nasional',
      registration_fee: 'Gratis',
      team_capacity: 'Individu (Mahasiswa & Santri)',
      location_label: 'Online · Nasional',
      rundown: [
        { stage: 'Pendaftaran & Pengumpulan Karya', date: 's.d. 25 Des 2026' },
      ],
      registration_url: 'https://forms.gle/nyr2fXzkjRX72jhg6',
      organizer_name: 'BEM Pesantren Indonesia',
      contact: 'WA 0813-6863-0469',
      extra_keywords: ['bem', 'esai ilmiah', 'ekonomi syariah', 'digitalisasi', 'ekoteologi', 'sosial'],
    },
  },

  // =========================================================================
  // 2026-12-28
  // =========================================================================
  {
    id: 'comp-lkti-integrity-2026',
    creator_id: 'curator-integrity-2026',
    title: 'Lomba Karya Tulis Ilmiah Nasional 2026 (INTEGRITY)',
    description:
      'LKTI daring berpeluang publikasi jurnal open access bagi mahasiswa aktif D3/D4/S1 bertema "Kebijakan Publik dan Governansi: Upaya untuk Menjawab Tantangan dan Mewujudkan Kemakmuran".',
    category: 'PKM / Research Paper',
    application_deadline: '2026-12-28T23:59:59+07:00',
    time_commitment: 'Deadline 28 Des 2026',
    team_size: 3,
    poster_url: '/posters/competitions/lkti-integrity-2026.png',
    created_at: '2026-12-11T08:35:00+07:00',
    meta: {
      major_division: 'Research & Academic',
      sub_track: 'Public Policy & Journal LKTI',
      trust_tier: 'community',
      trust_reason:
        'Diselenggarakan Pemuda Berintegritas Indonesia bersama Jurnal INTEGRITY (organisasi independen non-kampus).',
      prize_pool: 'Uang pembinaan + Publikasi Jurnal Open Access + Sertifikat',
      registration_fee: 'Berbayar (Gel. 3 — cek formulir)',
      team_capacity: 'Individu atau Tim maks. 3 mahasiswa',
      location_label: 'Online · Nasional',
      rundown: [
        { stage: 'Pendaftaran Gelombang 2', date: '27 Nov – 18 Des 2026' },
        { stage: 'Pendaftaran Gelombang 3', date: '19 – 28 Des 2026' },
        { stage: 'Pengumpulan Naskah Final', date: '29 Des 2026' },
        { stage: 'Peninjauan Naskah', date: '30 Des 2026 – 20 Jan 2027' },
        { stage: 'Penetapan Pemenang', date: '21 Jan 2027' },
      ],
      registration_url: 'https://forms.gle/HuirHh8jzKnNzu1H7',
      organizer_name: 'Pemuda Berintegritas / Jurnal INTEGRITY',
      contact: 'IG @pemuda.berintegritas · WA 0813-3702-453',
      extra_keywords: ['jurnal', 'publikasi', 'kebijakan publik', 'governansi', 'lkti', 'paper'],
    },
  },

  // =========================================================================
  // 2026-12-31
  // =========================================================================
  {
    id: 'comp-ibpc-adai-2027',
    creator_id: 'curator-adai-2027',
    title: 'International Business Plan Competition (IBPC) 2027 — ADAI',
    description:
      'Kompetisi Business Plan tingkat nasional & internasional oleh Asosiasi Dosen Akuntansi Indonesia (ADAI) dengan 12 kriteria kelayakan investasi & 52 kategori penghargaan resmi.',
    category: 'Business Case / Plan',
    application_deadline: '2026-12-31T23:59:59+07:00',
    time_commitment: 'Deadline 31 Des 2026',
    team_size: 3,
    poster_url: '/posters/competitions/ibpc-adai-2027.jpg',
    created_at: '2026-12-11T08:30:00+07:00',
    meta: {
      major_division: 'Business & Management (IBM)',
      sub_track: 'International Business Plan',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Asosiasi Dosen Akuntansi Indonesia (ADAI) melalui portal .or.id terverifikasi (ibpc.adai.or.id) dengan sertifikat ber-QR.',
      prize_pool: '52 Kategori Penghargaan + Sertifikat Internasional ADAI',
      registration_fee: 'Rp500.000 / tim (Mandiri) · Paket Co-Host Rp2,5–3,5jt',
      team_capacity: '3 mahasiswa + 1 Dosen Pembimbing',
      location_label: 'Online · Internasional (ADAI Indonesia)',
      rundown: [
        { stage: 'Tahap 1: Registrasi & Pembayaran', date: '9 Okt – 31 Des 2026' },
        { stage: 'Tahap 2: Upload Proposal, Pitch Deck & Video', date: 's.d. 31 Jan 2027' },
        { stage: 'Tahap 3: Pengumuman Semifinalis', date: '28 Feb 2027' },
        { stage: 'Tahap 4: Babak Semifinal', date: '1 Apr 2027' },
        { stage: 'Tahap 5: Grand Final & Live Q&A', date: '1 Mei 2027' },
      ],
      registration_url: 'https://ibpc.adai.or.id/register-mandiri',
      organizer_name: 'ADAI (Asosiasi Dosen Akuntansi Indonesia)',
      contact: 'info@adai.or.id · WA +62 813-7006-2009',
      extra_keywords: ['business plan', 'ibpc', 'adai', 'pitch deck', 'investasi', 'keuangan', 'akuntansi', 'ibm'],
    },
  },
  {
    id: 'comp-zyrelyx-ai-hackathon-2026',
    creator_id: 'curator-zyrelyx-2026',
    title: 'Zyrelyx Global AI Web Hackathon 2026',
    description:
      'Hackathon web & multi-agent AI global berhadiah $15,000 USD: bangun dan deploy aplikasi web AI production-ready dalam tim 1–4 orang.',
    category: 'Web App',
    application_deadline: '2026-12-31T22:15:00+07:00',
    time_commitment: 'Gratis · $15K Prize',
    team_size: 4,
    poster_url: '/posters/competitions/zyrelyx-ai-hackathon-2026.png',
    created_at: '2026-12-11T08:25:00+07:00',
    meta: {
      major_division: 'IT & Tech',
      sub_track: 'Web Development & Multi-Agent AI',
      trust_tier: 'community',
      trust_reason:
        'Penyelenggara komunitas/independen di Devpost (737+ peserta, gratis, namun bukan berlabel Managed by Devpost).',
      prize_pool: '$15,000 USD in cash',
      registration_fee: 'Gratis',
      team_capacity: 'Tim 1–4 orang',
      location_label: 'Online · Global (Devpost)',
      rundown: [
        { stage: 'Build & Submission Window', date: '1 – 31 Des 2026 (22:15 WIB)' },
        { stage: 'Judging Period', date: '1 – 8 Jan 2027' },
        { stage: 'Winners Announced', date: '9 Jan 2027' },
      ],
      registration_url: 'https://zyrelyx-global-ai-hackathon.devpost.com/',
      organizer_name: 'Zyrelyx Community',
      contact: 'zyrelyx-global-ai-hackathon.devpost.com',
      extra_keywords: ['web dev', 'web app', 'fullstack', 'ai', 'multi-agent', 'hackathon', 'devpost'],
    },
  },
  {
    id: 'comp-opini-ukpm-wp-2026',
    creator_id: 'curator-ukpm-wp-2026',
    title: 'Lomba Artikel Opini UKPM-WP Universitas Bung Hatta 2026',
    description:
      'Lomba artikel opini nasional individu bagi mahasiswa aktif se-Indonesia dalam rangka Dies Natalis ke-34 UKPM Wawasan Proklamator bertema "Indonesia Hari Ini: Antara Harapan dan Kenyataan".',
    category: 'Competition / Lomba',
    application_deadline: '2026-12-31T23:59:59+07:00',
    time_commitment: 'Deadline 31 Des 2026',
    team_size: 1,
    poster_url: '/posters/competitions/opini-ukpm-wp-2026.png',
    created_at: '2026-12-11T08:20:00+07:00',
    meta: {
      major_division: 'Communication & Media',
      sub_track: 'Journalism & Opinion Writing',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Unit Kegiatan Pers Mahasiswa Wawasan Proklamator (UKPM-WP) Universitas Bung Hatta (Dies Natalis ke-34).',
      prize_pool: 'Uang pembinaan + Sertifikat Nasional',
      registration_fee: 'Cek formulir resmi UKPM-WP',
      team_capacity: 'Individu (Mahasiswa aktif)',
      location_label: 'Online · Nasional',
      rundown: [
        { stage: 'Pendaftaran & Pengiriman Karya', date: '13 Nov – 31 Des 2026' },
        { stage: 'Penjurian', date: '1 – 13 Jan 2027' },
        { stage: 'Pengumuman Pemenang', date: '15 Jan 2027' },
        { stage: 'Penganugerahan', date: '18 Jan 2027' },
      ],
      registration_url: 'https://bit.ly/LombaOpiniWP',
      organizer_name: 'UKPM-WP Univ. Bung Hatta',
      contact: 'IG @wawasanproklamator · WA 0815-3219-8401 (Nayla)',
      extra_keywords: ['opini', 'pers mahasiswa', 'jurnalistik', 'artikel', 'politik', 'hukum', 'pendidikan'],
    },
  },
  {
    id: 'comp-ou-festival-kompas-2027',
    creator_id: 'curator-ou-festival-2027',
    title: 'KOMPAS — Lomba Poster Kreatif Nasional OU Festival 12',
    description:
      'Kompetisi Poster Kreatif Nasional (A4 vertikal) bagian dari Olimpiade Update Festival ke-12 bertema "Break the Cycle of Crime, Stop It Before It Repeats", terbuka untuk mahasiswa dan umum.',
    category: 'UI/UX & Product Design',
    application_deadline: '2026-12-31T23:59:59+07:00',
    time_commitment: 'Biaya Rp30rb · 31 Des',
    team_size: 1,
    poster_url: '/posters/competitions/ou-festival-kompas-2027.webp',
    created_at: '2026-12-11T08:15:00+07:00',
    meta: {
      major_division: 'Design & Creative (VCD)',
      sub_track: 'Creative Poster',
      trust_tier: 'community',
      trust_reason:
        'Diselenggarakan PT Olimp Update Group (edisi ke-12, portal resmi ou-festival.com dengan help center); penyelenggara independen non-kampus.',
      prize_pool: 'Medali Emas/Perak/Perunggu + Uang Pembinaan + Peluang Beasiswa',
      registration_fee: 'Rp30.000 / peserta',
      team_capacity: 'Individu (Mahasiswa / Umum)',
      location_label: 'Online · Nasional',
      rundown: [
        { stage: 'Pendaftaran Peserta', date: '1 Okt – 31 Des 2026' },
        { stage: 'Pengumpulan Karya Poster', date: '1 Okt 2026 – 10 Jan 2027' },
        { stage: 'Penjurian', date: '11 – 24 Jan 2027' },
        { stage: 'Pengumuman Pemenang', date: '31 Jan 2027' },
      ],
      registration_url: 'https://ou-festival.com/competition/52',
      organizer_name: 'Olimpiade Update Festival 12',
      contact: 'ou-festival.com/bantuan · IG @ou_festival · WA +62 857-3028-6339',
      extra_keywords: ['poster', 'kompas', 'ou festival', 'desain grafis', 'ilustrasi', 'beasiswa'],
    },
  },

  // =========================================================================
  // 2027-01-04 (Tech League GDGoC IPB — 3 Verified Official Tracks!)
  // =========================================================================
  {
    id: 'comp-gdgoc-ipb-software-2027',
    creator_id: 'curator-gdgoc-ipb-soft-2027',
    title: 'Tech League GDGoC IPB 2026/2027 — Software Development',
    description:
      'Kompetisi nasional Software & Web Development oleh Google Developer Group on Campus (GDGoC) IPB University bertema "Agentic Era: Human-AI Collaboration in the Digital Economy" (wajib AI agent dengan tool calling & Human-in-the-Loop).',
    category: 'Web App',
    application_deadline: '2027-01-04T23:59:59+07:00',
    time_commitment: 'Rp79rb/tim · 4 Jan 2027',
    team_size: 4,
    poster_url: '/posters/competitions/gdgoc-ipb-software-2027.webp',
    created_at: '2026-12-11T08:10:00+07:00',
    meta: {
      major_division: 'IT & Tech',
      sub_track: 'Web / Software Development',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Google Developer Group on Campus (GDGoC) IPB University melalui league.gdgocipb.com dengan guidebook PDF resmi.',
      prize_pool: 'Uang pembinaan + Piala + Sertifikat (Juara 1–3 & Favorit)',
      registration_fee: 'Rp79.000 / tim (Gelombang Reguler)',
      team_capacity: 'Tim 2–4 mahasiswa (D3/D4/S1 & SMA)',
      location_label: 'Online Final · Offline Awarding IPB',
      rundown: [
        { stage: 'Registrasi Gelombang Reguler', date: '10 Des 2026 – 4 Jan 2027' },
        { stage: 'Submission Karya Preliminary', date: 's.d. 6 Jan 2027 (23:59 WIB)' },
        { stage: 'Seleksi Preliminary', date: '7 – 10 Jan 2027' },
        { stage: 'Pengumuman Top 5 Finalis', date: '11 Jan 2027' },
        { stage: 'Online Final (Live Demo & Pitch)', date: '17 Jan 2027' },
        { stage: 'Pengumuman Pemenang & Offline Awarding', date: '20 & 30 Jan 2027' },
      ],
      registration_url: 'https://league.gdgocipb.com/kategori/software-development',
      organizer_name: 'GDGoC IPB University',
      contact: 'league.gdgocipb.com · IG @gdgoc.ipb',
      extra_keywords: ['web dev', 'web development', 'software development', 'fullstack', 'frontend', 'backend', 'ai agent', 'gdgoc', 'ipb', 'google'],
    },
  },
  {
    id: 'comp-gdgoc-ipb-uiux-2027',
    creator_id: 'curator-gdgoc-ipb-uiux-2027',
    title: 'Tech League GDGoC IPB 2026/2027 — UI/UX Design',
    description:
      'Kompetisi nasional UI/UX Design oleh Google Developer Group on Campus (GDGoC) IPB University bertema "Agentic Era: Human-AI Collaboration in the Digital Economy" (fokus Agentic UX & Human-in-the-Loop).',
    category: 'UI/UX & Product Design',
    application_deadline: '2027-01-04T23:59:59+07:00',
    time_commitment: 'Rp79rb/tim · 4 Jan 2027',
    team_size: 4,
    poster_url: '/posters/competitions/gdgoc-ipb-uiux-2027.webp',
    created_at: '2026-12-11T08:05:00+07:00',
    meta: {
      major_division: 'IT & Tech',
      sub_track: 'UI/UX Design',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Google Developer Group on Campus (GDGoC) IPB University melalui league.gdgocipb.com dengan guidebook PDF resmi.',
      prize_pool: 'Uang pembinaan + Piala + Sertifikat (Juara 1–3 & Favorit)',
      registration_fee: 'Rp79.000 / tim (Gelombang Reguler)',
      team_capacity: 'Tim 2–4 mahasiswa (D3/D4/S1 & SMA)',
      location_label: 'Online Final · Offline Awarding IPB',
      rundown: [
        { stage: 'Registrasi Gelombang Reguler', date: '10 Des 2026 – 4 Jan 2027' },
        { stage: 'Submission Prototipe & Deck Preliminary', date: 's.d. 6 Jan 2027 (23:59 WIB)' },
        { stage: 'Seleksi Preliminary', date: '7 – 10 Jan 2027' },
        { stage: 'Pengumuman Top 5 Finalis', date: '11 Jan 2027' },
        { stage: 'Online Final (Live Demo & Pitch)', date: '17 Jan 2027' },
        { stage: 'Pengumuman Pemenang & Offline Awarding', date: '20 & 30 Jan 2027' },
      ],
      registration_url: 'https://league.gdgocipb.com/kategori/ui-ux-design',
      organizer_name: 'GDGoC IPB University',
      contact: 'league.gdgocipb.com · IG @gdgoc.ipb',
      extra_keywords: ['ui/ux', 'ui ux', 'ux design', 'product design', 'figma', 'prototype', 'wireframe', 'gdgoc', 'ipb', 'vcd'],
    },
  },
  {
    id: 'comp-gdgoc-ipb-business-2027',
    creator_id: 'curator-gdgoc-ipb-biz-2027',
    title: 'Tech League GDGoC IPB 2026/2027 — Business Plan',
    description:
      'Kompetisi nasional Business Plan (Proposal, Business Model Canvas, Model Keuangan & Poster) oleh Google Developer Group on Campus (GDGoC) IPB University bertema "Agentic Era: Human-AI Collaboration in the Digital Economy".',
    category: 'Business Case / Plan',
    application_deadline: '2027-01-04T23:59:59+07:00',
    time_commitment: 'Rp79rb/tim · 4 Jan 2027',
    team_size: 4,
    poster_url: '/posters/competitions/gdgoc-ipb-business-2027.jpg',
    created_at: '2026-12-11T08:00:00+07:00',
    meta: {
      major_division: 'Business & Management (IBM)',
      sub_track: 'Tech Business Plan',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Google Developer Group on Campus (GDGoC) IPB University melalui league.gdgocipb.com dengan guidebook PDF resmi.',
      prize_pool: 'Uang pembinaan + Piala + Sertifikat (Juara 1–3 & Favorit)',
      registration_fee: 'Rp79.000 / tim (Gelombang Reguler)',
      team_capacity: 'Tim 2–4 mahasiswa (D3/D4/S1 & SMA)',
      location_label: 'Online Final · Offline Awarding IPB',
      rundown: [
        { stage: 'Registrasi Gelombang Reguler', date: '10 Des 2026 – 4 Jan 2027' },
        { stage: 'Submission Proposal, BMC & Model Keuangan', date: 's.d. 6 Jan 2027 (23:59 WIB)' },
        { stage: 'Seleksi Preliminary', date: '7 – 10 Jan 2027' },
        { stage: 'Pengumuman Top 5 Finalis', date: '11 Jan 2027' },
        { stage: 'Online Final (Zoom Pitching)', date: '17 Jan 2027' },
        { stage: 'Pengumuman Pemenang & Offline Awarding', date: '20 & 30 Jan 2027' },
      ],
      registration_url: 'https://league.gdgocipb.com/kategori/business-plan',
      organizer_name: 'GDGoC IPB University',
      contact: 'league.gdgocipb.com · IG @gdgoc.ipb',
      extra_keywords: ['business plan', 'bmc', 'business model canvas', 'financial model', 'startup', 'pitching', 'gdgoc', 'ipb'],
    },
  },

  // =========================================================================
  // 2027-01-11 & 2027-01-12
  // =========================================================================
  {
    id: 'comp-open-agentic-web-2027',
    creator_id: 'curator-cognizant-mit-2027',
    title: 'Open Agentic Web Challenge (Cognizant, MIT NANDA, Mozilla & AWS)',
    description:
      'Kompetisi web development & AI global berhadiah $10,000 USD oleh Cognizant AI Lab bersama MIT Lab NANDA, Mozilla, dan AWS: bangun spesifikasi dan aplikasi browser-based open agentic web.',
    category: 'Web App',
    application_deadline: '2027-01-11T23:00:00+07:00',
    time_commitment: 'Gratis · $10K Prize',
    team_size: 4,
    poster_url: '/posters/competitions/open-agentic-web-2027.png',
    created_at: '2026-12-11T07:55:00+07:00',
    meta: {
      major_division: 'IT & Tech',
      sub_track: 'Web Development & Open Web AI',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Cognizant AI Lab bersama MIT Lab NANDA, Mozilla, dan Amazon Web Services (AWS).',
      prize_pool: '$10,000 USD in cash',
      registration_fee: 'Gratis',
      team_capacity: 'Individu atau Tim',
      location_label: 'Online · Global (Open to Indonesia)',
      rundown: [
        { stage: 'Submission Period', date: '11 Nov 2026 – 11 Jan 2027 (23:00 WIB)' },
        { stage: 'Judging Period', date: '11 – 18 Jan 2027' },
        { stage: 'Winners Announced', date: '19 Jan 2027 (23:00 WIB)' },
      ],
      registration_url: 'https://cognizant-agenticweb.devpost.com/',
      organizer_name: 'Cognizant, MIT NANDA, Mozilla & AWS',
      contact: 'cognizant-agenticweb.devpost.com',
      extra_keywords: ['web dev', 'web development', 'browser', 'mozilla', 'aws', 'mit', 'cognizant', 'ai', 'devpost'],
    },
  },
  {
    id: 'comp-cloud9-jetbrains-2027',
    creator_id: 'curator-cloud9-jetbrains-2027',
    title: "Cloud9 x JetBrains: Sky's The Limit Hackathon 2026/2027",
    description:
      'Hackathon global oleh Cloud9 Esports & JetBrains (bersama GRID) berhadiah $25,000 USD: bangun aplikasi web esports analytics, coaching tools, atau fan experiences.',
    category: 'Hackathon',
    application_deadline: '2027-01-13T02:00:00+07:00',
    time_commitment: 'Gratis · $25K Prize',
    team_size: 4,
    poster_url: '/posters/competitions/cloud9-jetbrains-2027.png',
    created_at: '2026-12-11T07:50:00+07:00',
    meta: {
      major_division: 'IT & Tech',
      sub_track: 'Hackathon / Web & Esports Data',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Cloud9 Esports, Inc. & JetBrains bersama GRID dengan status Managed by Devpost.',
      prize_pool: '$25,000 USD in cash',
      registration_fee: 'Gratis',
      team_capacity: 'Individu atau Tim',
      location_label: 'Online · Global (Open to Indonesia)',
      rundown: [
        { stage: 'Registration & Submission', date: '17 Nov 2026 – 12 Jan 2027 (13 Jan 02:00 WIB)' },
        { stage: 'Judging Period', date: '27 Jan – 3 Feb 2027' },
        { stage: 'Winners Announced', date: '8 Feb 2027' },
      ],
      registration_url: 'https://cloud9.devpost.com/',
      organizer_name: 'Cloud9 x JetBrains',
      contact: 'cloud9.devpost.com',
      extra_keywords: ['jetbrains', 'cloud9', 'esports', 'data analytics', 'game', 'web dev', 'ui/ux', 'hackathon', 'devpost'],
    },
  },

  // =========================================================================
  // 2027-01-15
  // =========================================================================
  {
    id: 'comp-islp-statistical-literacy-2027',
    creator_id: 'curator-islp-2027',
    title: 'Statistical Literacy Poster Competition 2026–2027 (ISLP Indonesia)',
    description:
      'Kompetisi poster visualisasi data statistik nasional untuk mahasiswa D4/S1 sekaligus seleksi resmi Indonesia menuju ISLP International Competition (66th ISI World Statistics Congress).',
    category: 'AI & Data Science',
    application_deadline: '2027-01-15T23:59:59+07:00',
    time_commitment: 'Deadline 15 Jan 2027',
    team_size: 5,
    poster_url: '/posters/competitions/islp-statistical-literacy-2027.png',
    created_at: '2026-12-11T07:45:00+07:00',
    meta: {
      major_division: 'Design & Creative (VCD)',
      sub_track: 'Data Visualization Poster',
      trust_tier: 'verified',
      trust_reason:
        'Seleksi resmi nasional Indonesia menuju International Statistical Literacy Project (ISLP / ISI World Statistics Congress).',
      prize_pool: 'Total Rp2.250.000 + Delegasi Internasional ISLP',
      registration_fee: 'Gratis / Cek panduan IGRIME',
      team_capacity: 'Tim 1–5 mahasiswa (D4/S1)',
      location_label: 'Online · Nasional -> Internasional',
      rundown: [
        { stage: 'Pendaftaran & Pengumpulan Poster', date: 's.d. 15 Jan 2027' },
        { stage: 'Pengumuman Pemenang Nasional', date: '15 Feb 2027' },
      ],
      registration_url: 'https://www.instagram.com/igrime.indo/',
      organizer_name: 'ISLP Indonesia / IGRIME',
      contact: 'IG @igrime.indo · igrimeindonesia@gmail.com · WA +62 823-0246-7179',
      extra_keywords: ['data visualization', 'statistika', 'poster', 'infografis', 'data science', 'islp', 'isi'],
    },
  },

  // =========================================================================
  // 2027-01-25
  // =========================================================================
  {
    id: 'comp-twilio-voice-ai-2027',
    creator_id: 'curator-twilio-2027',
    title: 'Twilio Voice AI Hackathon 2027',
    description:
      'Hackathon global resmi Twilio berhadiah $30,000 USD: bangun real-time conversational Voice AI agents dan aplikasi komunikasi interaktif berbasis Twilio.',
    category: 'AI & Data Science',
    application_deadline: '2027-01-26T08:00:00+07:00',
    time_commitment: 'Gratis · $30K Prize',
    team_size: 4,
    poster_url: '/posters/competitions/twilio-voice-ai-2027.png',
    created_at: '2026-12-11T07:40:00+07:00',
    meta: {
      major_division: 'IT & Tech',
      sub_track: 'Voice AI & API Hackathon',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Twilio Inc. dengan status Managed by Devpost.',
      prize_pool: '$30,000 USD in cash',
      registration_fee: 'Gratis',
      team_capacity: 'Individu atau Tim',
      location_label: 'Online · Global (Open to Indonesia)',
      rundown: [
        { stage: 'Registration & Submission', date: '1 Des 2026 – 25 Jan 2027 (26 Jan 08:00 WIB)' },
        { stage: 'Judging Period', date: '4 – 16 Feb 2027' },
        { stage: 'Winners Announced', date: '19 Feb 2027' },
      ],
      registration_url: 'https://twilio.devpost.com/',
      organizer_name: 'Twilio',
      contact: 'twilio.devpost.com',
      extra_keywords: ['twilio', 'voice ai', 'llm', 'api', 'backend', 'web dev', 'hackathon', 'devpost'],
    },
  },
  {
    id: 'comp-lomba-esai-eropa-2026',
    creator_id: 'curator-gya-eropa-2026',
    title: 'Lomba Esai Eropa 2026 (Global Youth Action)',
    description:
      'Lomba esai nasional individu bagi mahasiswa D3/D4/S1 & umum bertema "Generasi Muda, Inovasi, dan Aksi Nyata untuk Masa Depan yang Berkelanjutan" dengan hadiah trip 6 negara Eropa + uang pembinaan Rp5,75 juta.',
    category: 'PKM / Research Paper',
    application_deadline: '2027-01-25T23:59:59+07:00',
    time_commitment: 'Deadline 25 Jan 2027',
    team_size: 1,
    poster_url: '/posters/competitions/lomba-esai-eropa-2026.png',
    created_at: '2026-12-11T07:35:00+07:00',
    meta: {
      major_division: 'Research & Academic',
      sub_track: 'Youth Innovation Essay',
      trust_tier: 'community',
      trust_reason:
        'Diselenggarakan organisasi kepemudaan independen Global Youth Action (lombaesaieropa.com); bukan penyelenggara kampus .ac.id.',
      prize_pool: 'Trip Gratis 6 Negara Eropa + Uang Pembinaan Rp5,75 Juta',
      registration_fee: 'Berbayar (Last Call — cek website)',
      team_capacity: 'Individu (Mahasiswa & Umum)',
      location_label: 'Online · Nasional',
      rundown: [
        { stage: 'Pendaftaran Last Call', date: 's.d. 25 Jan 2027' },
        { stage: 'Upload Esai', date: 's.d. 28 Jan 2027' },
        { stage: 'Grand Final', date: '17 Feb 2027' },
      ],
      registration_url: 'https://lombaesaieropa.com/',
      organizer_name: 'Global Youth Action',
      contact: 'globalyouthaction.com · IG @globalyouthaction · WA 0851-5900-3331',
      extra_keywords: ['esai', 'eropa', 'sustainability', 'sdgs', 'beasiswa', 'youth'],
    },
  },

  // =========================================================================
  // 2027-01-31
  // =========================================================================
  {
    id: 'comp-jambore-statistika-kim-2027',
    creator_id: 'curator-himasta-unmul-kim-2027',
    title: 'Kompetisi Infografis Mahasiswa (KIM) Jambore Statistika XVI 2027',
    description:
      'Kompetisi infografis nasional bagi tim mahasiswa D3/D4/S1 (2–3 orang satu universitas) oleh HIMASTA FMIPA Universitas Mulawarman bertema "VISTRA: Visualizing Insights through Statistics".',
    category: 'UI/UX & Product Design',
    application_deadline: '2027-01-31T23:59:59+07:00',
    time_commitment: 'Deadline 31 Jan 2027',
    team_size: 3,
    poster_url: '/posters/competitions/jambore-statistika-kim-2027.png',
    created_at: '2026-12-11T07:30:00+07:00',
    meta: {
      major_division: 'Design & Creative (VCD)',
      sub_track: 'Statistical Infographic',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan HIMASTA FMIPA Universitas Mulawarman (statistika.fmipa.unmul.ac.id, edisi ke-XVI).',
      prize_pool: 'Uang pembinaan + Piala + Sertifikat Nasional',
      registration_fee: 'Berbayar (Batch 1 s.d. 27 Des / Batch 2 s.d. 31 Jan)',
      team_capacity: 'Tim 2–3 mahasiswa (1 universitas)',
      location_label: 'Online · Final Luring FMIPA Unmul',
      rundown: [
        { stage: 'Pendaftaran Batch 1', date: 's.d. 27 Des 2026' },
        { stage: 'Pendaftaran Batch 2', date: 's.d. 31 Jan 2027' },
        { stage: 'Final Luring di Universitas Mulawarman', date: '16 Apr 2027' },
      ],
      registration_url: 'https://statistika.fmipa.unmul.ac.id/',
      organizer_name: 'HIMASTA FMIPA Unmul',
      contact: 'IG @jamborestatistika · WA 0852-4813-7079 (Permata)',
      extra_keywords: ['infografis', 'statistika', 'data visualization', 'unmul', 'desain', 'poster'],
    },
  },
  {
    id: 'comp-jambore-statistika-lkti-2027',
    creator_id: 'curator-himasta-unmul-lkti-2027',
    title: 'LKTI Nasional Jambore Statistika XVI 2027',
    description:
      'Lomba Karya Tulis Ilmiah Nasional bagi tim mahasiswa D3/D4/S1 (2–3 orang) oleh HIMASTA FMIPA Universitas Mulawarman bertema "DATAVISTA: Data-Driven Vision for Innovation, Statistics, Technology, and Advancement".',
    category: 'PKM / Research Paper',
    application_deadline: '2027-01-31T23:59:59+07:00',
    time_commitment: 'Abstrak Gratis · 31 Jan',
    team_size: 3,
    poster_url: '/posters/competitions/jambore-statistika-lkti-2027.png',
    created_at: '2026-12-11T07:25:00+07:00',
    meta: {
      major_division: 'Research & Academic',
      sub_track: 'Data & Tech LKTI',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan HIMASTA FMIPA Universitas Mulawarman (statistika.fmipa.unmul.ac.id, edisi ke-XVI).',
      prize_pool: 'Uang pembinaan + Piala + Sertifikat Nasional',
      registration_fee: 'Abstrak Gratis (Full Paper berbayar)',
      team_capacity: 'Tim 2–3 mahasiswa (D3/D4/S1)',
      location_label: 'Online · Final Luring FMIPA Unmul',
      rundown: [
        { stage: 'Pendaftaran & Pengumpulan Abstrak (Gratis)', date: 's.d. 31 Jan 2027' },
        { stage: 'Pengumpulan Full Paper', date: '11 – 28 Feb 2027' },
        { stage: 'Final Luring di FMIPA Unmul', date: '16 Apr 2027' },
      ],
      registration_url: 'https://statistika.fmipa.unmul.ac.id/',
      organizer_name: 'HIMASTA FMIPA Unmul',
      contact: 'IG @jamborestatistika · WA 0813-4472-0647 (Prabu)',
      extra_keywords: ['lkti', 'statistika', 'data science', 'teknologi', 'unmul', 'abstrak gratis'],
    },
  },
  {
    id: 'comp-kaligrafi-posca-2027',
    creator_id: 'curator-posca-2027',
    title: 'Lomba Kaligrafi Arab POSCA 2027 (Uniball Indonesia)',
    description:
      'Kompetisi seni kaligrafi gratis berhadiah uang tunai Rp5 juta dan produk POSCA oleh Uniball Indonesia: Kaligrafi Hiasan Mushaf Khat Naskhi (QS Al-Baqarah: 183) media min. 60×40 cm.',
    category: 'Content & Media Production',
    application_deadline: '2027-01-31T23:59:59+07:00',
    time_commitment: 'Gratis · Rp5 Juta',
    team_size: 1,
    poster_url: '/posters/competitions/kaligrafi-posca-2027.png',
    created_at: '2026-12-11T07:20:00+07:00',
    meta: {
      major_division: 'Design & Creative (VCD)',
      sub_track: 'Calligraphy & Fine Art',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan brand internasional POSCA / Mitsubishi Pencil (Uniball Indonesia, @uniball_indonesia).',
      prize_pool: 'Rp5.000.000 + Produk POSCA',
      registration_fee: 'Gratis',
      team_capacity: 'Individu (Mahasiswa & Umum)',
      location_label: 'Nasional · Pengiriman Karya',
      rundown: [
        { stage: 'Periode Lomba & Pengumpulan Karya', date: '21 Okt 2026 – 31 Jan 2027' },
      ],
      registration_url: 'https://qrfy.io/4s07cQUOfi',
      organizer_name: 'POSCA / Uniball Indonesia',
      contact: 'IG @uniball_indonesia',
      extra_keywords: ['kaligrafi', 'seni rupa', 'fine art', 'posca', 'uniball', 'ilustrasi'],
    },
  },

  // =========================================================================
  // 2027-02-28 (Apple Swift Student Challenge 2027)
  // =========================================================================
  {
    id: 'comp-swift-student-challenge-2027',
    creator_id: 'curator-apple-ssc-2027',
    title: 'Apple Swift Student Challenge 2027',
    description:
      'Kompetisi coding & desain aplikasi global resmi Apple bagi mahasiswa: bangun app playground atau aplikasi Xcode orisinal untuk iOS, iPadOS, macOS, atau visionOS (window pengumpulan 8–28 Feb 2027).',
    category: 'Mobile App',
    application_deadline: '2027-03-01T14:59:59+07:00',
    time_commitment: 'Gratis · WWDC Apple Park',
    team_size: 1,
    poster_url: '/posters/competitions/swift-student-challenge-2027.jpg',
    created_at: '2026-12-11T07:15:00+07:00',
    meta: {
      major_division: 'IT & Tech',
      sub_track: 'Mobile App / UI & Swift Dev',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Apple Inc. melalui portal developer.apple.com/swift-student-challenge/.',
      prize_pool: '1-Year Apple Dev Program + Exclusive Merch + WWDC Apple Park Trip (Distinguished)',
      registration_fee: 'Gratis',
      team_capacity: 'Individu (Mahasiswa aktif)',
      location_label: 'Online · Global (Apple Developer)',
      rundown: [
        { stage: 'Persiapan & Build App Playground', date: 'Sekarang – 7 Feb 2027' },
        { stage: 'Submission Window Dibuka', date: '8 – 28 Feb 2027 (11:59 PM PST)' },
      ],
      registration_url: 'https://developer.apple.com/swift-student-challenge/',
      organizer_name: 'Apple Developer',
      contact: 'developer.apple.com/swift-student-challenge/',
      extra_keywords: ['apple', 'swift', 'ios', 'mobile app', 'ui/ux', 'xcode', 'wwdc', 'app dev'],
    },
  },

  // =========================================================================
  // CAMPUS EVENTS & COMPETITIONS — NEAR UNIVERSITAS CIPUTRA / JAWA TIMUR & NATIONAL
  // =========================================================================
  {
    id: 'comp-unmute-poster-2027',
    creator_id: 'curator-perisai-unmute-poster-2027',
    title: 'UNMUTE 2027 — Kompetisi Poster Nasional (ITB, Unpad, UPI, Unpar)',
    description:
      'Kompetisi poster nasional oleh PERISAI (kolaborasi Satgas Antikekerasan Interkampus ITB, Unpad, UPI, dan Unpar) dengan total hadiah Rp42.000.000. Terbuka bagi mahasiswa seluruh Indonesia.',
    category: 'Design & Creative',
    application_deadline: '2026-12-25T23:59:59+07:00',
    time_commitment: 'Total Hadiah Rp42 Juta · 25 Des',
    team_size: 1,
    poster_url: '/posters/competitions/unmute-poster-2027.svg',
    created_at: '2026-12-16T09:00:00+07:00',
    meta: {
      major_division: 'Design & Creative (VCD)',
      sub_track: 'Poster & Visual Campaign',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan PERISAI (kolaborasi Satgas PPK ITB, Unpad, UPI, dan Unpar) melalui itb.ac.id & bit.ly/UnmuteRegister27.',
      prize_pool: 'Total Hadiah Rp42.000.000 (seluruh cabang UNMUTE 2027)',
      registration_fee: 'Cek TOR resmi (bit.ly/UnmuteTOR27)',
      team_capacity: 'Individu / Tim Mahasiswa & Umum',
      location_label: 'Online · Nasional (ITB, Unpad, UPI, Unpar)',
      rundown: [
        { stage: 'Pendaftaran Peserta', date: '25 Nov – 25 Des 2026' },
        { stage: 'Batas Akhir Pengumpulan Karya', date: '31 Jan 2027' },
        { stage: 'Pengumuman Pemenang', date: '3 Apr 2027' },
      ],
      registration_url: 'https://bit.ly/UnmuteRegister27',
      organizer_name: 'PERISAI (ITB · Unpad · UPI · Unpar)',
      contact: 'IG @unmute2027 · bit.ly/UnmuteTOR27',
      extra_keywords: ['unmute', 'perisai', 'itb', 'unpad', 'upi', 'unpar', 'poster', 'kampanye visual'],
    },
  },
  {
    id: 'comp-unmute-esai-2027',
    creator_id: 'curator-perisai-unmute-esai-2027',
    title: 'UNMUTE 2027 — Kompetisi Esai Nasional (ITB, Unpad, UPI, Unpar)',
    description:
      'Kompetisi esai nasional oleh PERISAI (kolaborasi Satgas Antikekerasan Interkampus ITB, Unpad, UPI, dan Unpar) bertema Unite Against Violence dengan total hadiah Rp42.000.000.',
    category: 'Research & Academic',
    application_deadline: '2026-12-25T23:59:59+07:00',
    time_commitment: 'Total Hadiah Rp42 Juta · 25 Des',
    team_size: 1,
    poster_url: '/posters/competitions/unmute-esai-2027.svg',
    created_at: '2026-12-16T08:55:00+07:00',
    meta: {
      major_division: 'Research & Academic',
      sub_track: 'Esai Nasional & Kebijakan Kampus',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan PERISAI (kolaborasi Satgas PPK ITB, Unpad, UPI, dan Unpar) melalui itb.ac.id & bit.ly/UnmuteRegister27.',
      prize_pool: 'Total Hadiah Rp42.000.000 (seluruh cabang UNMUTE 2027)',
      registration_fee: 'Cek TOR resmi (bit.ly/UnmuteTOR27)',
      team_capacity: 'Individu / Tim Mahasiswa & Umum',
      location_label: 'Online · Nasional (ITB, Unpad, UPI, Unpar)',
      rundown: [
        { stage: 'Pendaftaran Peserta', date: '25 Nov – 25 Des 2026' },
        { stage: 'Batas Akhir Pengumpulan Karya', date: '31 Jan 2027' },
        { stage: 'Pengumuman Pemenang', date: '3 Apr 2027' },
      ],
      registration_url: 'https://bit.ly/UnmuteRegister27',
      organizer_name: 'PERISAI (ITB · Unpad · UPI · Unpar)',
      contact: 'IG @unmute2027 · bit.ly/UnmuteTOR27',
      extra_keywords: ['unmute', 'perisai', 'itb', 'unpad', 'upi', 'unpar', 'esai', 'essay'],
    },
  },
  {
    id: 'comp-unmute-film-2027',
    creator_id: 'curator-perisai-unmute-film-2027',
    title: 'UNMUTE 2027 — Kompetisi Film Pendek Nasional (ITB, Unpad, UPI, Unpar)',
    description:
      'Kompetisi film pendek nasional oleh PERISAI (ITB, Unpad, UPI, Unpar) bertema Unite Against Violence dengan total hadiah Rp42.000.000. Cocok untuk tim produksi film & komunikasi kampus.',
    category: 'Media & Video',
    application_deadline: '2026-12-25T23:59:59+07:00',
    time_commitment: 'Total Hadiah Rp42 Juta · 25 Des',
    team_size: 4,
    poster_url: '/posters/competitions/unmute-film-2027.svg',
    created_at: '2026-12-16T08:50:00+07:00',
    meta: {
      major_division: 'Communication & Media',
      sub_track: 'Film Pendek & Sinematografi',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan PERISAI (kolaborasi Satgas PPK ITB, Unpad, UPI, dan Unpar) melalui itb.ac.id & bit.ly/UnmuteRegister27.',
      prize_pool: 'Total Hadiah Rp42.000.000 (seluruh cabang UNMUTE 2027)',
      registration_fee: 'Cek TOR resmi (bit.ly/UnmuteTOR27)',
      team_capacity: 'Tim Produksi Mahasiswa & Umum',
      location_label: 'Online · Nasional (ITB, Unpad, UPI, Unpar)',
      rundown: [
        { stage: 'Pendaftaran Peserta', date: '25 Nov – 25 Des 2026' },
        { stage: 'Batas Akhir Pengumpulan Karya', date: '31 Jan 2027' },
        { stage: 'Pengumuman Pemenang', date: '3 Apr 2027' },
      ],
      registration_url: 'https://bit.ly/UnmuteRegister27',
      organizer_name: 'PERISAI (ITB · Unpad · UPI · Unpar)',
      contact: 'IG @unmute2027 · bit.ly/UnmuteTOR27',
      extra_keywords: ['unmute', 'perisai', 'itb', 'film pendek', 'short film', 'sinematografi', 'video'],
    },
  },
  {
    id: 'comp-lokasi-12-ou-festival-2026',
    creator_id: 'curator-ou-lokasi-2026',
    title: 'LOKASI 12 — LKTI Nasional OU Festival 12 (2026/2027)',
    description:
      'Lomba Karya Tulis Ilmiah Nasional bagian dari OU Festival 12 bagi tim mahasiswa (2–3 orang dari perguruan tinggi yang sama) untuk menawarkan gagasan solutif isu sosial & pembangunan.',
    category: 'Research & Academic',
    application_deadline: '2026-12-29T23:59:59+07:00',
    time_commitment: 'Full Paper s.d. 29 Des 2026',
    team_size: 3,
    poster_url: '/posters/competitions/lokasi-12-ou-festival-2026.svg',
    created_at: '2026-12-16T08:45:00+07:00',
    meta: {
      major_division: 'Research & Academic',
      sub_track: 'LKTI Nasional',
      trust_tier: 'community',
      trust_reason:
        'Penyelenggara independen Olimp Update Group (ou-festival.com); bukan akun .ac.id/.go.id sehingga tidak diberi lencana terverifikasi.',
      prize_pool: 'Uang Pembinaan Jutaan Rupiah + Medali + Sertifikat Nasional',
      registration_fee: 'Rp60.000 (s.d. 20 Des) / Rp75.000 (21–29 Des 2026) per tim',
      team_capacity: 'Tim 2–3 Mahasiswa (1 Perguruan Tinggi)',
      location_label: 'Online · Nasional',
      rundown: [
        { stage: 'Pengumpulan Full Paper', date: '3 – 29 Des 2026' },
        { stage: 'Pengumuman Finalis', date: '3 Jan 2027' },
        { stage: 'Presentasi Final Jenjang Mahasiswa', date: '17 Jan 2027' },
        { stage: 'Pengumuman Pemenang Nasional', date: '31 Jan 2027' },
      ],
      registration_url: 'https://www.ou-festival.com',
      organizer_name: 'Olimp Update Group (OU Festival 12)',
      contact: 'ou-festival.com',
      extra_keywords: ['lokasi 12', 'ou festival', 'lkti', 'karya tulis ilmiah', 'full paper'],
    },
  },
  {
    id: 'comp-narasi-2027',
    creator_id: 'curator-narasi-2027',
    title: 'NARASI 2027 — National Academic Research & Essay Competition',
    description:
      'Lomba esai ilmiah nasional daring oleh Yayasan Inteleksa Tuas Indonesia bertema "Transformasi Gagasan, Akselerasi Perubahan" dengan 8 subtema: Teknologi, Ekonomi, Lingkungan, Kesehatan, Pendidikan, Pertanian, Pariwisata, serta Hukum & Sospol.',
    category: 'Research & Academic',
    application_deadline: '2027-01-05T23:59:59+07:00',
    time_commitment: 'Daftar s.d. 5 Jan 2027',
    team_size: 2,
    poster_url: '/posters/competitions/narasi-2027.svg',
    created_at: '2026-12-16T08:40:00+07:00',
    meta: {
      major_division: 'Research & Academic',
      sub_track: 'Esai Ilmiah Nasional (8 Subtema)',
      trust_tier: 'community',
      trust_reason:
        'Diselenggarakan Yayasan Inteleksa Tuas Indonesia (lembaga independen, bukan .ac.id/.go.id).',
      prize_pool: 'Uang Tunai + Medali + E-Sertifikat + Slot Finalis Nasional',
      registration_fee: 'Berbayar (cek guidebook resmi)',
      team_capacity: 'Individu / Tim Mahasiswa Nasional',
      location_label: 'Online · Nasional',
      rundown: [
        { stage: 'Batas Akhir Pendaftaran', date: '5 Jan 2027' },
        { stage: 'Batas Akhir Pengumpulan Esai', date: '15 Jan 2027' },
      ],
      registration_url: 'https://kabarlomba.com',
      organizer_name: 'Yayasan Inteleksa Tuas Indonesia',
      contact: 'kabarlomba.com (NARASI 2027)',
      extra_keywords: ['narasi 2027', 'esai ilmiah', 'teknologi', 'ekonomi', 'lingkungan', 'hukum'],
    },
  },
  {
    id: 'comp-einstein-science-olimnus-2027',
    creator_id: 'curator-olimnus-einstein-2027',
    title: 'Einstein Science Competition 2027 (Olimnus)',
    description:
      'Olimpiade sains & kompetisi akademik nasional daring oleh Olimnus bagi pelajar dan mahasiswa Indonesia dengan berbagai bidang keilmuan.',
    category: 'Research & Academic',
    application_deadline: '2027-01-05T23:59:59+07:00',
    time_commitment: 'Daftar s.d. 5 Jan 2027',
    team_size: 1,
    poster_url: '/posters/competitions/einstein-science-olimnus-2027.svg',
    created_at: '2026-12-16T08:35:00+07:00',
    meta: {
      major_division: 'Research & Academic',
      sub_track: 'Olimpiade Sains & Akademik',
      trust_tier: 'community',
      trust_reason:
        'Diselenggarakan platform kompetisi independen Olimnus (olimnus.id); bukan institusi .ac.id/.go.id.',
      prize_pool: 'Medali + Sertifikat Nasional + Penghargaan Juara',
      registration_fee: 'Tersedia jalur gratis/berbayar (cek olimnus.id)',
      team_capacity: 'Individu (Mahasiswa & Pelajar)',
      location_label: 'Online · Nasional',
      rundown: [
        { stage: 'Periode Pendaftaran', date: '10 Des 2026 – 5 Jan 2027' },
      ],
      registration_url: 'https://olimnus.id',
      organizer_name: 'Olimnus Indonesia',
      contact: 'olimnus.id',
      extra_keywords: ['einstein', 'science', 'olimpiade', 'sains', 'olimnus'],
    },
  },
  {
    id: 'comp-diamond-challenge-2027',
    creator_id: 'curator-diamond-challenge-2027',
    title: 'Diamond Challenge Business Competition 2027 (International)',
    description:
      'Kompetisi business plan & social innovation internasional oleh Horn Entrepreneurship (University of Delaware) yang terbuka bagi tim dari Indonesia dengan jalur Business Innovation dan Social Innovation.',
    category: 'Business Case / Plan',
    application_deadline: '2027-01-14T23:59:59+07:00',
    time_commitment: 'Global Pitch · 14 Jan 2027',
    team_size: 4,
    poster_url: '/posters/competitions/diamond-challenge-2027.svg',
    created_at: '2026-12-16T08:30:00+07:00',
    meta: {
      major_division: 'Business & Management (IBM)',
      sub_track: 'Business & Social Innovation Pitch',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Horn Entrepreneurship, University of Delaware melalui diamondchallenge.org.',
      prize_pool: 'International Cash Awards & Summit Invitations',
      registration_fee: 'Gratis (pendaftaran online resmi)',
      team_capacity: 'Tim 2–4 Orang (Internasional)',
      location_label: 'Online · Global (University of Delaware)',
      rundown: [
        { stage: 'Submission Deadline', date: '14 Jan 2027' },
      ],
      registration_url: 'https://diamondchallenge.org',
      organizer_name: 'Horn Entrepreneurship · University of Delaware',
      contact: 'diamondchallenge.org',
      extra_keywords: ['diamond challenge', 'business plan', 'social innovation', 'pitch', 'entrepreneurship', 'startup'],
    },
  },
  {
    id: 'comp-wise-uniwara-2027',
    creator_id: 'curator-wise-uniwara-2027',
    title: 'WISE Competition 2027 — Esai Ekonomi Nasional (Uniwara Jatim)',
    description:
      'Wiranegara National Essay on Economics Education 2027 oleh Universitas PGRI Wiranegara (Pasuruan, Jawa Timur — sekitar 1 jam dari Universitas Ciputra Surabaya). Fokus isu pendidikan & ekonomi nasional.',
    category: 'Research & Academic',
    application_deadline: '2027-01-16T23:59:59+07:00',
    time_commitment: 'Rp15rb · 16 Jan 2027',
    team_size: 1,
    poster_url: '/posters/competitions/wise-uniwara-2027.svg',
    created_at: '2026-12-16T08:25:00+07:00',
    meta: {
      major_division: 'Business & Management (IBM)',
      sub_track: 'Esai Ekonomi & Pendidikan',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Universitas PGRI Wiranegara (Uniwara), perguruan tinggi terakreditasi di Pasuruan, Jawa Timur.',
      prize_pool: 'Uang Pembinaan + Sertifikat (5 Peserta Terbaik)',
      registration_fee: 'Mulai Rp15.000 / esai',
      team_capacity: 'Individu (Mahasiswa Nasional)',
      location_label: 'Online · Pasuruan, Jawa Timur (Dekat UC Surabaya)',
      near_uc: true,
      rundown: [
        { stage: 'Batas Pendaftaran Gelombang Terakhir', date: 's.d. 16 Jan 2027' },
      ],
      registration_url: 'https://uniwara.ac.id',
      organizer_name: 'Universitas PGRI Wiranegara (Uniwara)',
      contact: 'uniwara.ac.id · kabarlomba.com',
      extra_keywords: ['wise', 'uniwara', 'pasuruan', 'jawa timur', 'surabaya', 'ekonomi', 'esai', 'ibm'],
    },
  },
  {
    id: 'comp-alepo-umm-2027',
    creator_id: 'curator-alepo-umm-2027',
    title: 'ALEPO 2026/2027 — Debat Bahasa Arab Nasional (UMM Malang)',
    description:
      'Al-Arabiyah Festival Expo (ALEPO) oleh Prodi Pendidikan Bahasa Arab FAI Universitas Muhammadiyah Malang (UMM, Jawa Timur) dengan cabang Debat Bahasa Arab S1 sistem Asian Parliamentary Debate.',
    category: 'Research & Academic',
    application_deadline: '2027-01-20T23:59:59+07:00',
    time_commitment: 'UMM Malang · 20 Jan 2027',
    team_size: 3,
    poster_url: '/posters/competitions/alepo-umm-2027.svg',
    created_at: '2026-12-16T08:20:00+07:00',
    meta: {
      major_division: 'Communication & Media',
      sub_track: 'Debat Bahasa Arab (Asian Parliamentary)',
      trust_tier: 'verified',
      trust_reason:
        'Resmi diselenggarakan Prodi Pendidikan Bahasa Arab FAI Universitas Muhammadiyah Malang melalui pba.umm.ac.id.',
      prize_pool: 'Uang Pembinaan + Medali Juara 1–15 + Sertifikat + Kelas Khusus HPI Komda Jatim',
      registration_fee: 'Cek panduan resmi (pba.umm.ac.id)',
      team_capacity: 'Tim Mahasiswa S1 (Asian Parliamentary Debate)',
      location_label: 'Universitas Muhammadiyah Malang (Jawa Timur · Dekat UC)',
      near_uc: true,
      rundown: [
        { stage: 'Pendaftaran Gelombang 1', date: '15 – 31 Des 2026' },
        { stage: 'Pendaftaran Gelombang 2', date: '1 – 20 Jan 2027' },
        { stage: 'Pelaksanaan Puncak di Kampus UMM', date: 'Akhir Jan – Feb 2027' },
      ],
      registration_url: 'https://pba.umm.ac.id',
      organizer_name: 'Prodi PBA FAI Universitas Muhammadiyah Malang (UMM)',
      contact: 'pba.umm.ac.id · alepo2026.carrd.co',
      extra_keywords: ['alepo', 'umm', 'malang', 'jawa timur', 'debat', 'bahasa arab', 'parliamentary'],
    },
  },
  {
    id: 'comp-golden-quill-2027',
    creator_id: 'curator-golden-quill-2027',
    title: 'Golden Quill 2027 — National Essay Competition',
    description:
      'Kompetisi esai nasional oleh Aksa Inovasi Indonesia & Pusbisnas untuk mahasiswa D3/D4/S1, pelajar, dan umum (usia 15–27 tahun) dengan penghargaan Best Paper, Special Distinction, dan publikasi karya.',
    category: 'Research & Academic',
    application_deadline: '2027-01-30T23:59:59+07:00',
    time_commitment: 'Rp15rb · 30 Jan 2027',
    team_size: 1,
    poster_url: '/posters/competitions/golden-quill-2027.svg',
    created_at: '2026-12-16T08:15:00+07:00',
    meta: {
      major_division: 'Research & Academic',
      sub_track: 'Esai Nasional & Publikasi',
      trust_tier: 'community',
      trust_reason:
        'Diselenggarakan lembaga independen Aksa Inovasi Indonesia & Pusbisnas (bukan .ac.id/.go.id).',
      prize_pool: 'Uang Tunai + Best Paper + Special Distinction + Sertifikat & Publikasi',
      registration_fee: 'Mulai Rp15.000 / karya',
      team_capacity: 'Individu (Mahasiswa D3/D4/S1 & Umum 15–27 th)',
      location_label: 'Online · Nasional',
      rundown: [
        { stage: 'Batas Akhir Pendaftaran & Pengumpulan', date: '30 Jan 2027' },
      ],
      registration_url: 'https://kabarlomba.com',
      organizer_name: 'Aksa Inovasi Indonesia & Pusbisnas',
      contact: 'kabarlomba.com (Golden Quill 2027)',
      extra_keywords: ['golden quill', 'esai', 'essay', 'best paper', 'publikasi'],
    },
  },
  {
    id: 'comp-uc-color-run-2027',
    creator_id: 'curator-uc-color-run-2027',
    university_id: 'univ-ciputra',
    title: 'UC Color Run 2027 — Universitas Ciputra Surabaya',
    description:
      'Festival lari tahunan resmi Universitas Ciputra Surabaya di kawasan CitraLand CBD Boulevard dengan pilihan kategori 3K, 5K, dan 10K, color powder party, panggung DJ/musik, doorprize, serta bazar UMKM mahasiswa.',
    category: 'Campus Event',
    application_deadline: '2027-03-28T23:59:59+07:00',
    time_commitment: '3K / 5K / 10K · Race 11 Apr 2027',
    team_size: 1,
    poster_url: '/posters/competitions/uc-color-run-2027.svg',
    created_at: '2026-12-16T09:05:00+07:00',
    meta: {
      major_division: 'Communication & Media',
      sub_track: 'Campus Festival, Fun Run & UMKM Bazaar',
      trust_tier: 'verified',
      trust_reason:
        'Event kampus resmi Universitas Ciputra Surabaya melalui situs pendaftaran uccolorrun.com.',
      prize_pool: 'Jersey + BIB + Medali Finisher + Color Powder + Doorprize & Music Stage',
      registration_fee: 'Rp150.000 – Rp250.000 (3K / 5K / 10K, tersedia Early Bird)',
      team_capacity: 'Individu / Komunitas & Mahasiswa',
      location_label: 'Universitas Ciputra, CitraLand CBD Boulevard, Surabaya',
      near_uc: true,
      rundown: [
        { stage: 'Open Registration (Early Bird & Normal)', date: '5 Des 2026 – 28 Mar 2027' },
        { stage: 'Race Day, Color Party & Bazar UMKM', date: '11 Apr 2027' },
      ],
      registration_url: 'https://uccolorrun.com',
      organizer_name: 'Universitas Ciputra Surabaya',
      contact: 'uccolorrun.com',
      extra_keywords: ['uc', 'universitas ciputra', 'ciputra', 'surabaya', 'citraland', 'color run', 'fun run', '3k', '5k', '10k', 'festival', 'umkm'],
    },
  },
];

export const CURATED_INDONESIAN_COMPETITIONS: ProjectWithRoles[] =
  COMPETITION_SEEDS.map(createCuratedCompetition);

/**
 * Returns only upcoming (non-expired) curated competitions, sorted
 * chronologically by soonest registration deadline first.
 */
export function getActiveCuratedCompetitions(nowMs = Date.now()): ProjectWithRoles[] {
  return CURATED_INDONESIAN_COMPETITIONS.filter(
    (competition) => !isProjectExpired(competition, nowMs)
  ).sort((a, b) => {
    const aMs = parseProjectDeadlineMs(a.application_deadline) ?? Number.POSITIVE_INFINITY;
    const bMs = parseProjectDeadlineMs(b.application_deadline) ?? Number.POSITIVE_INFINITY;
    return aMs - bMs;
  });
}

export function getCuratedCompetitionById(id: string): ProjectWithRoles | null {
  return CURATED_INDONESIAN_COMPETITIONS.find((competition) => competition.id === id) ?? null;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value.trim());
}

function fnv1a32(input: string, seed: number): number {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/**
 * Deterministically maps a static curated competition ID (e.g. `curated-comp-...`)
 * into a valid RFC-4122 v5-formatted UUID so admin edits persist cleanly in
 * `organizations_or_projects` and automatically override the static seed.
 */
export function curatedIdToUuid(curatedId: string): string {
  const key = curatedId.trim();
  if (isUuid(key)) return key.toLowerCase();
  const h1 = fnv1a32(`sf:curated:1:${key}`, 0x811c9dc5);
  const h2 = fnv1a32(`sf:curated:2:${key}`, 0x811c9dc5);
  const h3 = fnv1a32(`sf:curated:3:${key}`, 0x811c9dc5);
  const h4 = fnv1a32(`sf:curated:4:${key}`, 0x811c9dc5);
  const hex =
    h1.toString(16).padStart(8, '0') +
    h2.toString(16).padStart(8, '0') +
    h3.toString(16).padStart(8, '0') +
    h4.toString(16).padStart(8, '0');
  const part1 = hex.slice(0, 8);
  const part2 = hex.slice(8, 12);
  const part3 = `5${hex.slice(13, 16)}`;
  const variantNibble = ((parseInt(hex.slice(16, 17), 16) & 0x3) | 0x8).toString(16);
  const part4 = `${variantNibble}${hex.slice(17, 20)}`;
  const part5 = hex.slice(20, 32);
  return `${part1}-${part2}-${part3}-${part4}-${part5}`;
}

/**
 * Builds a single lowercase searchable string across all competition metadata
 * (keywords, major division, sub-track, prize pool, fee, team capacity,
 * location, organizer, and rundown stages) for instant client-side search.
 */
export function getCompetitionSearchText(meta?: CompetitionMeta | null): string {
  if (!meta) return '';
  return [
    meta.major_division,
    meta.sub_track,
    meta.organizer_name,
    meta.location_label,
    meta.prize_pool,
    meta.registration_fee,
    meta.team_capacity,
    meta.trust_tier,
    meta.trust_reason,
    ...meta.keywords,
    ...meta.rundown.map((item) => `${item.stage} ${item.date}`),
  ]
    .join(' ')
    .toLowerCase();
}
