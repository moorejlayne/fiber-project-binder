import { type ReactNode, useId } from 'react'
import styles from './Section.module.css'

/** A titled part of a page. A subsection has a smaller title, and goes inside a section. */
export const Section = ({
  title,
  isSubsection = false,
  children,
}: {
  title: string
  isSubsection?: boolean
  children: ReactNode
}) => {
  const titleId = useId()
  const Heading = isSubsection ? 'h3' : 'h2'
  return (
    <section
      aria-labelledby={titleId}
      className={isSubsection ? styles.subsection : styles.section}
    >
      <Heading id={titleId}>{title}</Heading>
      {children}
    </section>
  )
}
