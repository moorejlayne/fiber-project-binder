import { type ReactNode, useId, useState } from 'react'
import { Button } from '../button/Button'
import styles from './Section.module.css'

/** A titled part of a page. */
export const Section = ({
  title,
  level = 2,
  isCollapsible = false,
  isOpenAtFirst = !isCollapsible,
  beside,
  children,
}: {
  title: string
  /** Of its title. A section inside another has a higher level, and a smaller title. */
  level?: 2 | 3 | 4
  /** The title shows and hides the rest, which starts hidden unless isOpenAtFirst. */
  isCollapsible?: boolean
  isOpenAtFirst?: boolean
  /** Goes before the title, such as a checkbox for everything in the section. */
  beside?: ReactNode
  children: ReactNode
}) => {
  const titleId = useId()
  const contentId = useId()
  const [isOpen, setIsOpen] = useState(isOpenAtFirst)
  const Heading = `h${level}` as const
  return (
    <section aria-labelledby={titleId} className={styles[`level${level}`]}>
      {beside}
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
        {/* Not made until it is needed, because a closed section can hold a hundred cards. */}
        {isOpen && children}
      </div>
    </section>
  )
}
