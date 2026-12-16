export const PROJECT_TITLE_MAX_LENGTH = 120;
export const PROJECT_DESCRIPTION_MAX_LENGTH = 3000;

export function validateProjectTextLimits(
  title: string,
  description: string,
  isId = false
): string | null {
  const trimmedTitle = title.trim();
  const trimmedDescription = description.trim();

  if (trimmedTitle.length > PROJECT_TITLE_MAX_LENGTH) {
    return isId
      ? `Judul proyek maksimal ${PROJECT_TITLE_MAX_LENGTH} karakter.`
      : `Project title must be ${PROJECT_TITLE_MAX_LENGTH} characters or fewer.`;
  }

  if (trimmedDescription.length > PROJECT_DESCRIPTION_MAX_LENGTH) {
    return isId
      ? `Deskripsi proyek maksimal ${PROJECT_DESCRIPTION_MAX_LENGTH} karakter.`
      : `Project description must be ${PROJECT_DESCRIPTION_MAX_LENGTH} characters or fewer.`;
  }

  return null;
}

export function assertProjectFieldLengths(fields: {
  title?: string;
  description?: string;
}): void {
  if (typeof fields.title === 'string' && fields.title.trim().length > PROJECT_TITLE_MAX_LENGTH) {
    throw new Error(`Project title must be ${PROJECT_TITLE_MAX_LENGTH} characters or fewer.`);
  }
  if (
    typeof fields.description === 'string' &&
    fields.description.trim().length > PROJECT_DESCRIPTION_MAX_LENGTH
  ) {
    throw new Error(
      `Project description must be ${PROJECT_DESCRIPTION_MAX_LENGTH} characters or fewer.`
    );
  }
}
