// Runs against the local Supabase database: npm run db:start, then npm run test:db
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, afterEach, before, beforeEach, test } from 'node:test'
import pg from 'pg'

const OWNER = '00000000-0000-0000-0000-00000000000a'
const OTHER_ACCOUNT = '00000000-0000-0000-0000-00000000000b'
const DEMO = '00000000-0000-0000-0000-00000000000d'

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- rows are asserted, not typed
type Row = any
type Backup = { version: number; tables: Record<string, Row[]> }

// Fixed to the local database on purpose, so these tests can never reach the hosted one.
const database = new pg.Client('postgresql://postgres:postgres@127.0.0.1:54322/postgres')
const query = async (statement: string, parameters?: unknown[]): Promise<Row[]> =>
  (await database.query(statement, parameters)).rows

const as = async (user: string) => {
  await query('reset role')
  await query(`select set_config('request.jwt.claims', $1, true)`, [
    JSON.stringify({ role: 'authenticated', sub: user }),
  ])
  await query('set local role authenticated')
}

/** Expects a statement to fail, then carries on with the test's transaction. */
const rejects = async (run: () => Promise<unknown>, pattern: RegExp) => {
  await query('savepoint expected_failure')
  await assert.rejects(run, pattern)
  await query('rollback to savepoint expected_failure')
}

const makeBackup = async (): Promise<Backup> =>
  (await query('select make_backup() as backup'))[0].backup
const restore = (backup: unknown) => query('select restore_backup($1)', [JSON.stringify(backup)])

/** The rows in an order that does not depend on when they were added. */
const sortRows = (tables: Backup['tables']) =>
  Object.fromEntries(
    Object.entries(tables).map(([table, rows]) => [
      table,
      // Choosing the covers changes when a project was last updated. Nothing shows that.
      rows
        .map((row) => JSON.stringify(table === 'projects' ? { ...row, updated_at: null } : row))
        .sort(),
    ]),
  )

/** Fills every table, with a cover that is not the one the database would choose. */
const addEverything = async () => {
  await query(`
    insert into library_yarns (id, origin, brand, line, color_name, hex, hidden_at) values
      ('10000000-0000-4000-8000-000000000001', 'default', 'Made Up', 'Wool', 'Moss', '#4F7342', null),
      ('10000000-0000-4000-8000-000000000002', 'default', 'Made Up', 'Wool', 'Rust', '#C4772E', now());
    insert into projects (id, type, title, sort_key, pdf_export_layouts) values
      ('20000000-0000-4000-8000-000000000001', 'weaving', 'Scarf “Ünique”', 'a0', '{"a5": {"pageCount": 2}}'),
      ('20000000-0000-4000-8000-000000000002', 'spinning', 'Singles', 'a1', '{}'),
      ('20000000-0000-4000-8000-000000000003', 'dyeing', 'Skeins', 'a2', '{}');
    insert into weaving_details (project_id, sett_epi) values ('20000000-0000-4000-8000-000000000001', 12.5);
    insert into spinning_details (project_id, ply) values ('20000000-0000-4000-8000-000000000002', '2-ply');
    insert into spinning_fibers (project_id, name, sort_key) values ('20000000-0000-4000-8000-000000000002', 'Silk', 'a0');
    insert into dyeing_details (project_id, dye_type) values ('20000000-0000-4000-8000-000000000003', 'acid');
    insert into dyes (project_id, name, sort_key) values ('20000000-0000-4000-8000-000000000003', 'Blue', 'a0');
    insert into dyeing_steps (project_id, name, sort_key) values ('20000000-0000-4000-8000-000000000003', 'Soak', 'a0');
    insert into photos (id, project_id, storage_path, thumbnail_path, updated_at) values
      ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '${OWNER}/one.jpg',
        '${OWNER}/one-thumbnail.jpg', now() - interval '1 day'),
      ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', '${OWNER}/two.jpg',
        '${OWNER}/two-thumbnail.jpg', now());
    insert into wifs (id, project_id, filename, wif_text) values
      ('40000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'draft.wif', E'[WIF]\\r\\nVersion=1.1');
    insert into cards (project_id, section, kind, body, photo_id, wif_id, sort_key) values
      ('20000000-0000-4000-8000-000000000001', 'progress', 'note', E'Two\\nlines', null, null, 'a0'),
      ('20000000-0000-4000-8000-000000000001', 'progress', 'image', '', '30000000-0000-4000-8000-000000000001', null, 'a1'),
      ('20000000-0000-4000-8000-000000000001', 'finalWifs', 'wif', '', null, '40000000-0000-4000-8000-000000000001', 'a0');
    insert into project_yarns (id, project_id, library_yarn_id, hex) values
      ('50000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
        '10000000-0000-4000-8000-000000000001', '#4F7342');
    insert into yarn_options (project_yarn_id, sort_key) values ('50000000-0000-4000-8000-000000000001', 'a0');
    insert into final_design_yarns (project_yarn_id, ends, sort_key) values ('50000000-0000-4000-8000-000000000001', 120, 'a0');
    insert into palettes (id, project_id, name, sort_key) values
      ('60000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'Forest', 'a0');
    insert into palette_swatches (palette_id, project_yarn_id, sort_key) values
      ('60000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', 'a0');
    update projects set cover_photo_id = '30000000-0000-4000-8000-000000000002'
    where id = '20000000-0000-4000-8000-000000000001';
  `)
}

before(() => database.connect())
after(() => database.end())
// Every test runs in a transaction that is rolled back, so nothing is left behind.
beforeEach(async () => {
  await query('begin')
  await query(
    `insert into auth.users (id, raw_app_meta_data)
     values ($1, '{}'), ($2, '{}'), ($3, '{"is_demo": true}')`,
    [OWNER, OTHER_ACCOUNT, DEMO],
  )
  await as(OWNER)
})
afterEach(() => query('rollback'))

test('a backup has every table that belongs to an account', async () => {
  const tables = await query(`
    select table_name from information_schema.columns
    where table_schema = 'public' and column_name = 'owner_id'
      -- Files that wait to be deleted are not worth keeping.
      and table_name <> 'unused_files'
    order by table_name`)
  await addEverything()
  const backup = await makeBackup()
  assert.deepEqual(
    Object.keys(backup.tables).sort(),
    tables.map(({ table_name }) => table_name),
  )
  for (const [table, rows] of Object.entries(backup.tables))
    assert.notEqual(rows.length, 0, `${table} is empty, so the other tests do not cover it`)
})

test('a restore brings back exactly what was there, and removes what came later', async () => {
  await addEverything()
  const backup = await makeBackup()
  await query(`
    update projects set title = 'Damaged';
    delete from cards;
    delete from photos where id = '30000000-0000-4000-8000-000000000001';
    insert into projects (type, title, sort_key) values ('weaving', 'Added later', 'a5');
    insert into library_yarns (origin, color_name, hex) values ('custom', 'Added later', '#000000');
  `)
  await restore(backup)
  assert.deepEqual(sortRows((await makeBackup()).tables), sortRows(backup.tables))
  assert.deepEqual(await query('select path from unused_files'), [], 'no used file is listed')
})

test('the files of photos that the backup does not have are listed for deletion', async () => {
  const emptyBackup = await makeBackup()
  await addEverything()
  await restore(emptyBackup)
  assert.equal((await query('select from unused_files')).length, 4)
  assert.deepEqual(await query('select from projects'), [])
})

test('a restore leaves other accounts alone', async () => {
  const backup = await makeBackup()
  await as(OTHER_ACCOUNT)
  await addEverything()
  await as(OWNER)
  await restore(backup)
  await as(OTHER_ACCOUNT)
  assert.equal((await query('select from projects')).length, 3)
})

test('another account can restore it, with its own folder for the photos', async () => {
  await addEverything()
  const backup = await makeBackup()
  await query('delete from projects')
  await query('delete from library_yarns')
  await as(OTHER_ACCOUNT)
  await restore(backup)
  assert.deepEqual(await query('select storage_path, thumbnail_path from photos order by id'), [
    {
      storage_path: `${OTHER_ACCOUNT}/one.jpg`,
      thumbnail_path: `${OTHER_ACCOUNT}/one-thumbnail.jpg`,
    },
    {
      storage_path: `${OTHER_ACCOUNT}/two.jpg`,
      thumbnail_path: `${OTHER_ACCOUNT}/two-thumbnail.jpg`,
    },
  ])
})

test('a backup from before a table or column existed still works', async () => {
  await addEverything()
  const { version, tables } = await makeBackup()
  delete tables.dyes
  for (const project of tables.projects!) delete project.fiber_details
  await restore({ version, tables })
  assert.deepEqual(await query('select from dyes'), [])
  assert.deepEqual(await query('select distinct fiber_details from projects'), [
    { fiber_details: '' },
  ])
})

test('a file that is not a usable backup changes nothing', async () => {
  await addEverything()
  const { version, tables } = await makeBackup()
  for (const [backup, reason] of [
    [{}, /version/],
    [{ version: version + 1, tables }, /version/],
    [{ version }, /not a complete backup/],
    [{ version, tables: { projects: [], library_yarns: 'none' } }, /not a complete backup/],
    [{ version, tables: { ...tables, looms: [] } }, /looms/],
    [{ version, tables: { ...tables, dyes: [{ brightness: 1 }] } }, /brightness/],
    // Fails halfway, after everything was deleted.
    [{ version, tables: { ...tables, projects: [] } }, /foreign key/],
  ] as const)
    await rejects(() => restore(backup), reason)
  assert.deepEqual(sortRows((await makeBackup()).tables), sortRows(tables))
})

test('the demo cannot be restored, and nobody can without signing in', async () => {
  const backup = await makeBackup()
  await as(DEMO)
  await rejects(() => restore(backup), /The demo cannot be restored/)
  await query('reset role')
  await query('set local role anon')
  await rejects(() => makeBackup(), /permission denied/)
  await rejects(() => restore(backup), /permission denied/)
})

// One file for each backup_version. Never change them: backups like these exist outside the app.
test('the first version of a backup can still be restored', async () => {
  const backup = JSON.parse(
    await readFile(new URL('backups/version-1.json', import.meta.url), 'utf8'),
  ) as Backup
  await restore(backup)
  const restored = await makeBackup()
  for (const [table, rows] of Object.entries(backup.tables))
    assert.equal(restored.tables[table]?.length, rows.length, table)
  assert.deepEqual(
    await query(
      'select title, cover_photo_id is not null as has_cover from projects order by sort_key',
    ),
    [
      { title: 'Scarf “Ünique”', has_cover: true },
      { title: 'Singles', has_cover: false },
      { title: 'Skeins', has_cover: false },
    ],
  )
})
