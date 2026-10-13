export type ProjectCategory = 'Student Project' | 'Club/UKM' | 'Campus Event';
export type ProjectStatus = 'Open' | 'Closed';
export type RoleStatus = 'Open' | 'Filled';
export type ApplicationStatus = 'Pending' | 'Accepted' | 'Rejected';

export interface Profile {
  id: string;
  full_name: string;
  major: string;
  cohort_year: number;
  skill_tags: string[];
  bio: string | null;
  portfolio_url: string | null;
  created_at?: string;
}

export interface Project {
  id: string;
  creator_id: string;
  title: string;
  description: string;
  category: ProjectCategory;
  status: ProjectStatus;
  created_at: string;
  creator?: Profile;
}

export interface RoleNeeded {
  id: string;
  project_id: string;
  role_title: string;
  required_skills: string[];
  status: RoleStatus;
  created_at: string;
}

export interface Application {
  id: string;
  role_id: string;
  applicant_id: string;
  message: string;
  status: ApplicationStatus;
  created_at: string;
}

export interface ProjectWithRoles extends Project {
  roles: RoleNeeded[];
}

export interface ApplicationWithDetails extends Application {
  role?: RoleNeeded;
  project?: Project;
  applicant?: Profile;
}

export interface SmartMatchResult {
  scorePercentage: number;
  matchedCount: number;
  totalCount: number;
  matchedSkills: string[];
  missingSkills: string[];
  matchLevel: 'perfect' | 'strong' | 'moderate' | 'low' | 'none';
}
