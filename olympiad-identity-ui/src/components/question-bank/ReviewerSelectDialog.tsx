import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { User, Clock } from 'lucide-react'

import { Modal } from '../ui/modal'
import { Button } from '../ui/button'
import { FormField } from '../FormField'
import { useToast } from '../../hooks/useToast'
import { questionApi } from '../../api/questionApi'
import { assignReviewerSchema } from '../../validation/questionSchemas'
import type { AssignReviewerFormValues } from '../../validation/questionSchemas'
import type { ReviewerCandidate } from '../../types/question'

function reviewerLabel(candidate: ReviewerCandidate): string {
  const name = [candidate.firstName, candidate.lastName]
    .filter(Boolean)
    .join(' ')
    .trim() || candidate.email
  return `${name} (${candidate.email})`
}

/**
 * Dialog to pick an eligible reviewer and assign them to a question version.
 * Candidates come from the existing user-management API; no reviewer names or
 * UUIDs are hardcoded. The backend is the final authority on eligibility.
 */
export function ReviewerSelectDialog({
  open,
  onClose,
  questionVersionId,
  onAssigned,
  loading = false,
  candidates = [],
}: {
  open: boolean
  onClose: () => void
  questionVersionId: string
  onAssigned: () => void
  loading?: boolean
  candidates?: ReviewerCandidate[]
}) {
  const { toast } = useToast()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AssignReviewerFormValues>({
    resolver: zodResolver(assignReviewerSchema),
    defaultValues: { reviewerUserId: '' },
  })

  useEffect(() => {
    if (!open) return
    reset({ reviewerUserId: '' })
  }, [open, reset])

  const onSubmit = async (values: AssignReviewerFormValues) => {
    try {
      await questionApi.assignReviewer(questionVersionId, {
        reviewerUserId: values.reviewerUserId,
      })
      onClose()
      onAssigned()
      toast({
        variant: 'success',
        title: 'Reviewer assigned',
        description: 'The reviewer has been assigned to this version.',
      })
    } catch (err: unknown) {
      toast({
        variant: 'error',
        title: 'Assign reviewer failed',
        description:
          err instanceof Error ? err.message : 'Could not assign the reviewer.',
      })
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Assign reviewer"
      subtitle="Select the reviewer who will review this question version."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="modal-form">
        <FormField
          id="reviewerUserId"
          label="Reviewer"
          required
          hint="Choose an eligible reviewer from the user directory."
          error={errors.reviewerUserId?.message}
        >
          {({ id, 'aria-invalid': ariaInvalid, 'aria-describedby': describedBy }) => (
            <select
              id={id}
              {...register('reviewerUserId')}
              className={`form-control form-control--select${ariaInvalid ? ' form-input-invalid' : ''}`}
              aria-invalid={ariaInvalid}
              aria-describedby={describedBy}
            >
              <option value="">Select a reviewer</option>
              {candidates.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {reviewerLabel(candidate)}
                  {candidate.roles.length > 0 ? ` · ${candidate.roles.join(', ')}` : ''}
                </option>
              ))}
            </select>
          )}
        </FormField>
        <div className="modal-form__actions">
          <Button
            variant="ghost"
            size="sm"
            type="button"
            onClick={onClose}
            disabled={loading || isSubmitting}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="submit"
            disabled={loading || isSubmitting}
          >
            {loading || isSubmitting ? (
              <Clock size={16} strokeWidth={2} />
            ) : (
              <User size={16} strokeWidth={2} />
            )}
            {' '}
            Assign
          </Button>
        </div>
      </form>
    </Modal>
  )
}
