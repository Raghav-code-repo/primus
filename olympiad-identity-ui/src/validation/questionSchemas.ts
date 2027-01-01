import { z } from 'zod'

/**
 * Frontend validation rules for Question Bank workflow forms.
 *
 * answerData is a plain STRING per the backend contract, not a JSON object.
 * For MCQ questions it holds the correct option text (or display order).
 */

const commentsSchema = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(1000, `${label} must be 1000 characters or fewer`)

export const approveSchema = z.object({
  comments: commentsSchema('Review comments').optional(),
})

export const rejectSchema = z.object({
  comments: commentsSchema('Rejection comments'),
})

export const requestRevisionSchema = z.object({
  comments: commentsSchema('Revision comments'),
})

export const publishSchema = z.object({
  comments: commentsSchema('Publish comments').optional(),
})

export const assignReviewerSchema = z.object({
  reviewerUserId: z.string().min(1, 'Please select a reviewer'),
})

export const QUESTION_TYPES = ['MCQ', 'SHORT_ANSWER', 'ESSAY', 'TRUE_FALSE'] as const

export const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'] as const

export const questionSchema = z.object({
  questionType: z.enum(QUESTION_TYPES, {
    required_error: 'Question type is required',
  }),
  curriculumSubtopicIds: z
    .array(z.string().uuid('Invalid curriculum subtopic ID'))
    .min(1, 'Please select a curriculum subtopic'),
})

export const questionVersionSchema = z.object({
  questionText: z.string().min(1, 'Question text is required'),
  difficulty: z.enum(DIFFICULTIES, {
    required_error: 'Difficulty is required',
  }),
  explanation: z.string().optional(),
  options: z
    .array(
      z.object({
        optionText: z.string().min(1, 'Option text is required'),
        displayOrder: z.coerce.number().min(1, 'Display order is required'),
      }),
    )
    .min(2, 'At least two options are required'),
  answerData: z.string().min(1, 'Correct answer is required'),
  answerExplanation: z.string().optional(),
})

export type QuestionFormValues = z.infer<typeof questionSchema>
export type QuestionVersionFormValues = z.infer<typeof questionVersionSchema>

export type ApproveFormValues = z.infer<typeof approveSchema>
export type RejectFormValues = z.infer<typeof rejectSchema>
export type RequestRevisionFormValues = z.infer<typeof requestRevisionSchema>
export type PublishFormValues = z.infer<typeof publishSchema>
export type AssignReviewerFormValues = z.infer<typeof assignReviewerSchema>

export type QuestionType = (typeof QUESTION_TYPES)[number]
export type Difficulty = (typeof DIFFICULTIES)[number]
