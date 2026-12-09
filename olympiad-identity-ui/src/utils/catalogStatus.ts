import type { CatalogStatus, CurriculumVersionStatus } from '../types/academicCatalog'

export const CATALOG_STATUS_OPTIONS: { value: CatalogStatus; label: string }[] = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'ARCHIVED', label: 'Archived' },
]

/** Maps a catalog / curriculum status to the shared `status-badge--*` CSS class. */
export function statusBadgeClass(
  status: CatalogStatus | CurriculumVersionStatus | undefined | null,
): string {
  switch (status) {
    case 'ACTIVE':
    case 'PUBLISHED':
      return 'status-badge--published'
    case 'ARCHIVED':
      return 'status-badge--archived'
    default:
      return 'status-badge--draft'
  }
}
