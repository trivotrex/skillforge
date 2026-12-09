import type { Metadata } from 'next';
import ProjectDetailClient from './ProjectDetailClient';
import { getShareableProjectById } from '@/lib/ogData';
import { buildSocialMetadata } from '@/lib/seo';

interface ProjectPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { id } = await params;
  const project = await getShareableProjectById(id);

  if (!project) {
    return buildSocialMetadata({
      title: 'Campus Project & Open Roles | SkillForge',
      description: 'Explore open campus project roles and collaborate with verified university teammates on SkillForge.',
      path: `/projects/${encodeURIComponent(id)}`,
      imagePath: '/og/opportunities.png?v=3',
    });
  }

  const openRoles = (project.roles ?? []).filter((r) => r.status === 'Open');
  const roleTitles = openRoles
    .slice(0, 3)
    .map((r) => r.role_title)
    .join(', ');
  const univShort = project.university?.short_name || 'Campus';
  const roleSummary =
    openRoles.length > 0
      ? `${openRoles.length} open role${openRoles.length === 1 ? '' : 's'} (${roleTitles})`
      : `${project.category} on SkillForge`;

  const description = project.description
    ? `${roleSummary} at ${project.university?.name || univShort} — ${project.description.replace(/\s+/g, ' ').trim().slice(0, 140)}`
    : `${roleSummary} at ${project.university?.name || univShort}. Apply with skill matching on SkillForge.`;

  return buildSocialMetadata({
    title: `${project.title} (${univShort}) — ${project.category} | SkillForge`,
    description,
    path: `/projects/${encodeURIComponent(id)}`,
    imagePath: `/api/og?type=project&id=${encodeURIComponent(id)}`,
    imageAlt: `${project.title} — ${roleSummary}`,
  });
}

export default function ProjectDetailPage() {
  return <ProjectDetailClient />;
}
