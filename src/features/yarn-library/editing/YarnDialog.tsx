import { useId, useState } from 'react'
import { Button } from '../../../components/button/Button'
import { Dialog } from '../../../components/dialog/Dialog'
import { CheckboxField } from '../../../components/field/CheckboxField'
import { TextField } from '../../../components/field/Field'
import { YarnOrigin } from '../../../enums/yarnOrigin'
import { formatCount } from '../../projects/projectLabels'
import { useSaveYarn, type LibraryYarnFields } from '../api/libraryMutations'
import { countProjects, type LibraryYarn } from '../api/libraryQueries'
import { YarnForm } from '../yarn/YarnForm'
import { blankYarnFields, pickYarnFields } from '../yarn/yarnFields'
import styles from './YarnDialog.module.css'

/** Asks for the details of a new custom yarn, or edits a yarn of the library. */
export const YarnDialog = ({ yarn, onClose }: { yarn?: LibraryYarn; onClose: () => void }) => {
  const formId = useId()
  const saveYarn = useSaveYarn()
  const [newId] = useState(() => crypto.randomUUID())
  const [fields, setFields] = useState<LibraryYarnFields>(() => ({
    ...pickYarnFields(yarn ?? blankYarnFields),
    notes: yarn?.notes ?? null,
  }))
  const [isSavedAsNew, setIsSavedAsNew] = useState(yarn?.origin !== YarnOrigin.custom)
  const [updatesProjects, setUpdatesProjects] = useState(false)
  const change = (changed: Partial<LibraryYarnFields>) => setFields({ ...fields, ...changed })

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
      <YarnForm
        id={formId}
        fields={fields}
        onChange={change}
        areNameAndFiberRequired
        onSubmit={() =>
          saveYarn.mutate(
            { fields, newId, edited: yarn, isSavedAsNew, updatesProjects },
            { onSuccess: onClose },
          )
        }
      >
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
      </YarnForm>
      {yarn && !isCustom && (
        <p className={styles.explanation}>
          This saves a new custom yarn. The catalog yarn stays as it is.
        </p>
      )}
      {!isSavedAsNew && projectCount > 0 && !updatesProjects && (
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
