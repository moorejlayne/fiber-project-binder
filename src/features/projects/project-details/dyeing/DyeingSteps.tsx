import { Card, CardGrid } from '../../../../components/card/Card'
import { CheckboxField } from '../../../../components/field/CheckboxField'
import { TextField } from '../../../../components/field/Field'
import { StatusMessage } from '../../../../components/layout/messages/StatusMessage'
import { Section } from '../../../../components/section/Section'
import type { DyeingStep } from '../../api/dyeing/dyeingSaving'
import { useItemAutosave, useProjectItems } from '../../api/projectItems'
import type { Project } from '../../api/projectQueries'
import { DyeingCards } from './DyeingCards'
import styles from './DyeingCards.module.css'

const blankStep = {
  name: '',
  description: '',
  temperature: '',
  duration: '',
  is_done: false,
  outcome: '',
}

/** What to do to the fiber, in order, such as scouring, mordanting, dyeing and fixing. */
export const PlannedSteps = ({ project }: { project: Project }) => (
  <DyeingCards
    project={project}
    table="dyeing_steps"
    title="Steps"
    noun="step"
    blankItem={blankStep}
    renderContent={(step, index, isJustAdded) => (
      <StepFields
        projectId={project.id}
        step={step}
        stepNumber={index + 1}
        isJustAdded={isJustAdded}
      />
    )}
  />
)

const StepFields = ({
  projectId,
  step,
  stepNumber,
  isJustAdded,
}: {
  projectId: string
  /** With its unsaved edits. */
  step: DyeingStep
  stepNumber: number
  isJustAdded: boolean
}) => {
  const { change } = useItemAutosave(projectId, 'dyeing_steps', step.id)
  return (
    <div className={styles.fields}>
      <div className={styles.name}>
        <span>{stepNumber}.</span>
        <TextField
          label="Step name"
          isLabelHidden
          isFocusedAtFirst={isJustAdded}
          placeholder="Such as Mordant or Dye"
          value={step.name}
          onChange={(name) => change({ name })}
        />
      </div>
      <TextField
        label="What to do"
        isLabelHidden
        multiline="scrolls"
        scrollingLineCount={4}
        placeholder="What goes in, how much, and what to do"
        value={step.description}
        onChange={(description) => change({ description })}
      />
      <TextField
        label="Temp."
        placeholder="Such as 185 °F"
        value={step.temperature}
        onChange={(temperature) => change({ temperature })}
      />
      <TextField
        label="Time"
        placeholder="Such as 30 min"
        value={step.duration}
        onChange={(duration) => change({ duration })}
      />
    </div>
  )
}

/** The planned steps, to check off with what really happened. */
export const StepsToDo = ({ project }: { project: Project }) => {
  const steps = useProjectItems(project, 'dyeing_steps')
  return (
    <Section title="Steps">
      {steps.length === 0 ? (
        <StatusMessage>No steps yet. Add them on the Planning tab.</StatusMessage>
      ) : (
        <CardGrid>
          {steps.map((step, index) => (
            <Card key={step.id}>
              <StepToDo projectId={project.id} step={step} stepNumber={index + 1} />
            </Card>
          ))}
        </CardGrid>
      )}
    </Section>
  )
}

const StepToDo = ({
  projectId,
  step,
  stepNumber,
}: {
  projectId: string
  step: DyeingStep
  stepNumber: number
}) => {
  const { change } = useItemAutosave(projectId, 'dyeing_steps', step.id)
  const conditions = [step.temperature, step.duration].filter(Boolean).join(' · ')
  return (
    <div className={styles.fields}>
      <div className={styles.name}>
        <CheckboxField isChecked={step.is_done} onChange={(isDone) => change({ is_done: isDone })}>
          {stepNumber}. {step.name || 'Unnamed step'}
        </CheckboxField>
      </div>
      {conditions && <div className={styles.conditions}>{conditions}</div>}
      {step.description && <p className={styles.description}>{step.description}</p>}
      <div className={styles.outcome}>
        <TextField
          label="What happened"
          isLabelHidden
          multiline="scrolls"
          scrollingLineCount={3}
          placeholder="What happened, if it differed"
          value={step.outcome}
          onChange={(outcome) => change({ outcome })}
        />
      </div>
    </div>
  )
}
