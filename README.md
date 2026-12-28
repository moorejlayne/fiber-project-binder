# Fiber Project Binder

A project tracker for weaving, spinning and dyeing.

## Develop

Needs Node 22.12 or newer.

```sh
npm install
npm run dev        # http://localhost:5173
npm run cypress    # Cypress in interactive mode
npm test           # component and end-to-end tests, then the 90% coverage gate

npm run db:start   # local Supabase database; needs Docker
npm run test:db    # database tests
```

Merging to `main` runs the same checks, then publishes to GitHub Pages at
https://fiber.moorejlayne.com.
