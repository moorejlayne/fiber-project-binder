import { type ComponentProps, useRef } from 'react'
import { Button } from '../button/Button'

/** A Button that asks for files from the device. */
export const FileButton = ({
  accept,
  multiple = true,
  onChoose,
  ...buttonProperties
}: {
  /** The kinds of file to offer, as an input's accept attribute lists them. */
  accept: string
  /** Whether more than one can be chosen at once. */
  multiple?: boolean
  onChoose: (files: File[]) => void
} & Pick<ComponentProps<typeof Button>, 'variant' | 'isBusy' | 'busyLabel' | 'disabled'> & {
    children: string
  }) => {
  const inputReference = useRef<HTMLInputElement>(null)
  return (
    <>
      <Button {...buttonProperties} changesData onClick={() => inputReference.current?.click()} />
      <input
        ref={inputReference}
        type="file"
        multiple={multiple}
        hidden
        accept={accept}
        onChange={({ target }) => {
          const files = [...(target.files ?? [])]
          // Otherwise choosing the same file again would do nothing.
          target.value = ''
          if (files.length > 0) onChoose(files)
        }}
      />
    </>
  )
}
