import { Section } from '../../../../../components/section/Section'
import { ProjectType } from '../../../../../enums/projectType'
import type { Project } from '../../../api/projectQueries'
import { YarnList } from '../../../api/yarns/yarnQueries'
import { YarnCard } from '../YarnCard'
import { YarnCards } from '../YarnCards'
import { FinalDesignButton } from './FinalDesignButton'
import { YarnYardage } from './YarnYardage'

/** The yarns that a project will use, with how much of each a weaving project needs. */
export const FinalDesignYarns = ({ project }: { project: Project }) => (
  <Section title="Yarns" level={3}>
    <YarnCards
      projectId={project.id}
      list={YarnList.finalDesign}
      renderCard={(properties) => (
        <YarnCard {...properties}>
          {project.type === ProjectType.weaving && (
            <YarnYardage project={project} yarn={properties.yarn} />
          )}
          <FinalDesignButton projectId={project.id} yarn={properties.yarn} variant="tertiary">
            Remove from Final Design
          </FinalDesignButton>
        </YarnCard>
      )}
    />
  </Section>
)
