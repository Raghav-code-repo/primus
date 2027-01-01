import {
  FilePenLine,
  Send,
  Clock,
  BadgeCheck,
  Globe,
  CircleX,
  ChevronRight,
} from 'lucide-react'
import type { QuestionStatus } from '../../types/question'

interface QuestionBankWorkflowTrackerProps {
  /** Current workflow status from the backend. */
  status: QuestionStatus
  /** Compact variant for detail pages. */
  compact?: boolean
  /** Show stage descriptions. */
  showDescriptions?: boolean
/** Optional workflow history entries to determine completed steps. */
workflowHistory?: { newStatus: QuestionStatus | null }[]
}

const WORKFLOW_STAGES: {
  status: QuestionStatus
  label: string
  description: string
  icon: React.ElementType
}[] = [
  {
    status: 'DRAFT',
    label: 'Draft',
    description: 'Question created but not yet submitted',
    icon: FilePenLine,
  },
  {
    status: 'SUBMITTED',
    label: 'Submitted',
    description: 'Question submitted for review',
    icon: Send,
  },
  {
    status: 'IN_REVIEW',
    label: 'In Review',
    description: 'Reviewer is evaluating the question',
    icon: Clock,
  },
  {
    status: 'APPROVED',
    label: 'Approved',
    description: 'Question approved and ready to publish',
    icon: BadgeCheck,
  },
  {
    status: 'PUBLISHED',
    label: 'Published',
    description: 'Question is live and available',
    icon: Globe,
  },
]

const ALTERNATE_OUTCOMES: {
  status: QuestionStatus
  label: string
  description: string
  icon: React.ElementType
}[] = [
  {
    status: 'REJECTED',
    label: 'Rejected',
    description: 'Question was rejected and requires revision',
    icon: CircleX,
  },
]

const STAGE_ORDER: QuestionStatus[] = [
  'DRAFT',
  'SUBMITTED',
  'IN_REVIEW',
  'APPROVED',
  'PUBLISHED',
]

function isStageCompleted(
  stage: QuestionStatus,
  currentStatus: QuestionStatus,
  history?: { newStatus: QuestionStatus | null }[],
): boolean {
  const currentIndex = STAGE_ORDER.indexOf(currentStatus)
  const stageIndex = STAGE_ORDER.indexOf(stage)
  if (currentIndex >= 0 && stageIndex >= 0 && stageIndex < currentIndex) {
    return true
  }
  if (currentStatus === stage) return false
  if (history) {
    return history.some((h) => h.newStatus === stage)
  }
  return false
}

function isStageCurrent(
  stage: QuestionStatus,
  currentStatus: QuestionStatus,
): boolean {
  return stage === currentStatus
}

export function QuestionBankWorkflowTracker({
  status,
  compact = false,
  showDescriptions = true,
  workflowHistory,
}: QuestionBankWorkflowTrackerProps) {
  const completedStatuses = new Set<QuestionStatus>()
  STAGE_ORDER.forEach((s) => {
    if (isStageCompleted(s, status, workflowHistory)) {
      completedStatuses.add(s)
    }
  })

  const isCompact = compact
  const baseClasses = `workflow-tracker ${isCompact ? 'workflow-tracker--compact' : ''}`
  const stageClasses = `workflow-tracker__stages ${isCompact ? 'workflow-tracker__stages--compact' : ''}`

  return (
    <div className={baseClasses}>
      <div className={stageClasses}>
        {WORKFLOW_STAGES.map((stage, idx) => {
          const completed = completedStatuses.has(stage.status)
          const current = isStageCurrent(stage.status, status)
          const isLast = idx === WORKFLOW_STAGES.length - 1
          return (
            <div
              key={stage.status}
              className={`workflow-tracker__stage ${
                completed
                  ? 'workflow-tracker__stage--completed'
                  : current
                    ? 'workflow-tracker__stage--current'
                    : ''
              } ${isCompact ? 'workflow-tracker__stage--compact' : ''}`}
            >
              <div className="workflow-tracker__stage-marker">
                {completed ? (
                  <span className="workflow-tracker__marker-check">
                    <BadgeCheck size={14} strokeWidth={2} />
                  </span>
                ) : current ? (
                  <span className="workflow-tracker__marker-current">{stage.label.charAt(0)}</span>
                ) : (
                  <span className="workflow-tracker__marker-pending">
                    {idx + 1}
                  </span>
                )}
              </div>
              {!isCompact && (
                <div className="workflow-tracker__stage-content">
                  <div className="workflow-tracker__stage-icon">
                    <stage.icon size={16} strokeWidth={2} />
                  </div>
                  <div className="workflow-tracker__stage-info">
                    <div className={`workflow-tracker__stage-label ${current ? 'workflow-tracker__stage-label--current' : ''}`}>
                      {stage.label}
                    </div>
                    {showDescriptions && (
                      <div className="workflow-tracker__stage-description">
                        {stage.description}
                      </div>
                    )}
                  </div>
                </div>
              )}
              {!isLast && (
                <div className="workflow-tracker__connector">
                  <ChevronRight size={12} strokeWidth={2} />
                </div>
              )}
            </div>
          )
        })}
      </div>

      {status === 'REJECTED' || (workflowHistory && workflowHistory.some((h) => h.newStatus === 'REJECTED')) ? (
        <div className="workflow-tracker__outcomes">
          <h3 className="workflow-tracker__outcomes-title">
            Alternate outcomes
          </h3>
          <div className="workflow-tracker__outcome-list">
            {ALTERNATE_OUTCOMES.map((outcome) => {
              const isCurrent = outcome.status === status
              const wasRejected =
                workflowHistory?.some((h) => h.newStatus === 'REJECTED') ??
                false
              return (
                <div
                  key={outcome.status}
                  className={`workflow-tracker__outcome ${
                    isCurrent || wasRejected
                      ? 'workflow-tracker__outcome--active'
                      : ''
                  } ${isCompact ? 'workflow-tracker__outcome--compact' : ''}`}
                >
                  <div className="workflow-tracker__outcome-icon">
                    <outcome.icon size={14} strokeWidth={2} />
                  </div>
                  <div className="workflow-tracker__outcome-info">
                    <div className="workflow-tracker__outcome-label">
                      {outcome.label}
                    </div>
                    {showDescriptions && (
                      <div className="workflow-tracker__outcome-description">
                        {outcome.description}
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : null}
    </div>
  )
}
