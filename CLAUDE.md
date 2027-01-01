# Fiber Project Binder

Progressive Web App for one hobbyist's weaving, spinning and dyeing projects.
React, TypeScript and Vite in the browser; Supabase for the database, login and file storage.
There is no server code of our own.

## Commands

- `npm run dev`: dev server at http://localhost:5173, using the local database (`npm run db:start`)
- `npm test`: all Cypress tests, then the coverage gate
- `npm run test:component` and `npm run test:e2e`: one kind of test; add `-- --spec <path>` to the first for one file
- `npm run db:start`, then `npm run test:db`: database tests on local Supabase (needs Docker)
- `npm run db:migrate`, then `npm run db:types` (while the local database is running): apply new migrations to the local database, keeping its
  data, and update the generated types. `npm run db:reset` erases local data and
  restores the test login and sample projects in `supabase/seed.sql`, so use it only after editing that file
  or a migration that the local database has already run
- `npm run lint`, `npm run format`, `npm run build` (the build also type-checks)

## Rules

- **This repository is public.** Never commit secrets, planning documents, or real WIF files.
  Tests that need a WIF use a made-up one. Supabase's publishable key is meant for browsers and may
  be committed; the secret (service role) key never belongs here.
- **All code has tests.** CI fails under 90% for lines, branches, functions or statements. Files no
  test loads count as uncovered.
- **Tests are Cypress.** Component and logic tests sit beside the code as `*.cy.tsx` or `*.cy.ts`.
  Whole-app tests are in `cypress/e2e/`. Database tests use Node's own test runner.
- **Database changes are migrations** in `supabase/migrations/`, with tests in `supabase/tests/`. Never
  edit a migration that has reached the hosted project; add a new one. A new table needs
  `owner_id`, row level security, the `owner_only` policy and an explicit grant to `authenticated`.
- **Old backups must stay restorable.** A new table goes in the `backup_tables` function, and a new column needs a
  default or must allow null. For any other change to the tables, follow "Backup and restore" in the README.
- **`supabase/` defines both the local and the hosted database.** Never change the hosted tables or
  settings by hand; the README has the steps to apply them.
- **The app has its own subdomain,** `fiber.moorejlayne.com`, so other sites on the main domain cannot
  read its browser storage. Do not move it to a sub-path.
- **User text is never rendered as raw HTML.** The login token is in browser storage, so a script
  injection would expose it.
- **Keep dependencies few**, for the same reason.

## Pull requests

- Reply to review comments, but never resolve them. The owner does that.

## Coding style

- Use full words for all variables, even in tests and anonymous functions. For example,
  `for (const elementName of allElements)` instead of `for (const i of arr1)`.
- Always use arrow functions, for components, hooks and helpers too. The lint check enforces this.
  If something only works as a `function`, such as code that needs its own `this`, disable the rule on
  that line and say why.
- When adding new files, nest them inside a hierarchical file structure instead of keeping everything
  at the root level. Only files that a tool looks for at the root belong there.
- Two files in a folder never have names that differ only in capitals or extension, such as `Backup.tsx` and
  `backup.ts`. An import on a Mac can find the wrong one, and CI does not notice.
- Values with a fixed set of choices are Postgres enums of camelCase codes, such as `inProgress` or `tencelBamboo`, in
  the database and in code. The interface maps them to display text. Column names stay snake_case,
  because Postgres lowercases unquoted names.
- In code, use the enums in `src/enums/`, such as `ProjectStatus.inProgress`, never the bare text. The
  migrations define the choices, and the build fails if the two differ.
- **Prefer one shared component with options over several specific ones.** Before writing a component,
  look in `src/components/` for one to use or extend. For example, every button is a `Button` with a
  `variant`, not a `DeleteProjectButton`. A repeated pattern, such as a card or a field, moves to
  `src/components/` when a second place needs it.
- Edits save by themselves through `useAutosave`, which keeps them until the database has them. There
  are no save buttons on project pages.
- Anything that permanently removes something is a `Button` with the `warning` variant and a
  `confirmation`.
- Without a connection, everything can be viewed and nothing changed. Fields handle that themselves. Give a
  `Button` that changes stored data `changesData`, unless it is a `warning` or `tile`. A new query that a
  page needs also goes in `src/app/offline/saveForOffline.ts`.
- Group a feature's files in subfolders, such as `project-list/` for a page and `api/` for database
  calls. Group shared components the same way, such as `layout/footer/`.
- Styles are CSS modules beside each component. Colors and fonts come from the variables in
  `src/styles/theme.css`. Use the `--color` variables, each with one meaning, not the dyes they are made from.

## Deployment

A push to `main` runs CI, then publishes `dist` to GitHub Pages. The domain is set in
the repository's Pages settings; a `CNAME` file has no effect with this publishing method. The build copies `index.html` to
`404.html` so page links and refreshes work.
