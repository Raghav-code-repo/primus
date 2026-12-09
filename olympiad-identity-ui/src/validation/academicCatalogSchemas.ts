import { z } from 'zod'

import type {
  CreateCurriculumVersionRequest,
  CreateGradeRequest,
  CreateProgramRequest,
  CreateSubjectRequest,
  CreateSubtopicRequest,
  CreateTopicRequest,
  CurriculumSubtopicRequest,
  CurriculumTopicRequest,
} from '../types/academicCatalog'

/**
 * Frontend validation rules mirror the bean validation of the Academic Catalog
 * microservice (`com.primus.catalog.dto.*`):
 *
 * CreateProgramRequest:
 *  - programCategory -> @NotNull, one of BOARD/COMPETITIVE/CERTIFICATION
 *  - programAcronym  -> @NotBlank, 3-6 uppercase alphanumeric
 *  - programName     -> @NotBlank @Size(min = 3, max = 100)
 *  - programDescription -> optional
 *
 * UpdateProgramRequest:
 *  - programCategory -> @NotNull
 *  - programAcronym  -> @NotBlank
 *  - programName     -> @NotBlank @Size(min = 3, max = 150)
 *  - programDescription -> optional
 *
 * CreateGradeRequest:
 *  - gradeNumber -> @NotNull @Min(1)
 *  - gradeName   -> @NotBlank @Size(max = 50)
 *  - gradeStage  -> @NotNull, one of PRE_PRIMARY/PRIMARY/MIDDLE/SECONDARY/HIGHER_SECONDARY/UNDERGRADUATE
 *
 * CreateSubjectRequest:
 *  - subjectName        -> @NotBlank @Size(max = 255)
 *  - subjectAcronym     -> @NotBlank, 3-4 alphanumeric
 *  - subjectStream      -> @NotNull, one of STEM/COMMERCE/ARTS
 *  - subjectDescription -> @NotBlank @Size(max = 255)
 *
 * CreateTopicRequest:
 *  - subjectId        -> @NotNull, references an existing Subject
 *  - topicName        -> @NotBlank @Size(max = 100)
 *  - topicDescription -> @NotBlank @Size(max = 255)
 *
 * CreateSubtopicRequest:
 *  - topicId            -> @NotNull, references an existing Topic
 *  - subtopicName       -> @NotBlank @Size(max = 255)
 *  - subtopicDescription -> @NotBlank @Size(max = 255)
 *
 * The backend owns the final decision; these rules only avoid a round trip for
 * input that is obviously invalid.
 */

const requiredText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be ${max} characters or fewer`)

export const programCategorySchema = z.enum(
  ['BOARD', 'COMPETITIVE', 'CERTIFICATION'] as const,
  {
    errorMap: () => ({ message: 'Select a valid program category' }),
  },
)

export const gradeStageSchema = z.enum(
  [
    'PRE_PRIMARY',
    'PRIMARY',
    'MIDDLE',
    'SECONDARY',
    'HIGHER_SECONDARY',
    'UNDERGRADUATE',
  ] as const,
  {
    errorMap: () => ({ message: 'Select a valid grade stage' }),
  },
)

export const academicStreamSchema = z.enum(
  ['STEM', 'COMMERCE', 'ARTS'] as const,
  {
    errorMap: () => ({ message: 'Select a valid academic stream' }),
  },
)

export const createProgramSchema = z.object({
  programCategory: programCategorySchema,
  programAcronym: z
    .string()
    .trim()
    .toUpperCase()
    .min(3, 'Acronym must be 3-6 alphanumeric characters')
    .max(6, 'Acronym must be 3-6 alphanumeric characters')
    .regex(/^[A-Z0-9]+$/, 'Acronym must contain only uppercase letters and digits'),
  programName: requiredText('Program name', 100).min(3, 'Program name must be at least 3 characters'),
  programDescription: z
    .string()
    .trim()
    .max(255, 'Description must be 255 characters or fewer')
    .optional()
    .or(z.literal('')),
})

export const updateProgramSchema = z.object({
  programCategory: programCategorySchema,
  programAcronym: z
    .string()
    .trim()
    .toUpperCase()
    .min(3, 'Acronym must be 3-6 alphanumeric characters')
    .max(6, 'Acronym must be 3-6 alphanumeric characters')
    .regex(/^[A-Z0-9]+$/, 'Acronym must contain only uppercase letters and digits'),
  programName: requiredText('Program name', 150).min(3, 'Program name must be at least 3 characters'),
  programDescription: z
    .string()
    .trim()
    .max(255, 'Description must be 255 characters or fewer')
    .optional()
    .or(z.literal('')),
})

export const createGradeSchema = z.object({
  gradeNumber: z
    .number({ required_error: 'Grade number is required' })
    .int('Grade number must be a whole number')
    .min(1, 'Grade number must be greater than 0'),
  gradeName: requiredText('Grade name', 50),
  gradeStage: gradeStageSchema,
})

export const createSubjectSchema = z.object({
  subjectName: requiredText('Subject name', 255),
  subjectAcronym: z
    .string()
    .trim()
    .toUpperCase()
    .min(3, 'Acronym must be 3-4 alphanumeric characters')
    .max(4, 'Acronym must be 3-4 alphanumeric characters')
    .regex(/^[A-Z0-9]+$/, 'Acronym must contain only uppercase letters and digits'),
  subjectStream: academicStreamSchema,
  subjectDescription: requiredText('Subject description', 255),
})

export type ProgramFormValues = z.infer<typeof createProgramSchema>
export type GradeFormValues = z.infer<typeof createGradeSchema>
export type SubjectFormValues = z.infer<typeof createSubjectSchema>

export const createCurriculumVersionSchema = z.object({
  programId: z
    .number({ required_error: 'Program is required' })
    .int('Program must be a valid ID')
    .min(1, 'Program is required'),
  gradeId: z
    .number({ required_error: 'Grade is required' })
    .int('Grade must be a valid ID')
    .min(1, 'Grade is required'),
  subjectId: z
    .number({ required_error: 'Subject is required' })
    .int('Subject must be a valid ID')
    .min(1, 'Subject is required'),
  versionNo: requiredText('Version No', 100),
  versionName: requiredText('Version Name', 50),
  effectiveFrom: z.string().min(1, 'Effective From is required'),
  effectiveTo: z.string().optional().or(z.literal('')),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const, {
    errorMap: () => ({ message: 'Select a valid status' }),
  }),
})

export const catalogStatusSchema = z.enum(['DRAFT', 'ACTIVE', 'ARCHIVED'] as const, {
  errorMap: () => ({ message: 'Select a valid status' }),
})

export const createCurriculumTopicSchema = z.object({
  curriculumVersionId: z.string().uuid('Invalid curriculum version ID'),
  topicId: z
    .number({ required_error: 'Topic is required' })
    .int('Topic must be a valid ID'),
  displayOrder: z
    .number({ required_error: 'Display order is required' })
    .int('Display order must be a whole number')
    .min(1, 'Display order must be at least 1'),
  description: z.string().trim().optional().or(z.literal('')),
  status: catalogStatusSchema.optional(),
})

export const createCurriculumSubtopicSchema = z.object({
  curriculumTopicId: z.string().uuid('Invalid curriculum topic ID'),
  subtopicId: z
    .number({ required_error: 'Subtopic is required' })
    .int('Subtopic must be a valid ID'),
  displayOrder: z
    .number({ required_error: 'Display order is required' })
    .int('Display order must be a whole number')
    .min(1, 'Display order must be at least 1'),
  description: z.string().trim().optional().or(z.literal('')),
  status: catalogStatusSchema.optional(),
})

export type CurriculumFormValues = z.infer<typeof createCurriculumVersionSchema>
export type CurriculumTopicFormValues = z.infer<typeof createCurriculumTopicSchema>
export type CurriculumSubtopicFormValues = z.infer<
  typeof createCurriculumSubtopicSchema
>

export function mapCurriculumFormToRequest(
  values: CurriculumFormValues,
): CreateCurriculumVersionRequest {
  return {
    programId: values.programId,
    gradeId: values.gradeId,
    subjectId: values.subjectId,
    versionNo: values.versionNo,
    versionName: values.versionName,
    effectiveFrom: values.effectiveFrom,
    effectiveTo: values.effectiveTo ?? undefined,
    status: values.status,
  }
}

export function mapCurriculumTopicFormToRequest(
  values: CurriculumTopicFormValues,
): CurriculumTopicRequest {
  return {
    curriculumVersionId: values.curriculumVersionId,
    topicId: values.topicId,
    displayOrder: values.displayOrder,
    description: values.description || undefined,
    status: values.status,
  }
}

export function mapCurriculumSubtopicFormToRequest(
  values: CurriculumSubtopicFormValues,
): CurriculumSubtopicRequest {
  return {
    curriculumTopicId: values.curriculumTopicId,
    subtopicId: values.subtopicId,
    displayOrder: values.displayOrder,
    description: values.description || undefined,
    status: values.status,
  }
}

export const createTopicSchema = z.object({
  subjectId: z
    .number({ required_error: 'Subject is required' })
    .int('Subject must be a valid ID'),
  topicName: requiredText('Topic name', 100),
  topicDescription: requiredText('Topic description', 255),
})

export const createSubtopicSchema = z.object({
  topicId: z
    .number({ required_error: 'Topic is required' })
    .int('Topic must be a valid ID'),
  subtopicName: requiredText('Subtopic name', 255),
  subtopicDescription: requiredText('Subtopic description', 255),
})

export type TopicFormValues = z.infer<typeof createTopicSchema>
export type SubtopicFormValues = z.infer<typeof createSubtopicSchema>

export function mapProgramFormToRequest(values: ProgramFormValues): CreateProgramRequest {
  return {
    programCategory: values.programCategory,
    programAcronym: values.programAcronym,
    programName: values.programName,
    programDescription: values.programDescription ?? undefined,
  }
}

export function mapGradeFormToRequest(values: GradeFormValues): CreateGradeRequest {
  return {
    gradeNumber: values.gradeNumber,
    gradeName: values.gradeName,
    gradeStage: values.gradeStage,
  }
}

export function mapSubjectFormToRequest(values: SubjectFormValues): CreateSubjectRequest {
  return {
    subjectName: values.subjectName,
    subjectAcronym: values.subjectAcronym,
    subjectStream: values.subjectStream,
    subjectDescription: values.subjectDescription,
  }
}

export function mapTopicFormToRequest(values: TopicFormValues): CreateTopicRequest {
  return {
    subjectId: values.subjectId,
    topicName: values.topicName,
    topicDescription: values.topicDescription,
  }
}

export function mapSubtopicFormToRequest(values: SubtopicFormValues): CreateSubtopicRequest {
  return {
    topicId: values.topicId,
    subtopicName: values.subtopicName,
    subtopicDescription: values.subtopicDescription,
  }
}
