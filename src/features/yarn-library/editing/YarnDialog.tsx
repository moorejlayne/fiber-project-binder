import { useId, useState } from 'react'
import { Button } from '../../../components/button/Button'
import { Dialog } from '../../../components/dialog/Dialog'
import { CheckboxField } from '../../../components/field/CheckboxField'
import { ColorField } from '../../../components/field/ColorField'
import { SelectField, TextField } from '../../../components/field/Field'
import { YarnOrigin } from '../../../enums/yarnOrigin'
import { fiberLabels, formatCount } from '../../projects/projectLabels'
import { useSaveYarn, type YarnFields } from '../api/libraryMutations'
import { countProjects, type LibraryYarn } from '../api/libraryQueries'
import styles from './YarnDialog.module.css'

const blankFields: YarnFields = {
  brand: '',
  line: '',
  color_name: '',
  color_number: '',
  hex: '#C7BFAE',
  fiber: null,
  size: '',
  notes: null,
}

const pickFields = (yarn: LibraryYarn): YarnFields => ({
  brand: yarn.brand,
  line: yarn.line,
  color_name: yarn.color_name,
  color_number: yarn.color_number,
  hex: yarn.hex,
  fiber: yarn.fiber,
  size: yarn.size,
  notes: yarn.notes,
})

/** Asks for the details of a new custom yarn, or edits a yarn of the library. */
export const YarnDialog = ({ yarn, onClose }: { yarn?: LibraryYarn; onClose: () => void }) => {
  const formId = useId()
  const saveYarn = useSaveYarn()
  const [newId] = useState(() => crypto.randomUUID())
  const [fields, setFields] = useState(() => (yarn ? pickFields(yarn) : blankFields))
  const [isSavedAsNew, setIsSavedAsNew] = useState(yarn?.origin !== YarnOrigin.custom)
  const [updatesProjects, setUpdatesProjects] = useState(false)
  const change = (changed: Partial<YarnFields>) => setFields({ ...fields, ...changed })

  const isCustom = yarn?.origin === YarnOrigin.custom
  const projectCount = yarn ? countProjects(yarn) : 0
  const isComplete = fields.color_name.trim() !== '' && fields.fiber !== null
  const title = !yarn ? 'Add a custom yarn' : isCustom ? 'Edit custom yarn' : 'Edit catalog yarn'
  const saveLabel = !yarn ? 'Add yarn' : isSavedAsNew ? 'Save as new custom yarn' : 'Save'

  return (
    <Dialog
      title={title}
      onClose={() => {
        if (!saveYarn.isPending) onClose()
      }}
      actions={
        <>
          <Button disabled={saveYarn.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            form={formId}
            disabled={!isComplete}
            isBusy={saveYarn.isPending}
            busyLabel="Saving…"
          >
            {saveLabel}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault()
          saveYarn.mutate(
            { fields, newId, edited: yarn, isSavedAsNew, updatesProjects },
            { onSuccess: onClose },
          )
        }}
      >
        <TextField
          label="Name *"
          value={fields.color_name}
          onChange={(color_name) => change({ color_name })}
        />
        <ColorField label="Color" value={fields.hex} onChange={(hex) => change({ hex })} />
        <SelectField
          label="Fiber *"
          value={fields.fiber}
          choiceLabels={fiberLabels}
          emptyLabel="Choose…"
          onChange={(fiber) => change({ fiber })}
        />
        <TextField
          label="Size"
          placeholder="Such as 8/2, DK or lace"
          value={fields.size}
          onChange={(size) => change({ size })}
        />
        <TextField label="Brand" value={fields.brand} onChange={(brand) => change({ brand })} />
        <TextField label="Line" value={fields.line} onChange={(line) => change({ line })} />
        <TextField
          label="Number"
          value={fields.color_number}
          onChange={(color_number) => change({ color_number })}
        />
        <TextField
          label="Notes"
          multiline="scrolls"
          scrollingLineCount={3}
          value={fields.notes ?? ''}
          onChange={(notes) => change({ notes: notes || null })}
        />
        {isCustom && (
          <CheckboxField isChecked={isSavedAsNew} onChange={setIsSavedAsNew}>
            Save as a new yarn, and keep this one as it is
          </CheckboxField>
        )}
        {projectCount > 0 && (
          <CheckboxField isChecked={updatesProjects} onChange={setUpdatesProjects}>
            Also update the {formatCount(projectCount, 'project')} using this yarn
          </CheckboxField>
        )}
      </form>
      {yarn && !isCustom && (
        <p className={styles.explanation}>
          This saves a new custom yarn. The catalog yarn stays as it is.
        </p>
      )}
      {isCustom && projectCount > 0 && !updatesProjects && (
        <p className={styles.explanation}>
          Projects using this yarn will keep their own copy, which no longer follows the library.
        </p>
      )}
      {saveYarn.isError && (
        <p role="alert">The yarn could not be saved. Check your connection and try again.</p>
      )}
    </Dialog>
  )
}
