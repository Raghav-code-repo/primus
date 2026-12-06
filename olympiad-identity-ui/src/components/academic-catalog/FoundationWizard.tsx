import { Check } from 'lucide-react'

interface WizardStep {
  label: string
  status: 'completed' | 'active' | 'upcoming'
}

interface FoundationWizardProps {
  activeStepIndex: number
  onStepClick: (index: number) => void
}

const STEPS: WizardStep[] = [
  { label: 'Programs', status: 'upcoming' },
  { label: 'Grades', status: 'upcoming' },
  { label: 'Subjects', status: 'upcoming' },
]

export function FoundationWizard({
  activeStepIndex,
  onStepClick,
}: FoundationWizardProps) {
  const steps = STEPS.map((step, index) => ({
    ...step,
    status:
      index < activeStepIndex
        ? 'completed'
        : index === activeStepIndex
          ? 'active'
          : 'upcoming',
  }))

  return (
    <div className="foundation-wizard">
      <h2 className="foundation-wizard__title">Quick Setup Wizard</h2>
      <ol className="foundation-wizard__steps">
        {steps.map((step, index) => {
          const isLast = index === steps.length - 1
          return (
            <li
              key={step.label}
              className={`foundation-wizard__step ${step.status}`}
              onClick={() => onStepClick(index)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onStepClick(index)
                }
              }}
            >
              <div className="foundation-wizard__step-circle">
                {step.status === 'completed' ? (
                  <Check size={16} strokeWidth={3} />
                ) : (
                  <span className="foundation-wizard__step-number">
                    {index + 1}
                  </span>
                )}
              </div>
              <span className="foundation-wizard__step-label">{step.label}</span>
              {!isLast && (
                <div className="foundation-wizard__connector" />
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
