# Fiber Project Binder

A project tracker for weaving, spinning and dyeing.

## Develop

Needs Node 22.12 or newer.

```sh
npm install
npm run db:start   # local database; needs Docker, see "Database" below
npm run dev        # http://localhost:5173
npm run cypress    # Cypress in interactive mode
npm test           # component and end-to-end tests, then the 90% coverage gate
```

## Offline

The published app can be installed, and shows everything without a connection, but changes need one:

- **The app itself** is kept by a service worker, set up in `config/pwa/`. Only a build has it, so try it with
  `npm run build` and `npm run preview`, which use the hosted project.
- **Projects, drafts, yarns and small photos** are loaded in the background by `src/app/offline/`, and
  kept in the browser until signing out. Large photos are kept once opened.

A new version waits until someone chooses **Reload** in the message about it, or closes every window of the app.

## Database

`supabase/` holds everything that defines the database, for both the copy on your computer and the
hosted project. The Supabase tools require that folder name.

- `migrations/`: the tables, access rules and functions, as SQL files applied in order
- `config.jsonc`: settings, such as public sign-ups being off
- `seed.sql`: a test login and sample projects, only for the local copy
- `tests/`: checks that run only against the local copy

Data is never shared. `npm run dev` uses the local copy, which starts with made-up data, and only the
published app uses the hosted project.

### Work on the local copy

Needs [Docker](https://docs.docker.com/desktop/) running.

```sh
npm run db:start   # start it, applying migrations the first time

# these need it to be running
npm run test:db    # database tests
npm run db:migrate # apply new migrations, keeping local data
npm run db:reset   # rebuild it from the migrations and seed.sql, erasing other local data
npm run db:stop    # stop it, keeping local data
```

To view or edit tables, open Supabase Studio at http://127.0.0.1:54323 while it is running and choose
**Table Editor**. Any other database app can connect to
`postgresql://postgres:postgres@127.0.0.1:54322/postgres`. Both bypass the access rules, so they show
every row.

Sign in to the local app as `weaver@example.com` with the password `local-weaver`, or to the demo login as
`demo@example.com` with `local-demo`, which starts empty until you choose **Reset demo**. If your local
copy is older than this login, run `npm run db:reset` once to create it. The local copy sends no
real email; read password reset messages at http://127.0.0.1:54324.

### Change the tables

Changes made to tables in Studio exist only on your computer. To keep one, write it as a migration:

```sh
npx supabase migration new add_something   # creates an empty file in supabase/migrations/

# these need the local copy to be running (npm run db:start)
npm run db:migrate                         # applies it to the local copy, keeping its data
npm run db:types                           # updates the TypeScript types to match
```

If a migration that your local copy has already run is edited, for example during review, `db:migrate`
skips the edit, and a later migration may then fail. Use `npm run db:reset` instead.

A new choice in an enum also goes in the matching file in `src/enums/`. The build fails until it does.

Once a migration has run on the hosted project, never edit it. Add another one instead.

### Update the hosted project

Merging does not change the hosted database, and it publishes the app within minutes. Run new migrations
**before** merging, or the published app will ask for columns that do not exist yet. A migration must
therefore also work with the app as it was.

Do this once per computer, using the project reference
from the address of its Supabase dashboard:

```sh
npx supabase login
npx supabase link <project reference>
```

Then, on the pull request's branch:

```sh
npm run hosted:preview    # list the migrations that would run, changing nothing
npm run hosted:migrate    # run them, after asking you to confirm
```

If `config.jsonc` changed, compare and apply the settings too:

```sh
npx supabase config diff
npx supabase config push
```

## Demo login

A shared login for showing the app to others. An account is a demo when its `app_metadata` has `is_demo` set to
`true`, which only someone with access to the database can change. The database then:

- refuses a new password, email, phone number or user metadata, which any signed-in user could otherwise ask for
- holds one WIF file and two images for the whole account, whoever added them

**Reset demo**, a button only this login has, deletes everything in the account and adds the sample projects again. The
samples are in the `reset_demo` function, so changing one takes a migration. Their photos are in
`src/features/demo/samples/`, and the button uploads those that the demo's storage does not have yet. A new photo also
has to be named in `is_demo_sample`. The samples do not count toward the limits, and their files cannot be deleted.

To create it, add a user in the Supabase dashboard, then run this in its **SQL Editor** with the right email:

```sql
update auth.users set raw_app_meta_data = raw_app_meta_data || '{"is_demo": true}'
where email = 'demo@example.com';
```

Then sign in to it and choose **Reset demo**, which adds the samples.

The dashboard cannot change the password of a demo login either. Use SQL:

```sql
update auth.users set encrypted_password = extensions.crypt('the new password', extensions.gen_salt('bf'))
where email = 'demo@example.com';
```

## Photos

The browser shrinks each photo before uploading it: a JPEG of at most 2000 px on its longest side, and one
of 800 px for cards. This also removes hidden details such as the location. Both go in a private storage
bucket and are shown through temporary links.

Firefox and Chrome cannot open HEIC, the iPhone's format, so [libheif](https://github.com/strukturag/libheif)
converts it, through the unmodified [libheif-js](https://github.com/catdad-experiments/libheif-js) package.
It is under the LGPL-3.0 license and downloads as its own file, only when it is first needed.

SQL cannot delete stored files. When a photo's row is deleted, the database lists its files in
`unused_files`, and the app then deletes them. Files are also listed before they are uploaded, so an upload
that stops halfway is cleaned up a day later. Never delete rows from `storage.objects` by hand.

## PDF export

Each project has a page where its content is arranged for printing, on a grid for Letter and another for A5. It
starts with a default layout, which is not saved until something is changed. Both
layouts are saved in the `pdf_export_layouts` column of the project, which lists the place and size of each block by
the id of what it shows. A block whose content was deleted is left out when a layout is read.

[PDFKit](https://pdfkit.org) makes the PDF in the browser (`src/services/pdf/`). It is large, so it is loaded only on this
page. Text uses the app's own fonts. PDFKit takes two weights of one variable font file for the same font, so body text
and headings each use a different family. Characters that the fonts do not have, such as emoji, are drawn as small
pictures. Threadings and treadlings are split into strips, as many as give the largest squares in their block.

## Backup and restore

**Backup & Restore**, in the footer, saves one `.zip` file with everything in the account:

| In the file   | Contents                                                         | Needed to restore |
| ------------- | ---------------------------------------------------------------- | ----------------- |
| `backup.json` | Every row of every table                                         | Yes               |
| `Photos/`     | Each photo and its thumbnail                                     | Yes               |
| `WIFs/`       | The original WIF files                                           | No                |
| `PDFs/`       | Each project, with the pages as arranged and then the rest of it | No                |

Restoring replaces everything in the account. Missing photos are uploaded first, and then the database function
`restore_backup` replaces all rows at once, or none if anything fails. The demo login can make a backup, but not restore one.

Backups are meant to outlive changes to the tables, so a migration has to keep old ones working:

- A new table goes in the `backup_tables` function, after the tables it points to.
- A new column needs a default, or must allow null.
- Anything else, such as a renamed column or enum value, also raises `backup_version`. `restore_backup` then needs a
  step that turns older data into the new form, and `supabase/tests/backups/` needs a file of the new version.

`supabase/tests/backup.test.ts` fails when one of these is forgotten.

## WIF files

The original text of a WIF file is stored in the `wifs` table, and `src/services/wif/` reads it again each time
it is shown. It reads what it can from incomplete files, and lists the rest as warnings. The first
image or WIF added to a project becomes its cover in the project list, until another is chosen.

The draft viewer draws only the part that can be seen, on one canvas the size of the window. A real draft has
hundreds of thousands of cells, too many for one page element each.

Never commit a real WIF file. Tests use the made-up ones in `cypress/support/madeUpWif.ts`.

## Yarn library

The catalog starts empty. **Import yarns** on the library page reads JSON files, each a list of colors, and shows
what they would change before anything is saved. Real color files stay out of this repository.

| Field                           | Contents                                                                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------ |
| `brand`, `line`, `color_name`   | Required                                                                                   |
| `hex`                           | Required, such as `#35496B`                                                                |
| `color_number`, `size`, `notes` | Optional text                                                                              |
| `source_url`                    | Optional; where the color came from                                                        |
| `fiber`                         | Optional; the name the app shows, such as `Tencel/Bamboo`                                  |
| `is_complete_pull`              | `true` if the file has every color of the line. Colors missing from it can then be removed |

Two colors are the same one if their brand, line and number match, or their name when there is no number.
A blank optional field leaves the catalog as it is. Catalog colors are hidden rather than deleted, so a later
import can offer them again.

### Gather yarn colors

`.claude/skills/update-yarn-colors/` holds a [Claude Code skill](https://code.claude.com/docs/en/skills) that reads
yarn shops' pages and makes these files. It needs [Claude Code](https://code.claude.com/docs/en/overview), and Python 3
with [Pillow](https://pillow.readthedocs.io/en/stable/installation/basic-installation.html) to measure colors from
photos.

1. In this folder, run `claude`.
2. Type the skill's name and the yarn lines you want, or no lines to choose from a list:

   ```
   /update-yarn-colors Maurice Brassard Cotton 8/2
   ```

3. Allow it to read the shops' pages and run its script when Claude asks.
4. Look at `check.png`, which shows each photo beside its measured color, and ask for corrections.
5. In the app, choose **Yarn library**, then **Import yarns**, and pick the JSON file.

The files go in `yarn-colors/`, which Git ignores. Colors are approximate, because lighting, screens and dye lots
vary. The skill lists the yarn lines it knows and where each one's colors come from. To add a line, add it to that
table.

## Calculation formulas

Picks per inch is measured on the loom, so shrinkage affects only the finished size.

| Result                   | Formula                                                                                        |
| ------------------------ | ---------------------------------------------------------------------------------------------- |
| Warp length              | (length on loom × projects + sampling) ÷ (1 − length take-up) + fringe × projects + loom waste |
| Warp yarn                | warp length × ends ÷ 36                                                                        |
| Weft yarn                | (picks × projects + sampling × ppi) × width on loom ÷ (1 − width take-up) ÷ 36                 |
| Total yarn               | warp yarn + weft yarn                                                                          |
| Final length per project | (length on loom + fringe) × (1 − length shrinkage)                                             |
| Final width              | width on loom × (1 − width take-up) × (1 − width shrinkage)                                    |

Lengths are in inches. Length and width on the loom come from picks ÷ ppi and ends ÷ sett when those are
entered instead.

One test compares the formulas with
[Handwoven's worked example](https://handwovenmagazine.com/calculating-yarn/). They agree within 1%; the
difference is that the example adds 10% where this divides by 0.90, and it rounds.

## Deployment

Merging to `main` runs the same checks, then publishes to GitHub Pages at
https://fiber.moorejlayne.com.

The app's footer shows its version, such as `0.1.25`. The last number is the CI run that built it; the
rest is set in `.github/workflows/ci.yml`. Local copies show "Development version".
