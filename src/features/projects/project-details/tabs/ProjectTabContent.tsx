import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { StatusMessage } from '../../../../components/layout/messages/StatusMessage'
import { Section } from '../../../../components/section/Section'
import { CardSection } from '../../../../enums/cardSection'
import { ProjectStatus } from '../../../../enums/projectStatus'
import { cardsQuery } from '../../api/cardQueries'
import { NoteCards } from '../cards/NoteCards'

/** What the tab for a status shows. */
export const ProjectTabContent = ({
  projectId,
  tab,
}: {
  projectId: string
  tab: ProjectStatus
}) => {
  const { data: cards, isPending, isLoadingError } = useQuery(cardsQuery(projectId))

  if (isPending) return <StatusMessage>Loading…</StatusMessage>
  if (isLoadingError || !cards)
    return <StatusMessage isError>The notes could not be loaded.</StatusMessage>

  const notesIn = (section: CardSection) => (
    // The key keeps one tab's state, such as a failed attempt to add, out of the next.
    <NoteCards key={section} projectId={projectId} section={section} cards={cards} />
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
      <Section title="Notes">{notesIn(CardSection.completedNotes)}</Section>
    ),
  }
  return contentByTab[tab]
}
