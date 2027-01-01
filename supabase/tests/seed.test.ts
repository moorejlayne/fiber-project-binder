// Runs against the local Supabase database: npm run db:start, then npm run test:db
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, afterEach, before, beforeEach, test } from 'node:test'
import pg from 'pg'

// Fixed to the local database on purpose, so these tests can never reach the hosted one.
const database = new pg.Client('postgresql://postgres:postgres@127.0.0.1:54322/postgres')
const seed = await readFile(new URL('../seed.sql', import.meta.url), 'utf8')

before(() => database.connect())
after(() => database.end())
// Accounts are deleted inside a transaction that is rolled back, so local data is safe and the result
// does not depend on it.
beforeEach(async () => {
  await database.query('begin')
  await database.query('delete from auth.users')
})
afterEach(() => database.query('rollback'))

test('creates a login that owns every sample row', async () => {
  await database.query(seed)
  const { rows: accounts } = await database.query(
    `select id, encrypted_password = extensions.crypt('local-weaver', encrypted_password) as password_matches
     from auth.users where email = 'weaver@example.com' and email_confirmed_at is not null`,
  )
  assert.equal(accounts.length, 1)
  assert.equal(accounts[0].password_matches, true)

  for (const [table, expectedRows] of [
    ['projects', 4],
    ['weaving_details', 2],
    ['spinning_details', 1],
    ['spinning_fibers', 2],
    ['dyeing_details', 1],
    ['dyes', 1],
    ['dyeing_steps', 3],
    ['cards', 5],
  ]) {
    const { rows: ownedRows } = await database.query(
      `select from public.${table} where owner_id = $1`,
      [accounts[0].id],
    )
    assert.equal(ownedRows.length, expectedRows, `${table} rows`)
  }
})

test('creates a demo login without any projects', async () => {
  await database.query(seed)
  const { rows } = await database.query(
    `select encrypted_password = extensions.crypt('local-demo', encrypted_password) as password_matches,
       public.is_demo(id::text) as is_demo,
       (select count(*)::int from public.projects where owner_id = accounts.id) as projects
     from auth.users as accounts where email = 'demo@example.com'`,
  )
  assert.deepEqual(rows, [{ password_matches: true, is_demo: true, projects: 0 }])
})

test('refuses a database that already has an account', async () => {
  await database.query('insert into auth.users (id) values (gen_random_uuid())')
  await assert.rejects(() => database.query(seed), /already has an account/)
})
