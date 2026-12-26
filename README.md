# LabelDetail

Graded-card price dashboard for labeldetail.com.

## Local

```bash
cd C:\Users\oldca\Downloads\labeldetail\webapp
npm install
npm run refresh
npm run fill-missing
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Without `neon_url`, the site reads `data/snapshot.json`. Set pages have a screenshot board at `/sets/30th-celebration/board`.

## Neon

Create a Neon database, then set this environment variable:

```bash
neon_url=postgresql://USER:PASSWORD@ep-example-pooler.region.aws.neon.tech/neondb?sslmode=require
```

Use the **pooled** connection string. In the Neon Connect modal, turn **Connection pooling ON**. The hostname should include `-pooler`.

The website reads `neon_url` on the server. If the table is empty, it seeds itself from `data/snapshot.json`. You can also seed manually:

```bash
npm run seed-neon
```

If Neon is unreachable, the site falls back to the local snapshot so pages still load.

## Vercel

1. Import `johnyi0x/labeldetail`.
2. Framework: Next.js. Root directory: leave as the repo root.
3. Add environment variable `neon_url` with the pooled Neon URL.
4. Deploy.

`npm run refresh` rebuilds `data/snapshot.json`. After a refresh, run `npm run seed-neon` so Neon gets the new prices.
