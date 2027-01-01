import { makeZip } from './makeZip'
import { openZip } from './openZip'

const makeFile = () =>
  makeZip(
    [
      { name: 'PDFs/Écharpe (Letter).pdf', content: new Blob(['made-up PDF']) },
      { name: 'empty.txt', content: new Blob([]) },
    ],
    new Date(2027, 0, 31, 13, 45, 20),
  )

/** "Folder/note.txt", made smaller as most programs do, in a zip file with a comment. */
const compressedZip =
  'UEsDBBQAAAAIAC2qIV7OPz7ODAAAACwBAAAPAAAARm9sZGVyL25vdGUudHh0KynPzMlRKBkliSABUEsBAhQDFAAAAAgALaohXs4/Ps4MAAAALAEAAA8AAAAAAAAAAAAAAIABAAAAAEZvbGRlci9ub3RlLnR4dFBLBQYAAAAAAQABAD0AAAA5AAAABwBtYWRlIHVw'

const expectFailure = async (run: () => Promise<unknown>, reason: string) => {
  const error = await run().then(
    () => null,
    (failure: Error) => failure,
  )
  expect(error?.message).to.contain(reason)
}

describe('Zip files', () => {
  it('keep the names and contents of files', () => {
    cy.then(async () => {
      const files = await openZip(await makeFile())
      expect([...files.keys()]).to.deep.equal(['PDFs/Écharpe (Letter).pdf', 'empty.txt'])
      const [pdf, empty] = await Promise.all([...files.values()].map((read) => read()))
      expect(await pdf!.text()).to.equal('made-up PDF')
      expect(empty!.size).to.equal(0)
    })
  })

  it('open when another program made them smaller', () => {
    cy.then(async () => {
      const bytes = Uint8Array.from(atob(compressedZip), (letter) => letter.charCodeAt(0))
      const files = await openZip(new Blob([bytes]))
      const note = await files.get('Folder/note.txt')!()
      expect(await note.text()).to.equal('twill '.repeat(50))
    })
  })

  it('do not open when they are damaged, cut off or something else', () => {
    cy.then(async () => {
      const file = await makeFile()
      const bytes = new Uint8Array(await file.arrayBuffer())
      const contentStart = new TextDecoder('latin1').decode(bytes).indexOf('made-up')
      bytes[contentStart] = 0
      const damagedFiles = await openZip(new Blob([bytes]))
      await expectFailure(damagedFiles.get('PDFs/Écharpe (Letter).pdf')!, 'damaged')
      await expectFailure(() => openZip(file.slice(0, file.size - 30)), 'not a zip file')
      await expectFailure(() => openZip(file.slice(file.size - 30)), 'cut off')
      await expectFailure(() => openZip(new Blob(['photo'])), 'not a zip file')
    })
  })
})
