// Runs against the local Supabase database: npm run db:start, then npm run test:db
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, afterEach, before, beforeEach, test } from 'node:test'
import pg from 'pg'

const OWNER = '00000000-0000-0000-0000-00000000000a'
const OTHER_ACCOUNT = '00000000-0000-0000-0000-00000000000b'

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- rows are asserted, not typed
type Row = any

// Fixed to the local database on purpose, so these tests can never reach the hosted one.
const database = new pg.Client('postgresql://postgres:postgres@127.0.0.1:54322/postgres')
const firstRow = async (statement: string, parameters?: unknown[]): Promise<Row> =>
  (await database.query(statement, parameters)).rows[0]
const asRole = async (role: 'anon' | 'authenticated', user = '') => {
  await database.query('reset role')
  await database.query(`select set_config('request.jwt.claims', $1, true)`, [
    JSON.stringify({ role, ...(user && { sub: user }) }),
  ])
  await database.query(`set local role ${role}`)
}
const as = (user: string) => asRole('authenticated', user)

/** Expects a statement to fail, then carries on with the test's transaction. */
const rejects = async (run: () => Promise<unknown>, pattern: RegExp) => {
  await database.query('savepoint expected_failure')
  await assert.rejects(run, pattern)
  await database.query('rollback to savepoint expected_failure')
}

before(() => database.connect())
after(() => database.end())
// Every test runs in a transaction that is rolled back, so nothing is left behind.
beforeEach(async () => {
  await database.query('begin')
  await database.query('insert into auth.users (id) values ($1), ($2)', [OWNER, OTHER_ACCOUNT])
  await as(OWNER)
})
afterEach(() => database.query('rollback'))

const createProject = async () =>
  (await firstRow(`insert into projects(type,sort_key) values('weaving','a0') returning id`)).id
const createCatalogYarn = async () =>
  (
    await firstRow(
      `insert into library_yarns(origin,brand,line,color_name,hex) values('default','Louet','Euroflax','Indigo','#35496B') returning id`,
    )
  ).id
const createProjectYarn = async (projectId: string, libraryYarnId: string | null = null) =>
  (
    await firstRow(
      `insert into project_yarns(project_id,library_yarn_id,hex,color_name) values($1,$2,'#35496B','Indigo') returning id`,
      [projectId, libraryYarnId],
    )
  ).id

test('another account sees nothing and cannot write as the owner', async () => {
  await createProject()
  await as(OTHER_ACCOUNT)
  assert.equal((await firstRow('select count(*)::int as count from projects')).count, 0)
  await rejects(
    () =>
      database.query(`insert into projects(type,sort_key,owner_id) values('weaving','a0',$1)`, [
        OWNER,
      ]),
    /row-level security/,
  )
})
test('Final Design requires Yarn Options, and blocks removing it there', async () => {
  const projectYarnId = await createProjectYarn(await createProject())
  const addToFinalDesign = () =>
    database.query(`insert into final_design_yarns(project_yarn_id,sort_key) values($1,'a0')`, [
      projectYarnId,
    ])
  await rejects(addToFinalDesign, /foreign key/)
  await database.query(`insert into yarn_options(project_yarn_id,sort_key) values($1,'a0')`, [
    projectYarnId,
  ])
  await addToFinalDesign()
  await rejects(
    () => database.query('delete from yarn_options where project_yarn_id=$1', [projectYarnId]),
    /foreign key/,
  )
  await database.query('delete from final_design_yarns where project_yarn_id=$1', [projectYarnId])
  assert.equal((await firstRow('select count(*)::int as count from yarn_options')).count, 1)
  await database.query('delete from yarn_options where project_yarn_id=$1', [projectYarnId])
})
test('deleting a project removes everything under it', async () => {
  const projectId = await createProject()
  const projectYarnId = await createProjectYarn(projectId)
  await database.query(`insert into yarn_options(project_yarn_id,sort_key) values($1,'a0')`, [
    projectYarnId,
  ])
  await database.query(`insert into final_design_yarns(project_yarn_id,sort_key) values($1,'a0')`, [
    projectYarnId,
  ])
  const paletteId = (
    await firstRow(`insert into palettes(project_id,sort_key) values($1,'a0') returning id`, [
      projectId,
    ])
  ).id
  await database.query(
    `insert into palette_swatches(palette_id,project_yarn_id,sort_key) values($1,$2,'a0')`,
    [paletteId, projectYarnId],
  )
  const photoId = (
    await firstRow(
      `insert into photos(project_id,storage_path,thumbnail_path) values($1,'x','y') returning id`,
      [projectId],
    )
  ).id
  await database.query('update projects set cover_photo_id=$1 where id=$2', [photoId, projectId])
  await database.query('delete from projects where id=$1', [projectId])
  for (const tableName of [
    'project_yarns',
    'yarn_options',
    'final_design_yarns',
    'palettes',
    'palette_swatches',
    'photos',
  ])
    assert.equal(
      (await firstRow(`select count(*)::int as count from ${tableName}`)).count,
      0,
      tableName,
    )
})
test('deleting a library yarn detaches project yarns and keeps their values', async () => {
  const libraryYarnId = await createCatalogYarn()
  const projectYarnId = await createProjectYarn(await createProject(), libraryYarnId)
  await database.query('delete from library_yarns where id=$1', [libraryYarnId])
  assert.deepEqual(
    await firstRow('select library_yarn_id, color_name from project_yarns where id=$1', [
      projectYarnId,
    ]),
    { library_yarn_id: null, color_name: 'Indigo' },
  )
})
test('the catalog refuses a duplicate brand, line and color', async () => {
  await createCatalogYarn()
  await rejects(() => createCatalogYarn(), /unique/)
})
test('cards only hold the kinds their section allows', async () => {
  const projectId = await createProject()
  const add = (section: string, kind: string) =>
    database.query(`insert into cards(project_id,section,kind,sort_key) values($1,$2,$3,'a0')`, [
      projectId,
      section,
      kind,
    ])
  await add('brainstorming', 'note')
  await add('progress', 'note')
  await rejects(() => add('progress', 'wif'), /check/)
  for (const section of ['finalNotes', 'planning', 'progress', 'completed']) {
    await add(section, 'note')
    await addImageCard(projectId, section, section)
  }
  await rejects(() => addImageCard(projectId, 'finalWifs'), /check/)
  await rejects(() => add('brainstorming', 'image'), /check/) // an image card needs a photo
  await rejects(() => add('finalWifs', 'wif'), /check/) // a WIF card needs a file
  const wifId = (
    await firstRow(
      `insert into wifs(project_id,filename,wif_text,shed,drive) values($1,'a.wif','[WIF]','rising','liftplan') returning id`,
      [projectId],
    )
  ).id
  await database.query(
    `insert into cards(project_id,section,kind,wif_id,sort_key) values($1,'finalWifs','wif',$2,'a0')`,
    [projectId, wifId],
  )
})
test('weaving without shafts is allowed, with optional tablet details', async () => {
  const addDetails = async (columns: string, values: string) =>
    database.query(`insert into weaving_details(project_id,${columns}) values($1,${values})`, [
      await createProject(),
    ])
  await addDetails('structure', `'Tapestry'`)
  await addDetails('tablet_count,holes_per_tablet', '24,4')
  await addDetails('shafts', '8')
  await rejects(() => addDetails('tablet_count', '0'), /check/)
  await rejects(() => addDetails('holes_per_tablet', '0'), /check/)
})
test('weaving is multi-shaft unless told otherwise, and changing the kind keeps the other fields', async () => {
  const projectId = await createProject()
  await database.query('insert into weaving_details(project_id, shafts) values($1, 8)', [projectId])
  const details = () =>
    firstRow('select kind, shafts from weaving_details where project_id = $1', [projectId])
  assert.deepEqual(await details(), { kind: 'multiShaft', shafts: 8 })

  await database.query(`update weaving_details set kind = 'inkle' where project_id = $1`, [
    projectId,
  ])
  assert.deepEqual(await details(), { kind: 'inkle', shafts: 8 })
})
test('calculation inputs refuse numbers that leave no answer', async () => {
  const projectId = await createProject()
  await database.query('insert into weaving_details(project_id) values($1)', [projectId])
  const update = (assignment: string) =>
    database.query(`update weaving_details set ${assignment} where project_id = $1`, [projectId])

  for (const column of [
    'length_take_up_pct',
    'width_take_up_pct',
    'length_shrinkage_pct',
    'width_shrinkage_pct',
  ]) {
    await update(`${column} = 0`)
    await update(`${column} = 99.5`)
    await rejects(() => update(`${column} = 100`), /violates check constraint/)
    await rejects(() => update(`${column} = -1`), /violates check constraint/)
  }
  for (const column of ['sett_epi', 'ppi']) {
    await update(`${column} = 0.5`)
    await rejects(() => update(`${column} = 0`), /violates check constraint/)
    await update(`${column} = null`)
  }
})

test('only one of length and picks, and of width and ends, is stored', async () => {
  const projectId = await createProject()
  await database.query(
    'insert into weaving_details(project_id, length_on_loom_in, width_on_loom_in) values($1, 90, 20)',
    [projectId],
  )
  const update = (assignment: string) =>
    database.query(`update weaving_details set ${assignment} where project_id = $1`, [projectId])

  await rejects(() => update('picks_per_project = 1800'), /weaving_details_length_or_picks/)
  await rejects(() => update('total_ends = 360'), /weaving_details_width_or_ends/)
  await update('picks_per_project = 1800, length_on_loom_in = null')
  await update('total_ends = 360, width_on_loom_in = null')
  await rejects(() => update('length_on_loom_in = 0'), /violates check constraint/)
})

test('a project has a fiber size and details, blank unless entered', async () => {
  const projectId = await createProject()
  assert.deepEqual(
    await firstRow('select fiber_size, fiber_details from projects where id = $1', [projectId]),
    { fiber_size: '', fiber_details: '' },
  )
})
test('fixed choices accept only the exact camelCase code', async () => {
  const projectId = await createProject()
  const update = (column: string, value: string) =>
    database.query(`update projects set ${column} = $1 where id = $2`, [value, projectId])
  await update('fiber', 'tencelBamboo')
  await update('status', 'inProgress')
  await rejects(() => update('fiber', 'Cotton'), /invalid input value for enum fiber/)
  await rejects(
    () => update('status', 'in_progress'),
    /invalid input value for enum project_status/,
  )
})
test('sort keys order the way JavaScript orders them', async () => {
  const projectId = await createProject()
  const sortKeys = ['a0', 'Zz', 'a1', 'a0V']
  for (const sortKey of sortKeys)
    await database.query(`insert into palettes(project_id,sort_key) values($1,$2)`, [
      projectId,
      sortKey,
    ])
  assert.deepEqual(
    (await database.query('select sort_key from palettes order by sort_key')).rows.map(
      (palette) => palette.sort_key,
    ),
    [...sortKeys].sort(),
  )
})

// ---- WIF files ----
test('a WIF file is added with its card, and deleted with it', async () => {
  const projectId = await createProject()
  const addWifCard = (section: string, wifId: string) =>
    database.query(
      `select add_wif_card(card_id => gen_random_uuid(), wif_id => $1, project_id => $2, section => $3,
        sort_key => 'a0', filename => 'a.wif', wif_text => '[WIF]', shafts => 8, treadles => 10, ends => 40,
        picks => 60, shed => 'rising')`,
      [wifId, projectId, section],
    )
  const wifId = '00000000-0000-0000-0000-0000000000f1'
  await addWifCard('finalWifs', wifId)
  const card = await firstRow(
    'select kind, section, filename, treadles, shed, drive from cards join wifs on wif_id = wifs.id where cards.project_id=$1',
    [projectId],
  )
  assert.deepEqual(card, {
    kind: 'wif',
    section: 'finalWifs',
    filename: 'a.wif',
    treadles: 10,
    shed: 'rising',
    drive: null,
  })

  // A section that holds no WIF files refuses the card, and the file does not land either.
  await rejects(() => addWifCard('progress', '00000000-0000-0000-0000-0000000000f2'), /check/)
  assert.equal((await firstRow('select count(*)::int from wifs')).count, 1)

  await asRole('anon')
  await rejects(() => addWifCard('finalWifs', wifId), /permission denied/)
  await as(OWNER)
  await database.query('delete from wifs where id=$1', [wifId])
  assert.equal((await firstRow('select count(*)::int from cards')).count, 0)
})

// ---- Photos ----
const addImageCard = async (projectId: string, section = 'progress', name = 'photo') => {
  const storagePath = `${OWNER}/${name}.jpg`
  await database.query(
    `select add_image_card(gen_random_uuid(), gen_random_uuid(), $1, $2, 'a0', $3, $4, 2000, 1500)`,
    [projectId, section, storagePath, `${OWNER}/${name}-thumbnail.jpg`],
  )
  return firstRow(
    `select cards.*, width from cards join photos on photo_id = photos.id where storage_path = $1`,
    [storagePath],
  )
}
const getCover = async (projectId: string) =>
  (await firstRow('select cover_photo_id from projects where id=$1', [projectId])).cover_photo_id

/** A test is one transaction, so its files would all be from the same moment. */
const setTimesAdded = async (fileIds: string[]) => {
  await database.query('reset role')
  for (const tableName of ['photos', 'wifs']) {
    await database.query(`alter table ${tableName} disable trigger touch`)
    for (const [index, fileId] of fileIds.entries())
      await database.query(
        `update ${tableName} set updated_at = now() + $1 * interval '1 minute' where id=$2`,
        [index, fileId],
      )
    await database.query(`alter table ${tableName} enable trigger touch`)
  }
  await as(OWNER)
}

test('the first image added is the cover until another is chosen or it is deleted', async () => {
  const projectId = await createProject()
  assert.equal(await getCover(projectId), null)
  const first = await addImageCard(projectId, 'completed', 'first')
  // Earlier in the tabs.
  const second = await addImageCard(projectId, 'brainstorming', 'second')
  const third = await addImageCard(projectId, 'brainstorming', 'third')
  await setTimesAdded([first.photo_id, second.photo_id, third.photo_id])
  assert.equal(await getCover(projectId), first.photo_id)

  await database.query('update projects set cover_photo_id=$1 where id=$2', [
    third.photo_id,
    projectId,
  ])
  await database.query('delete from photos where id=$1', [first.photo_id])
  assert.equal(await getCover(projectId), third.photo_id)
  const fourth = await addImageCard(projectId, 'brainstorming', 'fourth')
  await setTimesAdded([second.photo_id, third.photo_id, fourth.photo_id])
  await database.query('delete from photos where id=$1', [third.photo_id])
  assert.equal(await getCover(projectId), second.photo_id)
  await database.query('delete from photos where project_id=$1', [projectId])
  assert.equal(await getCover(projectId), null)
})

test('WIF files and images follow the same rules as covers', async () => {
  const projectId = await createProject()
  const addWif = async () =>
    (
      await firstRow(
        `insert into wifs(project_id,filename,wif_text) values($1,'a.wif','') returning id`,
        [projectId],
      )
    ).id
  const addPhoto = async (name: string) =>
    (await addImageCard(projectId, 'completed', name)).photo_id
  const getCovers = async () => {
    const project = await firstRow('select * from projects where id=$1', [projectId])
    return { photo: project.cover_photo_id, wif: project.cover_wif_id }
  }
  const firstWifId = await addWif()
  const photoId = await addPhoto('first')
  const secondWifId = await addWif()
  const lastPhotoId = await addPhoto('last')
  await setTimesAdded([firstWifId, photoId, secondWifId, lastPhotoId])
  assert.deepEqual(await getCovers(), { photo: null, wif: firstWifId })
  await rejects(
    () => database.query('update projects set cover_photo_id=$1 where id=$2', [photoId, projectId]),
    /projects_one_cover/,
  )

  // Each deleted cover gives way to the next one added, of either kind.
  await database.query('delete from wifs where id=$1', [firstWifId])
  assert.deepEqual(await getCovers(), { photo: photoId, wif: null })
  await database.query('delete from photos where id=$1', [photoId])
  assert.deepEqual(await getCovers(), { photo: null, wif: secondWifId })
  // Deleting another file leaves the cover alone.
  await database.query('delete from photos where id=$1', [lastPhotoId])
  assert.deepEqual(await getCovers(), { photo: null, wif: secondWifId })
  await database.query('delete from wifs where id=$1', [secondWifId])
  assert.deepEqual(await getCovers(), { photo: null, wif: null })

  await addWif()
  await database.query('delete from projects where id=$1', [projectId])
  assert.equal((await firstRow('select count(*)::int from wifs')).count, 0)
})

const filesToRemove = async () =>
  (
    await database.query('select path from unused_files where remove_after <= now() order by path')
  ).rows.map((file) => file.path)

test('files are listed for removal when their card or project is deleted', async () => {
  const projectId = await createProject()
  const card = await addImageCard(projectId)
  assert.deepEqual(
    [card.kind, card.section, card.body, card.width],
    ['image', 'progress', '', 2000],
  )
  await addImageCard(projectId, 'brainstorming', 'sketch')
  assert.deepEqual(await filesToRemove(), [])

  await database.query('delete from photos where id = $1', [card.photo_id])
  assert.equal((await firstRow('select count(*)::int as count from cards')).count, 1)
  const photoFiles = [`${OWNER}/photo-thumbnail.jpg`, `${OWNER}/photo.jpg`]
  assert.deepEqual(await filesToRemove(), photoFiles)

  await database.query('delete from projects where id = $1', [projectId])
  assert.deepEqual(await filesToRemove(), [
    ...photoFiles,
    `${OWNER}/sketch-thumbnail.jpg`,
    `${OWNER}/sketch.jpg`,
  ])
  await as(OTHER_ACCOUNT)
  assert.deepEqual(await filesToRemove(), [])
})
test('files listed before their upload are kept for a day, and for good once a card uses them', async () => {
  const projectId = await createProject()
  await database.query('insert into unused_files(path) values($1), ($2)', [
    `${OWNER}/photo.jpg`,
    `${OWNER}/stopped.jpg`,
  ])
  assert.deepEqual(await filesToRemove(), [])
  await addImageCard(projectId)
  assert.deepEqual(
    (
      await database.query(
        `select path, remove_after > now() + interval '23 hours' as waits from unused_files`,
      )
    ).rows,
    [{ path: `${OWNER}/stopped.jpg`, waits: true }],
  )
})
test('a photo is not kept when its card cannot be added', async () => {
  const projectId = await createProject()
  await rejects(() => addImageCard(projectId, 'finalWifs'), /check/)
  assert.equal((await firstRow('select count(*)::int as count from photos')).count, 0)
})
test('deleting an account still lists its files', async () => {
  await addImageCard(await createProject())
  await database.query('reset role')
  await database.query('delete from auth.users where id = $1', [OWNER])
  assert.equal((await filesToRemove()).length, 2)
})
test('stored photos are private, and each account reaches only its own folder', async () => {
  await database.query('reset role')
  assert.equal(
    (await firstRow(`select public from storage.buckets where id = 'photos'`)).public,
    false,
  )
  await as(OWNER)
  const store = (path: string) =>
    database.query(`insert into storage.objects(bucket_id, name) values('photos', $1)`, [path])
  const countFiles = async () =>
    (await firstRow('select count(*)::int as count from storage.objects')).count
  await store(`${OWNER}/photo.jpg`)
  assert.equal(await countFiles(), 1)
  await rejects(() => store(`${OTHER_ACCOUNT}/photo.jpg`), /row-level security/)
  await rejects(() => store('photo.jpg'), /row-level security/)
  await as(OTHER_ACCOUNT)
  assert.equal(await countFiles(), 0)
  await asRole('anon')
  assert.equal(await countFiles(), 0)
})

// ---- Library functions ----
const NEW_YARN_ID = '00000000-0000-0000-0000-0000000000f1'
const libraryYarn = (id: string) => firstRow('select * from library_yarns where id=$1', [id])
const projectYarn = (id: string) =>
  firstRow('select library_yarn_id, color_name, hex from project_yarns where id=$1', [id])
const save = (id: string, fields: object, saveAsNew: boolean, propagate: boolean) =>
  database.query('select save_library_yarn($1,$2,$3,$4,$5)', [
    id,
    fields,
    NEW_YARN_ID,
    saveAsNew,
    propagate,
  ])
const createCustomYarn = async () =>
  (
    await firstRow(
      `insert into library_yarns(origin,color_name,hex) values('custom','Sage','#7C8B6F') returning id`,
    )
  ).id
const importYarns = (added: object[], updated: object[], removed: string[]) =>
  database.query('select import_library_yarns($1,$2,$3)', [
    JSON.stringify(added),
    JSON.stringify(updated),
    removed,
  ])

test('editing a catalog yarn makes a custom copy; projects move only when asked', async () => {
  const libraryYarnId = await createCatalogYarn()
  const projectYarnId = await createProjectYarn(await createProject(), libraryYarnId)
  await save(libraryYarnId, { hex: '#111111', fiber: null }, false, false)
  assert.equal((await libraryYarn(libraryYarnId)).hex, '#35496B')
  assert.deepEqual(
    [
      (await libraryYarn(NEW_YARN_ID)).origin,
      (await libraryYarn(NEW_YARN_ID)).hex,
      (await libraryYarn(NEW_YARN_ID)).brand,
      (await libraryYarn(NEW_YARN_ID)).fiber,
    ],
    ['custom', '#111111', 'Louet', null],
  )
  assert.equal((await projectYarn(projectYarnId)).library_yarn_id, libraryYarnId)
  await save(libraryYarnId, { hex: '#111111' }, false, true) // same new id: a retry, no second copy
  assert.equal((await firstRow('select count(*)::int as count from library_yarns')).count, 2)
  assert.deepEqual(await projectYarn(projectYarnId), {
    library_yarn_id: NEW_YARN_ID,
    color_name: 'Indigo',
    hex: '#111111',
  })
})
test('editing a custom yarn in place: propagate syncs, otherwise projects detach', async () => {
  const customYarnId = await createCustomYarn()
  const projectId = await createProject()
  const projectYarnId = await createProjectYarn(projectId, customYarnId)
  await save(customYarnId, { color_name: 'Sage 2' }, false, true)
  assert.deepEqual(await projectYarn(projectYarnId), {
    library_yarn_id: customYarnId,
    color_name: 'Sage 2',
    hex: '#7C8B6F',
  })
  await save(customYarnId, { color_name: 'Sage 3' }, false, false)
  assert.deepEqual(
    [(await libraryYarn(customYarnId)).color_name, await projectYarn(projectYarnId)],
    ['Sage 3', { library_yarn_id: null, color_name: 'Sage 2', hex: '#7C8B6F' }],
  )
})
test('saving a custom yarn as new keeps the old one', async () => {
  const customYarnId = await createCustomYarn()
  const projectYarnId = await createProjectYarn(await createProject(), customYarnId)
  await save(customYarnId, { color_name: 'Moss' }, true, true)
  assert.deepEqual(
    [
      (await libraryYarn(customYarnId)).color_name,
      (await projectYarn(projectYarnId)).library_yarn_id,
      (await projectYarn(projectYarnId)).color_name,
    ],
    ['Sage', NEW_YARN_ID, 'Moss'],
  )
})
test('saving a custom yarn as new leaves projects linked to the old one unless they move', async () => {
  const customYarnId = await createCustomYarn()
  const projectYarnId = await createProjectYarn(await createProject(), customYarnId)
  await save(customYarnId, { color_name: 'Moss' }, true, false)
  assert.equal((await projectYarn(projectYarnId)).library_yarn_id, customYarnId)
  assert.equal((await libraryYarn(NEW_YARN_ID)).color_name, 'Moss')
})
test('a library yarn is copied into Yarn Options once', async () => {
  const projectId = await createProject()
  const libraryYarnId = await createCatalogYarn()
  const add = async (newId: string) =>
    (
      await firstRow(`select add_yarn_option($1,$2,'a0',$3) as id`, [
        newId,
        projectId,
        libraryYarnId,
      ])
    ).id
  assert.equal(await add(NEW_YARN_ID), NEW_YARN_ID)
  assert.equal(await add(randomUUID()), NEW_YARN_ID)
  assert.deepEqual(await projectYarn(NEW_YARN_ID), {
    library_yarn_id: libraryYarnId,
    color_name: 'Indigo',
    hex: '#35496B',
  })
  assert.equal((await firstRow('select count(*)::int as count from yarn_options')).count, 1)
  await database.query('update library_yarns set hidden_at=now()')
  const otherProjectId = await createProject()
  await rejects(
    () =>
      database.query(`select add_yarn_option($1,$2,'a0',$3)`, [
        randomUUID(),
        otherProjectId,
        libraryYarnId,
      ]),
    /not found/,
  )
})
test('a custom color needs only a color, and a retry adds no second copy', async () => {
  const projectId = await createProject()
  const add = () =>
    database.query(`select add_yarn_option($1,$2,'a0',null,$3)`, [
      NEW_YARN_ID,
      projectId,
      { hex: '#7C8B6F' },
    ])
  await add()
  await add()
  assert.deepEqual(await projectYarn(NEW_YARN_ID), {
    library_yarn_id: null,
    color_name: '',
    hex: '#7C8B6F',
  })
  assert.equal((await firstRow('select count(*)::int as count from project_yarns')).count, 1)
})
test('a project yarn can be added to the library, once, and is then linked to it', async () => {
  const projectYarnId = await createProjectYarn(await createProject())
  const add = (fromId: string, newId: string) =>
    database.query('select add_project_yarn_to_library($1,$2,$3)', [
      fromId,
      newId,
      { color_name: 'Indigo', hex: '#35496B', fiber: 'wool', owner_id: OTHER_ACCOUNT },
    ])
  await add(projectYarnId, NEW_YARN_ID)
  await add(projectYarnId, NEW_YARN_ID)
  const added = await libraryYarn(NEW_YARN_ID)
  assert.deepEqual(
    [added.owner_id, added.origin, added.color_name, added.fiber, added.brand],
    [OWNER, 'custom', 'Indigo', 'wool', ''],
  )
  assert.equal((await projectYarn(projectYarnId)).library_yarn_id, NEW_YARN_ID)
  assert.equal((await firstRow('select count(*)::int as count from library_yarns')).count, 1)
  await rejects(() => add(randomUUID(), randomUUID()), /not found/)
})
test('a yarn added to Final Design is in Yarn Options too', async () => {
  const projectId = await createProject()
  const libraryYarnId = await createCatalogYarn()
  const add = (newId: string, name: string, libraryId: string | null) =>
    database.query(`select ${name}($1,$2,'a0',${name === 'add_yarn_option' ? '' : `'a5',`}$3,$4)`, [
      newId,
      projectId,
      libraryId,
      libraryId ? null : { hex: '#7C8B6F' },
    ])
  await add(NEW_YARN_ID, 'add_yarn_option', libraryYarnId)
  await add(randomUUID(), 'add_final_design_yarn', libraryYarnId) // reuses the yarn of Yarn Options
  const customId = randomUUID()
  await add(customId, 'add_final_design_yarn', null)
  await add(customId, 'add_final_design_yarn', null) // a retry
  const { rows } = await database.query(
    `select project_yarn_id, sort_key, yardage_role, ends from final_design_yarns`,
  )
  assert.deepEqual(
    rows.map((row: Row) => row.project_yarn_id).sort(),
    [NEW_YARN_ID, customId].sort(),
  )
  assert.deepEqual([rows[0].sort_key, rows[0].yardage_role, rows[0].ends], ['a5', 'warp', null])
  assert.equal((await firstRow('select count(*)::int as count from yarn_options')).count, 2)
  await rejects(() => database.query('update final_design_yarns set ends=0'), /ends_check/)
})
test('a palette takes library yarns and custom colors, each once', async () => {
  const projectId = await createProject()
  const libraryYarnId = await createCatalogYarn()
  const paletteId = (
    await firstRow(`insert into palettes(project_id,sort_key) values($1,'a0') returning id`, [
      projectId,
    ])
  ).id
  const add = (newId: string, toPaletteId: string, libraryId: string | null) =>
    database.query(`select add_palette_swatch($1,$2,'a0',$3,$4)`, [
      newId,
      toPaletteId,
      libraryId,
      libraryId ? null : { hex: '#7C8B6F' },
    ])
  await database.query(`select add_yarn_option($1,$2,'a0',$3)`, [
    NEW_YARN_ID,
    projectId,
    libraryYarnId,
  ])
  await add(randomUUID(), paletteId, libraryYarnId) // reuses the yarn of Yarn Options
  const customId = randomUUID()
  await add(customId, paletteId, null)
  await add(customId, paletteId, null) // a retry
  const { rows } = await database.query('select project_yarn_id from palette_swatches')
  assert.deepEqual(
    rows.map((row: Row) => row.project_yarn_id).sort(),
    [NEW_YARN_ID, customId].sort(),
  )
  assert.equal((await firstRow('select count(*)::int as count from yarn_options')).count, 1)
  await rejects(() => add(randomUUID(), randomUUID(), null), /not found/)
})
test('a project yarn is deleted once it is in no list', async () => {
  const projectId = await createProject()
  const projectYarnId = await createProjectYarn(projectId)
  const countYarns = async () =>
    (await firstRow('select count(*)::int as count from project_yarns')).count
  await database.query(`insert into yarn_options(project_yarn_id,sort_key) values($1,'a0')`, [
    projectYarnId,
  ])
  const paletteId = (
    await firstRow(`insert into palettes(project_id,sort_key) values($1,'a0') returning id`, [
      projectId,
    ])
  ).id
  await database.query(
    `insert into palette_swatches(palette_id,project_yarn_id,sort_key) values($1,$2,'a0')`,
    [paletteId, projectYarnId],
  )
  await database.query('delete from yarn_options')
  assert.equal(await countYarns(), 1)
  await database.query('delete from palettes')
  assert.equal(await countYarns(), 0)
})
test('a save cannot change the owner, origin or id through the fields', async () => {
  const customYarnId = await createCustomYarn()
  await save(
    customYarnId,
    { owner_id: OTHER_ACCOUNT, origin: 'default', id: NEW_YARN_ID, color_name: 'X' },
    false,
    false,
  )
  const saved = await libraryYarn(customYarnId)
  assert.deepEqual([saved.owner_id, saved.origin, saved.color_name], [OWNER, 'custom', 'X'])
})
test('import adds, updates linked projects, and hides removed colors', async () => {
  const libraryYarnId = await createCatalogYarn()
  const projectId = await createProject()
  const projectYarnId = await createProjectYarn(projectId, libraryYarnId)
  await importYarns(
    [{ brand: 'Louet', line: 'Euroflax', color_name: 'Weld', hex: '#C9A227', fiber: 'other' }],
    [{ id: libraryYarnId, hex: '#34495F', size: '20/2' }],
    [],
  )
  assert.deepEqual(
    [
      (await libraryYarn(libraryYarnId)).hex,
      (await libraryYarn(libraryYarnId)).size,
      (await projectYarn(projectYarnId)).hex,
    ],
    ['#34495F', '20/2', '#34495F'],
  )
  assert.equal(
    (await firstRow(`select count(*)::int as count from library_yarns where origin='default'`))
      .count,
    2,
  )
  await importYarns([], [], [libraryYarnId])
  assert.ok((await libraryYarn(libraryYarnId)).hidden_at)
  assert.deepEqual(await projectYarn(projectYarnId), {
    library_yarn_id: null,
    color_name: 'Indigo',
    hex: '#34495F',
  })
})
test('a deleted color cannot slip back in as new, but can be restored', async () => {
  const libraryYarnId = await createCatalogYarn()
  await database.query('update library_yarns set hidden_at=now() where id=$1', [libraryYarnId])
  await rejects(
    () =>
      importYarns(
        [{ brand: 'Louet', line: 'Euroflax', color_name: 'Indigo', hex: '#35496B' }],
        [],
        [],
      ),
    /unique/,
  )
  await rejects(() => save(libraryYarnId, {}, false, false), /not found/)
  await importYarns([], [{ id: libraryYarnId }], [])
  assert.equal((await libraryYarn(libraryYarnId)).hidden_at, null)
})
test('one bad entry cancels the whole import', async () => {
  await rejects(
    () =>
      importYarns(
        [
          { color_name: 'Good', hex: '#111111' },
          { color_name: 'Bad', hex: 'blue' },
        ],
        [],
        [],
      ),
    /check/,
  )
  assert.equal((await firstRow('select count(*)::int as count from library_yarns')).count, 0)
})
test('another account cannot edit or import over this library', async () => {
  const libraryYarnId = await createCatalogYarn()
  await as(OTHER_ACCOUNT)
  await rejects(() => save(libraryYarnId, {}, false, false), /not found/)
  await rejects(() => importYarns([], [{ id: libraryYarnId }], []), /not found/)
  await importYarns([], [], [libraryYarnId])
  await as(OWNER)
  assert.equal((await libraryYarn(libraryYarnId)).hidden_at, null)
})

test('signed-out visitors can reach no table and no function', async () => {
  const open = await database.query(`
    select relation.relname as name from pg_class relation
    where relation.relnamespace = 'public'::regnamespace and relation.relkind in ('r', 'v', 'm', 'p')
      and has_table_privilege('anon', relation.oid, 'select, insert, update, delete, truncate')
    union all
    select routine.proname from pg_proc routine
    where routine.pronamespace = 'public'::regnamespace and has_function_privilege('anon', routine.oid, 'execute')`)
  assert.deepEqual(open.rows, [])
  await asRole('anon')
  await rejects(() => database.query('select * from projects'), /permission denied/)
})
test('every table has row level security and a policy', async () => {
  const bare = await database.query(`
    select relation.relname from pg_class relation
    where relation.relnamespace = 'public'::regnamespace and relation.relkind = 'r'
      and (not relation.relrowsecurity or not exists (select from pg_policy policy where policy.polrelid = relation.oid))`)
  assert.deepEqual(bare.rows, [])
})
test('a new table is unreachable until a migration grants access', async () => {
  await database.query('reset role')
  await database.query('create table later_table (id int)')
  for (const role of ['anon', 'authenticated'])
    assert.equal(
      (await firstRow(`select has_table_privilege($1, 'later_table', 'select') as allowed`, [role]))
        .allowed,
      false,
    )
})

test('spinning details and fibers refuse negative numbers, and go with their project', async () => {
  const projectId = await createProject()
  await rejects(
    () =>
      database.query('insert into spinning_details(project_id,yardage_yd) values($1,-1)', [
        projectId,
      ]),
    /check/,
  )
  const addFiber = (ounces: number) =>
    database.query(
      `insert into spinning_fibers(project_id,name,weight_oz,sort_key) values($1,'Silk',$2,'a0')`,
      [projectId, ounces],
    )
  await rejects(() => addFiber(-0.5), /check/)
  await addFiber(1.25)
  await database.query('insert into spinning_details(project_id) values($1)', [projectId])
  const details = await firstRow('select * from spinning_details')
  assert.deepEqual([details.spinning_type, details.ply, details.yardage_yd], ['', '', null])

  await as(OTHER_ACCOUNT)
  for (const tableName of ['spinning_details', 'spinning_fibers'])
    assert.equal((await firstRow(`select count(*)::int as count from ${tableName}`)).count, 0)
  await as(OWNER)
  await database.query('delete from projects where id=$1', [projectId])
  for (const tableName of ['spinning_details', 'spinning_fibers'])
    assert.equal((await firstRow(`select count(*)::int as count from ${tableName}`)).count, 0)
})

test('dyes and dyeing steps refuse impossible values, and go with their project', async () => {
  const projectId = await createProject()
  for (const [column, value] of [
    ['amount_g', -1],
    ['liquid_ml', -1],
    ['hex', 'blue'],
  ])
    await rejects(
      () =>
        database.query(`insert into dyes(project_id,sort_key,${column}) values($1,'a0',$2)`, [
          projectId,
          value,
        ]),
      /check/,
    )
  await rejects(
    () =>
      database.query('insert into dyeing_details(project_id,dry_weight_g) values($1,-1)', [
        projectId,
      ]),
    /check/,
  )
  await database.query('insert into dyeing_details(project_id) values($1)', [projectId])
  const dye = await firstRow(
    `insert into dyes(project_id,sort_key) values($1,'a0') returning form, hex`,
    [projectId],
  )
  assert.deepEqual(dye, { form: 'dry', hex: null })
  const step = await firstRow(
    `insert into dyeing_steps(project_id,sort_key) values($1,'a0') returning is_done, outcome`,
    [projectId],
  )
  assert.deepEqual(step, { is_done: false, outcome: '' })

  const tableNames = ['dyeing_details', 'dyes', 'dyeing_steps']
  await as(OTHER_ACCOUNT)
  for (const tableName of tableNames)
    assert.equal((await firstRow(`select count(*)::int as count from ${tableName}`)).count, 0)
  await as(OWNER)
  await database.query('delete from projects where id=$1', [projectId])
  for (const tableName of tableNames)
    assert.equal((await firstRow(`select count(*)::int as count from ${tableName}`)).count, 0)
})
