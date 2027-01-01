// Runs against the local Supabase database: npm run db:start, then npm run test:db
import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'
import { after, afterEach, before, beforeEach, test } from 'node:test'
import pg from 'pg'

const DEMO = '00000000-0000-0000-0000-00000000000d'
const OWNER = '00000000-0000-0000-0000-00000000000a'

// Fixed to the local database on purpose, so these tests can never reach the hosted one.
const database = new pg.Client('postgresql://postgres:postgres@127.0.0.1:54322/postgres')

const as = async (user: string) => {
  await database.query('reset role')
  await database.query(`select set_config('request.jwt.claims', $1, true)`, [
    JSON.stringify({ role: 'authenticated', sub: user }),
  ])
  await database.query('set local role authenticated')
}

/** Expects a statement to fail, then carries on with the test's transaction. */
const rejects = async (run: () => Promise<unknown>, pattern: RegExp) => {
  await database.query('savepoint expected_failure')
  await assert.rejects(run, pattern)
  await database.query('rollback to savepoint expected_failure')
}

const createProject = async () =>
  (
    await database.query(
      `insert into projects(type, sort_key) values('weaving', 'a0') returning id`,
    )
  ).rows[0].id

const addAccounts = (client: pg.Client) =>
  client.query(
    `insert into auth.users (id, email, encrypted_password, raw_app_meta_data, raw_user_meta_data)
     values ($1, 'made-up-demo@example.com', 'old', '{"is_demo": true}', '{}'),
       ($2, 'made-up-owner@example.com', 'old', '{}', '{}')`,
    [DEMO, OWNER],
  )

before(() => database.connect())
after(() => database.end())
// Every test runs in a transaction that is rolled back, so nothing is left behind.
beforeEach(async () => {
  await database.query('begin')
  // The samples always have the same ids, so the local demo login cannot have them at the same time.
  await database.query('delete from auth.users')
  await addAccounts(database)
})
afterEach(() => database.query('rollback'))

const changeLogin = (client: pg.Client, user: string, change: string) =>
  client.query(`update auth.users set ${change} where id = $1 returning id`, [user])

test('the login service cannot change the demo login, but still records sign-ins', async () => {
  // This test adds the same accounts from a connection of its own, which would wait for these to be gone.
  await database.query('rollback')
  // Connects as the login service does, since no other account can act as it.
  const loginService = new pg.Client(
    'postgresql://supabase_auth_admin:postgres@127.0.0.1:54322/postgres',
  )
  await loginService.connect()
  try {
    await loginService.query('begin')
    await addAccounts(loginService)
    for (const change of [
      `encrypted_password = 'new'`,
      `email = 'new@example.com'`,
      `email_change = 'new@example.com'`,
      `phone = '15555550100'`,
      `phone_change = '15555550100'`,
      `raw_user_meta_data = '{"name": "new"}'`,
    ]) {
      await loginService.query('savepoint before_change')
      await assert.rejects(
        () => changeLogin(loginService, DEMO, change),
        /The demo login cannot be changed/,
      )
      await loginService.query('rollback to savepoint before_change')
      assert.equal((await changeLogin(loginService, OWNER, change)).rowCount, 1)
      await loginService.query('rollback to savepoint before_change')
    }
    const signIn = await changeLogin(loginService, DEMO, 'last_sign_in_at = now()')
    assert.equal(signIn.rowCount, 1)
  } finally {
    await loginService.end()
  }
})
test('the owner can change the demo password with SQL', async () => {
  const change = await changeLogin(database, DEMO, `encrypted_password = 'new'`)
  assert.equal(change.rowCount, 1)
})
test('the demo holds one WIF file, and has room again once it is deleted', async () => {
  const addWif = (projectId: string) =>
    database.query(
      `insert into wifs(project_id, filename, wif_text) values($1, 'a.wif', '[WIF]')`,
      [projectId],
    )
  await as(DEMO)
  const projectId = await createProject()
  await addWif(projectId)
  // The limit is for the account, not for each project.
  const otherProjectId = await createProject()
  await rejects(() => addWif(otherProjectId), /room for one WIF file/)
  await database.query('delete from wifs')
  await addWif(otherProjectId)

  await as(OWNER)
  const ownProjectId = await createProject()
  await addWif(ownProjectId)
  await addWif(ownProjectId)
})
test('the demo holds two images, and has room again once one is deleted', async () => {
  const addPhotos = (projectId: string, names: string[]) =>
    database.query(
      `insert into photos(project_id, storage_path, thumbnail_path)
       select $1, name || '.jpg', name || '-thumbnail.jpg' from unnest($2::text[]) as names(name)`,
      [projectId, names],
    )
  await as(DEMO)
  const projectId = await createProject()
  await rejects(() => addPhotos(projectId, ['1', '2', '3']), /room for two images/)
  await addPhotos(projectId, ['1', '2'])
  await rejects(() => addPhotos(projectId, ['3']), /room for two images/)
  await database.query(`delete from photos where storage_path = '1.jpg'`)
  await addPhotos(projectId, ['3'])

  await as(OWNER)
  await addPhotos(await createProject(), ['4', '5', '6'])
})
test('the demo cannot fill the storage with files that no image uses', async () => {
  const store = (user: string, count: number) =>
    database.query(
      `insert into storage.objects(bucket_id, name)
       select 'photos', $1 || '/' || gen_random_uuid() || '.jpg' from generate_series(1, $2)`,
      [user, count],
    )
  await as(DEMO)
  await rejects(() => store(DEMO, 9), /room for two images/)
  await store(DEMO, 8)
  await as(OWNER)
  await store(OWNER, 9)
})
test('the demo cannot upload a file while it has two images', async () => {
  await as(DEMO)
  await database.query(
    `insert into photos(project_id, storage_path, thumbnail_path)
     values($1, '1.jpg', '1-thumbnail.jpg'), ($1, '2.jpg', '2-thumbnail.jpg')`,
    [await createProject()],
  )
  await rejects(
    () =>
      database.query(`insert into storage.objects(bucket_id, name) values('photos', $1)`, [
        `${DEMO}/3.jpg`,
      ]),
    /room for two images/,
  )
})

// ---- Samples and reset ----
const tablesWithSamples = [
  'projects',
  'weaving_details',
  'library_yarns',
  'project_yarns',
  'yarn_options',
  'final_design_yarns',
  'palettes',
  'palette_swatches',
  'photos',
  'wifs',
  'cards',
  'spinning_details',
  'spinning_fibers',
  'dyeing_details',
  'dyes',
  'dyeing_steps',
]
const countRows = async () => {
  const counts: Record<string, number> = {}
  for (const table of tablesWithSamples)
    counts[table] = (
      await database.query(`select count(*)::int as count from ${table}`)
    ).rows[0].count
  return counts
}
const reset = () => database.query('select reset_demo()')
const storeFile = (name: string) =>
  database.query(`insert into storage.objects(bucket_id, name) values('photos', $1)`, [name])

test('a reset puts the samples back, whatever was changed', async () => {
  await as(DEMO)
  await reset()
  const sampleCounts = await countRows()
  for (const [table, count] of Object.entries(sampleCounts)) assert.ok(count > 0, table)

  await database.query(`update projects set title = 'Changed'`)
  await database.query(`delete from projects where type = 'spinning'`)
  await createProject()
  await database.query(`insert into library_yarns(origin, hex) values('custom', '#000000')`)
  await reset()
  assert.deepEqual(await countRows(), sampleCounts)
  const { rows } = await database.query(`select from projects where title = 'Changed'`)
  assert.equal(rows.length, 0)
})
test('a reset lists uploaded files for removal, but not the sample photos', async () => {
  await as(DEMO)
  await storeFile(`${DEMO}/uploaded.jpg`)
  await storeFile(`${DEMO}/samples/skeins.jpg`)
  await reset()
  const { rows } = await database.query(
    'select path from unused_files where remove_after <= now() order by path',
  )
  assert.deepEqual(rows, [{ path: `${DEMO}/uploaded.jpg` }])
})
test('only the demo can be reset, and only its own rows', async () => {
  await as(OWNER)
  await createProject()
  await rejects(reset, /Only the demo can be reset/)
  await as(DEMO)
  await reset()
  await as(OWNER)
  assert.equal((await countRows()).projects, 1)
})
test('the samples use exactly the photos in the app', async () => {
  const fileNames = await readdir(new URL('../../src/features/demo/samples/', import.meta.url))
  const photoNames = fileNames.filter((name) => name.endsWith('.jpg'))
  await as(DEMO)
  await reset()
  const { rows } = await database.query('select storage_path, thumbnail_path from photos')
  assert.deepEqual(
    rows.map((photo) => photo.storage_path.split('/samples/')[1]).toSorted(),
    photoNames.toSorted(),
  )
  // Storing them all also checks that the database knows each name.
  for (const { storage_path, thumbnail_path } of rows) {
    await storeFile(storage_path)
    await storeFile(thumbnail_path)
  }
})
test('the samples leave room for one WIF file and two images', async () => {
  await as(DEMO)
  await reset()
  const projectId = await createProject()
  const addPhoto = (path: string) =>
    database.query(
      `insert into photos(project_id, storage_path, thumbnail_path) values($1, $2, $2 || '2')`,
      [projectId, path],
    )
  const addWif = () =>
    database.query(
      `insert into wifs(project_id, filename, wif_text) values($1, 'a.wif', '[WIF]')`,
      [projectId],
    )
  await addWif()
  await rejects(addWif, /room for one WIF file/)
  await addPhoto(`${DEMO}/1.jpg`)
  await addPhoto(`${DEMO}/2.jpg`)
  await rejects(() => addPhoto(`${DEMO}/3.jpg`), /room for two images/)
  // Deleting a sample leaves no room for another.
  await database.query(`delete from photos where storage_path like '%/samples/%'`)
  await rejects(() => addPhoto(`${DEMO}/3.jpg`), /room for two images/)
  await rejects(() => addPhoto(`${DEMO}/samples/more.jpg`), /room for two images/)
  await rejects(() => storeFile(`${DEMO}/samples/more.jpg`), /room for two images/)
})
test('the demo can delete its uploads, but not the sample files', async () => {
  await as(DEMO)
  await storeFile(`${DEMO}/samples/skeins.jpg`)
  await storeFile(`${DEMO}/uploaded.jpg`)
  // Storage sets this when a file is deleted through it, since plain SQL is refused.
  await database.query(`select set_config('storage.allow_delete_query', 'true', true)`)
  await database.query('delete from storage.objects')
  const { rows } = await database.query('select name from storage.objects')
  assert.deepEqual(rows, [{ name: `${DEMO}/samples/skeins.jpg` }])
})
