-- Removes leftover TEST/QA-flow filler rows from the board.
-- Safe to re-run. Real projects, roles, and applications are untouched.

DELETE FROM public.application_messages
WHERE application_id IN (
  SELECT a.id
  FROM public.applications a
  JOIN public.roles_needed r ON r.id = a.role_id
  JOIN public.organizations_or_projects p ON p.id = r.project_id
  WHERE a.message ILIKE '%TEST%'
     OR r.role_title ILIKE 'TEST%'
     OR p.title ILIKE 'TEST%'
     OR p.title ILIKE '%QA Flow%'
);

DELETE FROM public.invitations
WHERE project_id IN (
  SELECT id FROM public.organizations_or_projects
  WHERE title ILIKE 'TEST%' OR title ILIKE '%QA Flow%'
);

DELETE FROM public.applications
WHERE message ILIKE '%TEST%'
   OR role_id IN (
     SELECT r.id
     FROM public.roles_needed r
     JOIN public.organizations_or_projects p ON p.id = r.project_id
     WHERE r.role_title ILIKE 'TEST%'
        OR p.title ILIKE 'TEST%'
        OR p.title ILIKE '%QA Flow%'
   );

DELETE FROM public.roles_needed
WHERE role_title ILIKE 'TEST%'
   OR role_title ILIKE '%QA Flow%'
   OR project_id IN (
     SELECT id FROM public.organizations_or_projects
     WHERE title ILIKE 'TEST%' OR title ILIKE '%QA Flow%'
   );

DELETE FROM public.organizations_or_projects
WHERE title ILIKE 'TEST%'
   OR title ILIKE '%QA Flow%'
   OR description ILIKE '%QA Flow%';
