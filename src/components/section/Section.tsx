import { type ReactNode, useId, useState } from 'react'
import { Button } from '../button/Button'
import styles from './Section.module.css'

/** A titled part of a page. A subsection has a smaller title, and goes inside a section. */
export const Section = ({
  title,
  isSubsection = false,
  isCollapsible = false,
  children,
}: {
  title: string
  isSubsection?: boolean
  /** Starts with only the title, which shows and hides the rest. */
  isCollapsible?: boolean
  children: ReactNode
}) => {
  const titleId = useId()
  const contentId = useId()
  const [isOpen, setIsOpen] = useState(!isCollapsible)
  const Heading = isSubsection ? 'h3' : 'h2'
  return (
    <section
      aria-labelledby={titleId}
      className={isSubsection ? styles.subsection : styles.section}
    >
      <Heading id={titleId}>
        {isCollapsible ? (
          <Button
            variant="heading"
            aria-expanded={isOpen}
            aria-controls={contentId}
            onClick={() => setIsOpen(!isOpen)}
          >
            {title} <span aria-hidden="true">{isOpen ? '▴' : '▾'}</span>
          </Button>
        ) : (
          title
        )}
      </Heading>
      <div id={contentId} hidden={!isOpen}>
        {children}
      </div>
    </section>
  )
}
