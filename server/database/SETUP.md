# Local Database Setup (PostgreSQL)

Two databases are used: `inventory_dev` (the app) and `inventory_test` (integration tests only, emptied on every run).
Commands ask for the password at a prompt. Never put a password in git or on the command line.

Run from the project root:

```powershell
createdb -U postgres inventory_dev
createdb -U postgres inventory_test
psql -U postgres -d inventory_dev  -v ON_ERROR_STOP=1 -1 -f server/database/schema.sql
psql -U postgres -d inventory_test -v ON_ERROR_STOP=1 -1 -f server/database/schema.sql
```

Optional sample products and customers (development only, run once):

```powershell
psql -U postgres -d inventory_dev -v ON_ERROR_STOP=1 -1 -f server/database/seed.sql
```

For the full demo instead (25 products, 14 customers, 47 orders with their history), first create an administrator with
`npm run admin:create` in `server/`, then run this on the otherwise empty database:

```powershell
psql -U postgres -d inventory_dev -v ON_ERROR_STOP=1 -1 -f server/database/demo.sql
```

Then set the `DB_*` values in `server/.env` and `server/.env.test`, and check the result (read-only):

```powershell
cd server
npm run db:check
npm run db:check:test
```

`schema.sql` only works on an empty database: if a table already exists it stops and changes nothing.
