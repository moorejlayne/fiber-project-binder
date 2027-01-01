// Runs against the local Supabase database: npm run db:start, then npm run test:db
import assert from 'node:assert/strict'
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
