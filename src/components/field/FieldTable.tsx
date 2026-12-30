import type { ReactNode } from 'react'
import styles from './FieldTable.module.css'

/** Fields in rows and columns. The titles replace the fields' own labels, which should be hidden. */
export const FieldTable = ({
  columnTitles,
  rows,
}: {
  columnTitles: string[]
  /** Each row has one field per column. */
  rows: { title: string; fields: ReactNode[] }[]
}) => (
  <table className={styles.table}>
    <thead>
      <tr>
        <td />
        {columnTitles.map((columnTitle) => (
          <th key={columnTitle} scope="col">
            {columnTitle}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.map(({ title, fields }) => (
        <tr key={title}>
          <th scope="row">{title}</th>
          {fields.map((field, columnIndex) => (
            <td key={columnTitles[columnIndex]}>{field}</td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
)
