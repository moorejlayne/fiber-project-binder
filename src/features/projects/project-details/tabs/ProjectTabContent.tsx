import { useQuery } from '@tanstack/react-query'
import type { ComponentProps, ReactNode } from 'react'
import { StatusMessage } from '../../../../components/layout/messages/StatusMessage'
import { Section } from '../../../../components/section/Section'
import { CardKind } from '../../../../enums/cardKind'
import { CardSection } from '../../../../enums/cardSection'
import { ProjectStatus } from '../../../../enums/projectStatus'
import { ProjectType } from '../../../../enums/projectType'
import { cardsQuery } from '../../api/cardQueries'
import type { Project } from '../../api/projectQueries'
import { Calculations } from '../calculations/Calculations'
import { CardList } from '../cards/CardList'
import { FinalDesignYarns } from '../yarns/final-design/FinalDesignYarns'
import { ColorPalettes } from '../palettes/ColorPalettes'
import { YarnOptions } from '../yarns/YarnOptions'
import { Dyes } from '../dyeing/Dyes'
import { PlannedSteps, StepsToDo } from '../dyeing/DyeingSteps'
import { DyeingFinishing, SpinningFinishing, WeavingFinishing } from '../finishing/Finishing'

/** What the tab for a status shows. */
export const ProjectTabContent = ({ project, tab }: { project: Project; tab: ProjectStatus }) => {
  const { data: cards, isPending, isLoadingError } = useQuery(cardsQuery(project.id))

  if (isPending) return <StatusMessage>Loading…</StatusMessage>
  if (isLoadingError || !cards)
    return <StatusMessage isError>The notes and images could not be loaded.</StatusMessage>

  const cardsIn = (section: CardSection, ...kinds: ComponentProps<typeof CardList>['kinds']) => (
    // The key keeps one tab's state, such as a failed attempt to add, out of the next.
    <CardList key={section} projectId={project.id} section={section} kinds={kinds} cards={cards} />
  )

  const notesIn = (section: CardSection) => (
    <Section title="Notes">{cardsIn(section, CardKind.note, CardKind.image)}</Section>
  )

  const isWeaving = project.type === ProjectType.weaving
  const isDyeing = project.type === ProjectType.dyeing
  const finishingByType: Record<ProjectType, ReactNode> = {
    [ProjectType.weaving]: <WeavingFinishing project={project} />,
    [ProjectType.spinning]: <SpinningFinishing project={project} />,
    [ProjectType.dyeing]: <DyeingFinishing project={project} />,
  }
  const contentByTab: Record<ProjectStatus, ReactNode> = {
    [ProjectStatus.planning]: !isWeaving ? (
      <>
        {notesIn(CardSection.planning)}
        {isDyeing && <Dyes project={project} />}
        {isDyeing && <PlannedSteps project={project} />}
      </>
    ) : (
      <>
        <Section title="Brainstorming">
          {cardsIn(CardSection.brainstorming, CardKind.note, CardKind.image, CardKind.wif)}
          <ColorPalettes projectId={project.id} />
          <YarnOptions projectId={project.id} />
        </Section>
        <Calculations project={project} />
        <Section title="Final Design">
          <Section title="Notes" level={3}>
            {cardsIn(CardSection.finalNotes, CardKind.note)}
          </Section>
          <FinalDesignYarns project={project} />
          <Section title="Mockup" level={3}>
            {cardsIn(CardSection.finalMockups, CardKind.image)}
          </Section>
          <Section title="WIF" level={3}>
            {cardsIn(CardSection.finalWifs, CardKind.wif)}
          </Section>
        </Section>
      </>
    ),
    [ProjectStatus.inProgress]: (
      <>
        {notesIn(CardSection.progress)}
        {isDyeing && <StepsToDo project={project} />}
      </>
    ),
    [ProjectStatus.completed]: (
      <>
        {finishingByType[project.type]}
        {notesIn(CardSection.completed)}
      </>
    ),
  }
  return contentByTab[tab]
}
