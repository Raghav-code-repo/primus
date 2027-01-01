import { useCallback, useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { RefreshCw, User, Clock, Edit } from 'lucide-react'

import { PageHeader } from '../../components/PageHeader'
import { Alert } from '../../components/Alert'
import { Badge } from '../../components/ui/badge'
import { useToast } from '../../hooks/useToast'
import { useAuth } from '../../auth/useAuth'
import {
  PERMISSION_QUESTION_UPDATE,
  PERMISSION_QUESTION_SUBMIT,
  PERMISSION_QUESTION_REVIEW,
  PERMISSION_QUESTION_APPROVE,
  PERMISSION_QUESTION_REJECT,
  PERMISSION_QUESTION_PUBLISH,
} from '../../auth/permissions'
import { questionApi } from '../../api/questionApi'
import { ApiError } from '../../api/errors'
import {
  curriculumSubtopicApi,
  curriculumTopicApi,
  curriculumApi,
  gradeApi,
  programApi,
  subjectApi,
  subtopicApi,
  topicApi,
} from '../../api/academicCatalogApi'
import { StatusBadge } from '../../components/question-bank/StatusBadge'
import { WorkflowHistory } from '../../components/question-bank/WorkflowHistory'
import { ReviewerSelectDialog } from '../../components/question-bank/ReviewerSelectDialog'
import { VersionActionDialog } from '../../components/question-bank/VersionActionDialog'
import { QuestionBankWorkflowTracker } from '../../components/question-bank/QuestionBankWorkflowTracker'
import type { QuestionVersionDetail, ActionKind } from '../../types/question'
import type { WorkflowHistoryEntry } from '../../types/question'
import type { ReviewerCandidate } from '../../types/question'
import type { Question } from '../../types/question'

interface CurriculumNames {
  program?: string
  grade?: string
  subject?: string
  topic?: string
  subtopic?: string
}

/**
 * Question version details with lifecycle actions and workflow history.
 *
 * Actions are shown only when the current status and the user's permissions
 * allow them. The backend remains the final authority: every action is
 * re-authorized on the server and HTTP 403 is handled gracefully.
 *
 * Curriculum UUIDs are resolved to readable names using the Academic Catalog
 * APIs. Question IDs and question version IDs are kept distinct throughout.
 */
export function VersionDetailPage() {
  const { questionId = '', questionVersionId = '' } = useParams()
  const { user, hasPermission } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [version, setVersion] = useState<QuestionVersionDetail | null>(null)
  const [workflowHistory, setWorkflowHistory] = useState<WorkflowHistoryEntry[]>([])
  const [users, setUsers] = useState<ReviewerCandidate[]>([])
  const [curriculumNames, setCurriculumNames] = useState<CurriculumNames>({})
  const [error, setError] = useState<string | null>(null)
  const [resultKey, setResultKey] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const requestKey = `version#${questionVersionId}#${reloadToken}`

  const loading = resultKey !== requestKey

  const reload = useCallback(() => {
    setReloadToken((token) => token + 1)
  }, [])

  const canReview = hasPermission(PERMISSION_QUESTION_REVIEW)

  // Dialog state
  const [reviewerDialogOpen, setReviewerDialogOpen] = useState(false)
  const [actionDialogOpen, setActionDialogOpen] = useState(false)
  const [pendingAction, setPendingAction] = useState<ActionKind | null>(null)

  useEffect(() => {
    if (!questionVersionId) {
      return
    }
    let active = true
    const key = requestKey

    const usersPromise = canReview
      ? questionApi.listReviewerCandidates()
      : Promise.resolve<ReviewerCandidate[]>([])

    Promise.all([
      questionApi.getVersion(questionVersionId),
      questionApi.listWorkflow(questionVersionId),
      usersPromise,
    ])
      .then(async ([detail, history, userDirectory]) => {
        if (!active || key !== requestKey) return

        setVersion(detail)
        setWorkflowHistory(history)
        setUsers(userDirectory)
        setResultKey(key)
        setError(null)

        if (detail.questionId) {
          try {
            const q = await questionApi.get(detail.questionId)
            if (active && key === requestKey) {
              const names = await resolveCurriculumNames(q)
              if (active && key === requestKey) {
                setCurriculumNames(names)
              }
            }
          } catch {
            // Curriculum resolution is non-fatal
          }
        }
      })
      .catch((err: unknown) => {
        if (!active) return
        if (key === requestKey) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'The version could not be loaded from the Content Service.',
          )
          toast({
            variant: 'error',
            title: 'Load failed',
            description: 'The version details could not be loaded.',
          })
          setResultKey(key)
        }
      })

    return () => {
      active = false
    }
  }, [questionVersionId, requestKey, toast])

  const resolveCurriculumNames = async (
    q: Question,
  ): Promise<CurriculumNames> => {
    const subtopicIds = q.curriculumSubtopicIds ?? []
    if (subtopicIds.length === 0) {
      return {}
    }

    const subtopicUuid = subtopicIds[0]
    if (!subtopicUuid) {
      return {}
    }

    try {
      const cs = await curriculumSubtopicApi.getCurriculumSubtopic(subtopicUuid)
      if (!cs) {
        return {}
      }

      let subtopicName: string | undefined
      let topicName: string | undefined
      let subjectName: string | undefined
      let gradeName: string | undefined
      let programName: string | undefined

      try {
        const subtopic = await subtopicApi.getSubtopic(cs.subtopicId)
        subtopicName = subtopic.subtopicName

        try {
          const topic = await topicApi.getTopic(subtopic.topicId)
          topicName = topic.topicName

          try {
            const subject = await subjectApi.getSubject(topic.subjectId)
            subjectName = subject.subjectName

            const ct = await curriculumTopicApi.getCurriculumTopic(
              cs.curriculumTopicId,
            )
            if (ct) {
              try {
                const cv = await curriculumApi.getCurriculum(
                  ct.curriculumVersionId,
                )
                if (cv) {
                  try {
                    const prog = await programApi.getProgram(cv.programId)
                    programName = prog.programName
                  } catch {
                    programName = undefined
                  }
                  try {
                    const grade = await gradeApi.getGrade(cv.gradeId)
                    gradeName = grade.gradeName
                  } catch {
                    gradeName = undefined
                  }
                }
              } catch {
                // curriculum version lookup failed
              }
            }
          } catch {
            subjectName = undefined
          }
        } catch {
          topicName = undefined
        }
      } catch {
        subtopicName = undefined
      }

      return {
        program: programName,
        grade: gradeName,
        subject: subjectName,
        topic: topicName,
        subtopic: subtopicName,
      }
    } catch {
      return {}
    }
  }

  const isReviewer =
    version != null &&
    version.assignedReviewerUserId != null &&
    user != null &&
    user.id === version.assignedReviewerUserId

  const isCreator =
    version != null &&
    version.createdByUserId != null &&
    user != null &&
    user.id === version.createdByUserId

  const status = version?.status

  const canSubmit =
    hasPermission(PERMISSION_QUESTION_SUBMIT) && status === 'DRAFT'
  const canAssignReviewer =
    hasPermission(PERMISSION_QUESTION_REVIEW) && status === 'SUBMITTED'
  const canStartReview =
    hasPermission(PERMISSION_QUESTION_REVIEW) &&
    status === 'SUBMITTED' &&
    isReviewer
  const canApprove =
    hasPermission(PERMISSION_QUESTION_APPROVE) &&
    status === 'IN_REVIEW' &&
    isReviewer
  const canReject =
    hasPermission(PERMISSION_QUESTION_REJECT) &&
    status === 'IN_REVIEW' &&
    isReviewer
  const canRequestRevision =
    hasPermission(PERMISSION_QUESTION_UPDATE) &&
    status === 'REJECTED' &&
    isCreator
  const canPublish =
    hasPermission(PERMISSION_QUESTION_PUBLISH) && status === 'APPROVED'
  const canEdit =
    hasPermission(PERMISSION_QUESTION_UPDATE) && status === 'DRAFT'

  const openActionDialog = (action: ActionKind) => {
    setPendingAction(action)
    setActionDialogOpen(true)
  }

  const handleActionCompleted = () => {
    setActionDialogOpen(false)
    setPendingAction(null)
    reload()
  }

  const handleReviewerAssigned = () => {
    setReviewerDialogOpen(false)
    reload()
  }

  const userDisplayName = (userId: string | null | undefined): string => {
    if (!userId) return '—'
    const found = users.find((u) => u.id === userId)
    if (found) {
      const name = [found.firstName, found.lastName]
        .filter(Boolean)
        .join(' ')
        .trim()
      return name || found.email
    }
    return userId
  }

  return (
    <div className="page">
      <PageHeader
        title="Version"
        eyebrow="Content Service"
        backTo={`/admin/question-bank/${questionId}`}
        actions={
          <div className="card__actions">
            <button
              className="button button--ghost button--small"
              type="button"
              onClick={reload}
              disabled={loading}
            >
              <RefreshCw size={16} strokeWidth={2} />
              {' '}Refresh
            </button>
          </div>
        }
      />

      {version != null ? (
        <QuestionBankWorkflowTracker
          status={version.status}
          compact={true}
          showDescriptions={false}
          workflowHistory={workflowHistory}
        />
      ) : null}

      {error ? (
        <Alert variant="error" title="The version could not be loaded">
          {error}
        </Alert>
      ) : null}

      {!loading && version ? (
        <>
          <section className="card" aria-labelledby="version-header-heading">
            <div className="page__header">
              <div>
                <p className="page__eyebrow">Version {version.versionNumber}</p>
                <h2 className="page__title" id="version-header-heading">
                  Question {version.questionId}
                </h2>
              </div>
              <div className="card__actions">
                <StatusBadge status={version.status} size="sm" />
              </div>
            </div>

            <dl className="detail-list">
              <div className="detail-list__row">
                <dt>Question ID</dt>
                <dd className="detail-list__mono">{version.questionId}</dd>
              </div>
              <div className="detail-list__row">
                <dt>Version</dt>
                <dd>#{version.versionNumber}</dd>
              </div>
              <div className="detail-list__row">
                <dt>Status</dt>
                <dd><StatusBadge status={version.status} /></dd>
              </div>
              <div className="detail-list__row">
                <dt>Type</dt>
                <dd>{version.questionType ?? '—'}</dd>
              </div>
              <div className="detail-list__row">
                <dt>Difficulty</dt>
                <dd>{version.difficulty ?? '—'}</dd>
              </div>
              <div className="detail-list__row">
                <dt>Curriculum Program</dt>
                <dd>{curriculumNames.program ?? '—'}</dd>
              </div>
              <div className="detail-list__row">
                <dt>Grade</dt>
                <dd>{curriculumNames.grade ?? '—'}</dd>
              </div>
              <div className="detail-list__row">
                <dt>Subject</dt>
                <dd>{curriculumNames.subject ?? '—'}</dd>
              </div>
              <div className="detail-list__row">
                <dt>Topic</dt>
                <dd>{curriculumNames.topic ?? '—'}</dd>
              </div>
              <div className="detail-list__row">
                <dt>Subtopic</dt>
                <dd>{curriculumNames.subtopic ?? '—'}</dd>
              </div>
              <div className="detail-list__row">
                <dt>Created</dt>
                <dd>{new Date(version.createdAt).toLocaleString()}</dd>
              </div>
              {version.updatedAt ? (
                <div className="detail-list__row">
                  <dt>Updated</dt>
                  <dd>{new Date(version.updatedAt).toLocaleString()}</dd>
                </div>
              ) : null}
              {version.createdByUserId ? (
                <div className="detail-list__row">
                  <dt>Created by</dt>
                  <dd className="detail-list__mono">{userDisplayName(version.createdByUserId)}</dd>
                </div>
              ) : null}
              {version.assignedReviewerUserId ? (
                <div className="detail-list__row">
                  <dt>Assigned reviewer</dt>
                  <dd className="detail-list__mono">{userDisplayName(version.assignedReviewerUserId)}</dd>
                </div>
              ) : null}
            </dl>
          </section>

          <section className="card" aria-labelledby="version-content-heading">
            <h2 className="card__title" id="version-content-heading">
              Question content
            </h2>
            <dl className="detail-list">
              <div className="detail-list__row">
                <dt>Question text</dt>
                <dd>{version.questionText}</dd>
              </div>
              {version.explanation ? (
                <div className="detail-list__row">
                  <dt>Explanation</dt>
                  <dd>{version.explanation}</dd>
                </div>
              ) : null}
              {version.options && version.options.length > 0 ? (
                <div className="detail-list__row">
                  <dt>Options</dt>
                  <dd>
                    <ul className="tag-list">
                      {version.options.map((option) => (
                        <li key={option.id}>
                          {option.displayOrder != null ? `${option.displayOrder}. ` : ''}
                          {option.text}
                          {option.isCorrect ? (
                            <Badge variant="success" size="sm">
                              Correct
                            </Badge>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ) : null}
              {version.correctAnswer ? (
                <div className="detail-list__row">
                  <dt>Correct answer</dt>
                  <dd>{version.correctAnswer}</dd>
                </div>
              ) : null}
              {version.correctAnswerExplanation ? (
                <div className="detail-list__row">
                  <dt>Answer explanation</dt>
                  <dd>{version.correctAnswerExplanation}</dd>
                </div>
              ) : null}
              {version.tags && version.tags.length > 0 ? (
                <div className="detail-list__row">
                  <dt>Tags</dt>
                  <dd>
                    <ul className="tag-list">
                      {version.tags.map((tag) => (
                        <li key={tag}>{tag}</li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ) : null}
            </dl>
          </section>

          <section className="card" aria-labelledby="version-actions-heading">
            <h2 className="card__title" id="version-actions-heading">
              Actions
            </h2>
            <div className="card__actions">
              {canSubmit && (
                <button
                  className="button button--secondary button--small"
                  type="button"
                  onClick={() => openActionDialog('submit')}
                >
                  <Clock size={14} strokeWidth={2} aria-hidden="true" />
                  {' '}Submit for review
                </button>
              )}
              {canAssignReviewer && (
                <button
                  className="button button--secondary button--small"
                  type="button"
                  onClick={() => setReviewerDialogOpen(true)}
                >
                  <User size={14} strokeWidth={2} aria-hidden="true" />
                  {' '}Assign reviewer
                </button>
              )}
              {canStartReview && (
                <button
                  className="button button--secondary button--small"
                  type="button"
                  onClick={() => openActionDialog('startReview')}
                >
                  <Clock size={14} strokeWidth={2} aria-hidden="true" />
                  {' '}Start review
                </button>
              )}
              {canApprove && (
                <button
                  className="button button--secondary button--small"
                  type="button"
                  onClick={() => openActionDialog('approve')}
                >
                  Approve
                </button>
              )}
              {canReject && (
                <button
                  className="button button--ghost button--small"
                  type="button"
                  onClick={() => openActionDialog('reject')}
                >
                  Reject
                </button>
              )}
              {canRequestRevision && (
                <button
                  className="button button--secondary button--small"
                  type="button"
                  onClick={() => openActionDialog('requestRevision')}
                >
                  Request revision
                </button>
              )}
              {canPublish && (
                <button
                  className="button button--primary button--small"
                  type="button"
                  onClick={() => openActionDialog('publish')}
                >
                  Publish
                </button>
              )}
              {canEdit && (
                <button
                  className="button button--secondary button--small"
                  type="button"
                  onClick={() => {
                    navigate(`/admin/question-bank/${questionId}/versions/${questionVersionId}/edit`)
                  }}
                >
                  <Edit size={14} strokeWidth={2} aria-hidden="true" />
                  {' '}Edit draft
                </button>
              )}
              <Link
                className="button button--ghost button--small"
                to={`/admin/question-bank/${questionId}/versions/compare/${questionVersionId}/latest`}
              >
                Compare with latest
              </Link>
              {!canSubmit && !canAssignReviewer && !canStartReview && !canApprove && !canReject && !canRequestRevision && !canPublish && !canEdit ? (
                <p className="card__text">
                  No actions are available for this version in its current
                  status ({status}) with your permissions.
                </p>
              ) : null}
            </div>
          </section>

          <WorkflowHistory
            entries={workflowHistory}
            users={users}
          />
        </>
      ) : null}

      {loading ? (
        <p className="card__text" role="status">
          Loading the version details…
        </p>
      ) : null}

      <ReviewerSelectDialog
        open={reviewerDialogOpen}
        onClose={() => setReviewerDialogOpen(false)}
        questionVersionId={questionVersionId}
        onAssigned={handleReviewerAssigned}
        loading={false}
        candidates={users}
      />

      {pendingAction && (
        <VersionActionDialog
          open={actionDialogOpen}
          onClose={() => setActionDialogOpen(false)}
          action={pendingAction}
          questionVersionId={questionVersionId}
          onCompleted={handleActionCompleted}
          loading={false}
        />
      )}
    </div>
  )
}
