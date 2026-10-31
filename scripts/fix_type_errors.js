const fs = require('fs');
const path = require('path');

function updateFile(filePath, updater) {
  const fullPath = path.resolve(filePath);
  let content = fs.readFileSync(fullPath, 'utf8');
  const isCRLF = content.includes('\r\n');
  const normalized = isCRLF ? content.replace(/\r\n/g, '\n') : content;
  
  const updated = updater(normalized);
  if (updated === normalized) {
    console.log(`[NO CHANGE] ${filePath}`);
    return false;
  }
  
  const finalContent = isCRLF ? updated.replace(/\n/g, '\r\n') : updated;
  fs.writeFileSync(fullPath, finalContent, 'utf8');
  console.log(`[UPDATED] ${filePath}`);
  return true;
}

// 1. ApplicantReviewModal.tsx
updateFile('src/components/ApplicantReviewModal.tsx', (code) => {
  let res = code;

  // Fix ApplicantReviewModalProps and component signature
  const targetInterface = `interface ApplicantReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: ApplicationWithDetails | null;
  onStatusUpdated: () => void;
}`;

  const replInterface = `export interface ApplicantReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: ApplicationWithDetails | null;
  onStatusUpdated: (newStatus: ApplicationStatus) => void;
}`;

  if (res.includes(targetInterface)) {
    res = res.replace(targetInterface, replInterface);
  }

  const targetCompSig = `export function ApplicantReviewModal({
  isOpen,
  onClose,
  application,
  onStatusUpdated,
}: ApplicantReviewModalProps & { onStatusUpdated: (newStatus: ApplicationStatus) => void }) {`;

  const replCompSig = `export function ApplicantReviewModal({
  isOpen,
  onClose,
  application,
  onStatusUpdated,
}: ApplicantReviewModalProps) {`;

  if (res.includes(targetCompSig)) {
    res = res.replace(targetCompSig, replCompSig);
  }

  return res;
});

// 2. src/lib/supabaseClient.ts
updateFile('src/lib/supabaseClient.ts', (code) => {
  let res = code;

  // Change cascading role update from 'Closed' to 'Filled'
  const targetSupaCascade = `      if (status === 'Closed') {
        const { error: roleErr } = await supabase
          .from('roles_needed')
          .update({ status: 'Closed' })
          .eq('project_id', projectId);
        if (roleErr) console.error('Error cascading project closure to roles:', roleErr);
      }`;

  const replSupaCascade = `      if (status === 'Closed') {
        const { error: roleErr } = await supabase
          .from('roles_needed')
          .update({ status: 'Filled' })
          .eq('project_id', projectId);
        if (roleErr) console.error('Error cascading project closure to roles:', roleErr);
      }`;

  if (res.includes(targetSupaCascade)) {
    res = res.replace(targetSupaCascade, replSupaCascade);
  }

  const targetLocalCascade = `      if (status === 'Closed') {
        const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
        roles.forEach((r) => {
          if (r.project_id === projectId) {
            r.status = 'Closed';
          }
        });
        setLocalItem(STORAGE_KEY_ROLES, roles);
      }`;

  const replLocalCascade = `      if (status === 'Closed') {
        const roles = getLocalItem<RoleNeeded[]>(STORAGE_KEY_ROLES, INITIAL_ROLES);
        roles.forEach((r) => {
          if (r.project_id === projectId) {
            r.status = 'Filled';
          }
        });
        setLocalItem(STORAGE_KEY_ROLES, roles);
      }`;

  if (res.includes(targetLocalCascade)) {
    res = res.replace(targetLocalCascade, replLocalCascade);
  }

  return res;
});

// 3. src/app/projects/[id]/page.tsx
updateFile('src/app/projects/[id]/page.tsx', (code) => {
  let res = code;

  const targetBadge = `                      {!isProjectOpen
                        ? 'Project Closed'
                        : role.status === 'Filled'
                        ? 'Position Filled'
                        : role.status === 'Closed'
                        ? 'Position Closed'
                        : 'Open'}`;

  const replBadge = `                      {!isProjectOpen
                        ? 'Project Closed'
                        : role.status === 'Filled'
                        ? 'Position Filled'
                        : 'Open'}`;

  if (res.includes(targetBadge)) {
    res = res.replace(targetBadge, replBadge);
  }

  const targetRightBtn = `{!project || project.status !== 'Open' ? 'Project Closed' : role.status === 'Filled' ? 'Position Filled' : 'Position Closed'}`;
  const replRightBtn = `{!project || project.status !== 'Open' ? 'Project Closed' : 'Position Filled'}`;

  if (res.includes(targetRightBtn)) {
    res = res.replace(targetRightBtn, replRightBtn);
  }

  return res;
});
