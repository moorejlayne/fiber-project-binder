import { type DragEvent as ReactDragEvent, type ReactNode, useEffect, useState } from 'react'
import { useIsOnline } from '../../services/connection/useIsOnline'
import styles from './FileDropArea.module.css'

type DragDetails = Pick<DragEvent, 'dataTransfer' | 'preventDefault'>

/** Text or a link can be dragged too, and is left to the browser. */
const holdsFiles = ({ dataTransfer }: DragDetails) => dataTransfer?.types.includes('Files') ?? false

/** Without this, a file dropped beside the area would open in place of the app. */
const refuseFiles = (event: DragEvent) => {
  if (event.defaultPrevented || !holdsFiles(event)) return
  event.preventDefault()
  event.dataTransfer!.dropEffect = 'none'
}

/** Takes files dropped anywhere on its children, and shows an outline while they are over it. */
export const FileDropArea = ({
  isDisabled,
  onDrop,
  children,
}: {
  isDisabled: boolean
  /** The list is empty when the browser could not get the file from the app it came from. */
  onDrop: (files: File[]) => void
  children: ReactNode
}) => {
  const isOnline = useIsOnline()
  const [isOver, setIsOver] = useState(false)

  useEffect(() => {
    const listening = new AbortController()
    const { signal } = listening
    window.addEventListener('dragover', refuseFiles, { signal })
    window.addEventListener('drop', refuseFiles, { signal })
    return () => listening.abort()
  }, [])

  const accepts = (event: ReactDragEvent) => isOnline && !isDisabled && holdsFiles(event)

  return (
    <div
      className={isOver ? `${styles.area} ${styles.over}` : styles.area}
      onDragOver={(event) => {
        if (!accepts(event)) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'copy'
        setIsOver(true)
      }}
      onDragLeave={(event) => {
        // Moving onto a child also counts as leaving.
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsOver(false)
      }}
      onDrop={(event) => {
        setIsOver(false)
        if (!accepts(event)) return
        event.preventDefault()
        onDrop([...event.dataTransfer.files])
      }}
    >
      {children}
    </div>
  )
}
