import { Section } from '../../../../../components/section/Section'
import type { Project } from '../../../api/projectQueries'
import { YarnList } from '../../../api/yarns/yarnQueries'
import { YarnCard } from '../YarnCard'
import { YarnCards } from '../YarnCards'
import { FinalDesignButton } from './FinalDesignButton'
import styles from './FinalDesignYarns.module.css'
import { YarnYardage } from './YarnYardage'

/** The yarns that a project will use, with how much of each it needs. */
export const FinalDesignYarns = ({ project }: { project: Project }) => (
  <Section title="Yarns" level={3}>
    <div className={styles.yarns}>
      <YarnCards
        projectId={project.id}
        list={YarnList.finalDesign}
        renderCard={(properties) => (
          <YarnCard {...properties}>
            <YarnYardage project={project} yarn={properties.yarn} />
            <FinalDesignButton projectId={project.id} yarn={properties.yarn} variant="tertiary">
              Remove from Final Design
            </FinalDesignButton>
          </YarnCard>
        )}
      />
    </div>
  </Section>
)
