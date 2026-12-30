import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { StatusMessage } from '../../../../components/layout/messages/StatusMessage'
import { Section } from '../../../../components/section/Section'
import { CardSection } from '../../../../enums/cardSection'
import { ProjectStatus } from '../../../../enums/projectStatus'
import { ProjectType } from '../../../../enums/projectType'
import { cardsQuery } from '../../api/cardQueries'
import type { Project } from '../../api/projectQueries'
import { Calculations } from '../calculations/Calculations'
import { NoteCards } from '../cards/NoteCards'
import { Finishing } from '../finishing/Finishing'

/** What the tab for a status shows. */
export const ProjectTabContent = ({ project, tab }: { project: Project; tab: ProjectStatus }) => {
  const { data: cards, isPending, isLoadingError } = useQuery(cardsQuery(project.id))

  if (isPending) return <StatusMessage>Loading…</StatusMessage>
  if (isLoadingError || !cards)
    return <StatusMessage isError>The notes could not be loaded.</StatusMessage>

  const notesIn = (section: CardSection) => (
    // The key keeps one tab's state, such as a failed attempt to add, out of the next.
    <NoteCards key={section} projectId={project.id} section={section} cards={cards} />
  )

  const contentByTab: Record<ProjectStatus, ReactNode> = {
    [ProjectStatus.planning]: (
      <>
        <Section title="Brainstorming">
          <Section title="Notes" isSubsection>
            {notesIn(CardSection.brainstormNotes)}
          </Section>
          <Section title="Sketches" isSubsection>
            {notesIn(CardSection.sketches)}
          </Section>
        </Section>
        {project.type === ProjectType.weaving && <Calculations project={project} />}
        <Section title="Final Design">
          <Section title="Notes" isSubsection>
            {notesIn(CardSection.finalNotes)}
          </Section>
        </Section>
      </>
    ),
    [ProjectStatus.inProgress]: (
      <Section title="Notes">{notesIn(CardSection.progressNotes)}</Section>
    ),
    [ProjectStatus.completed]: (
      <>
        {project.type === ProjectType.weaving && <Finishing project={project} />}
        <Section title="Notes">{notesIn(CardSection.completedNotes)}</Section>
      </>
    ),
  }
  return contentByTab[tab]
}
