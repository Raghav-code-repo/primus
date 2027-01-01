import { z } from 'zod'
import { useCallback } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { AlertTriangle, MessageSquare, Clock } from 'lucide-react'

import { Modal } from '../ui/modal'
import { Button } from '../ui/button'
import { FormField } from '../FormField'
import { useToast } from '../../hooks/useToast'
import { questionApi } from '../../api/questionApi'
import {
  approveSchema,
  rejectSchema,
  requestRevisionSchema,
  publishSchema,
} from '../../validation/questionSchemas'
import type { ActionKind } from '../../types/question'

interface VersionActionDialogProps {
  open: boolean
  onClose: () => void
  action: ActionKind
  questionVersionId: string
  onCompleted: () => void
  loading?: boolean
}

const ACTION_CONFIG: Record<
  ActionKind,
  {
    title: string
    subtitle: string
    confirmLabel: string
    confirmVariant: 'primary' | 'danger'
    commentsLabel: string | null
    commentsRequired: boolean
    icon: React.ComponentType<{ size?: number; strokeWidth?: number }>
  }
> = {
  submit: {
    title: 'Submit for review',
    subtitle:
      'This will move the version from Draft to Submitted. The version will be ready for reviewer assignment.',
    confirmLabel: 'Submit for review',
    confirmVariant: 'primary',
    commentsLabel: null,
    commentsRequired: false,
    icon: AlertTriangle,
  },
  startReview: {
    title: 'Start review',
    subtitle:
      'This will move the version from Submitted to In Review. Only the assigned reviewer can start the review.',
    confirmLabel: 'Start review',
    confirmVariant: 'primary',
    commentsLabel: null,
    commentsRequired: false,
    icon: Clock,
  },
  approve: {
    title: 'Approve version',
    subtitle:
      'This will move the version from In Review to Approved. Optionally add review comments.',
    confirmLabel: 'Approve',
    confirmVariant: 'primary',
    commentsLabel: 'Review comments',
    commentsRequired: false,
    icon: MessageSquare,
  },
  reject: {
    title: 'Reject version',
    subtitle:
      'This will move the version from In Review to Rejected. Rejection comments are required.',
    confirmLabel: 'Reject',
    confirmVariant: 'danger',
    commentsLabel: 'Rejection comments',
    commentsRequired: true,
    icon: AlertTriangle,
  },
  requestRevision: {
    title: 'Request revision',
    subtitle:
      'This will return the rejected version to Draft so the creator can edit and resubmit. Revision comments are required.',
    confirmLabel: 'Request revision',
    confirmVariant: 'primary',
    commentsLabel: 'Revision comments',
    commentsRequired: true,
    icon: AlertTriangle,
  },
  publish: {
    title: 'Publish version',
    subtitle:
      'This will move the approved version to Published, making it available. Optionally add publish comments.',
    confirmLabel: 'Publish',
    confirmVariant: 'primary',
    commentsLabel: 'Publish comments',
    commentsRequired: false,
    icon: MessageSquare,
  },
}

const ACTION_SCHEMAS: Record<ActionKind, z.ZodTypeAny> = {
  submit: z.object({}),
  startReview: z.object({}),
  approve: approveSchema,
  reject: rejectSchema,
  requestRevision: requestRevisionSchema,
  publish: publishSchema,
}

/**
 * Confirmation dialog for version lifecycle actions.
 * Reject and request-revision require comments; submit has none.
 * Each action returns HTTP 204, so the response body is never parsed.
 */
export function VersionActionDialog({
  open,
  onClose,
  action,
  questionVersionId,
  onCompleted,
  loading = false,
}: VersionActionDialogProps) {
  const { toast } = useToast()
  const config = ACTION_CONFIG[action]
  const isCommentsAction = config.commentsLabel !== null

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ comments?: string }>({
    resolver: zodResolver(ACTION_SCHEMAS[action]),
    defaultValues: { comments: '' },
  })

  const execute = useCallback(
    async (comments: string) => {
      try {
        switch (action) {
          case 'submit':
            await questionApi.submit(questionVersionId)
            break
          case 'startReview':
            await questionApi.startReview(questionVersionId)
            break
          case 'approve':
            await questionApi.approve(questionVersionId, {
              comments,
            })
            break
          case 'reject':
            await questionApi.reject(questionVersionId, {
              comments,
            })
            break
          case 'requestRevision':
            await questionApi.requestRevision(questionVersionId, {
              comments,
            })
            break
          case 'publish':
            await questionApi.publish(questionVersionId, {
              comments,
            })
            break
        }
        onClose()
        onCompleted()
        toast({
          variant: 'success',
          title: `${config.title} succeeded`,
          description: 'The version status has been updated.',
        })
      } catch (err: unknown) {
        toast({
          variant: 'error',
          title: `${config.title} failed`,
          description:
            err instanceof Error ? err.message : 'The action could not be completed.',
        })
      }
    },
    [action, questionVersionId, onClose, onCompleted, config.title, toast],
  )

  const handleCommentsSubmit = (values: { comments?: string }) => {
    execute(values.comments ?? '')
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={config.title}
      subtitle={config.subtitle}
    >
      {isCommentsAction ? (
        <form onSubmit={handleSubmit(handleCommentsSubmit)} className="modal-form">
          <FormField
            id="comments"
            label={config.commentsLabel ?? ''}
            required={config.commentsRequired}
            hint={
              config.commentsRequired
                ? 'Please explain the decision.'
                : 'Optional comments for the audit trail.'
            }
            error={errors.comments?.message}
          >
            {({ id, 'aria-invalid': ariaInvalid, 'aria-describedby': describedBy }) => (
              <textarea
                id={id}
                {...register('comments')}
                className={`form-control${ariaInvalid ? ' form-input-invalid' : ''}`}
                rows={4}
                aria-invalid={ariaInvalid}
                aria-describedby={describedBy}
              />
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
              variant={config.confirmVariant}
              size="sm"
              type="submit"
              disabled={loading || isSubmitting}
            >
              {loading || isSubmitting ? (
                <Clock size={16} strokeWidth={2} />
              ) : (
                <config.icon size={16} strokeWidth={2} />
              )}
              {' '}
              {config.confirmLabel}
            </Button>
          </div>
        </form>
      ) : (
        <div className="modal-form__actions">
          <Button
            variant="ghost"
            size="sm"
            type="button"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            variant={config.confirmVariant}
            size="sm"
            type="button"
            onClick={() => execute('')}
            disabled={loading}
          >
            {loading ? <Clock size={16} strokeWidth={2} /> : <config.icon size={16} strokeWidth={2} />}
            {' '}
            {config.confirmLabel}
          </Button>
        </div>
      )}
    </Modal>
  )
}
