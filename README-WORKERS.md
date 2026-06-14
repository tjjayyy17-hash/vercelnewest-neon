# Moonshot Next.js Deployment

This folder is the deployable app. It makes Twitter/X embeds work because `/vote/<contract_id>` returns Open Graph and Twitter meta tags in the first server response.

The visible vote page is the same generic Moonshot HTML from `public/mbmp-moonshot-solana-generic.html`. The Next route only injects server-side social tags into the `<head>` so Twitter/X can read the card before JavaScript runs.

## Files

Keep this structure:

```text
deployment-folder/
  app/
  public/
    mbmp-moonshot-solana-generic.html
    frame.html
  scripts/
  package.json
  package-lock.json
  next.config.mjs
  README-WORKERS.md
```

If you have a `frame.html` file, put it here:

```text
deployment-folder/public/frame.html
```

That makes it available at:

```text
https://your-vercel-app.vercel.app/frame.html
```

## Deploy On Vercel

1. Push or upload the app files to GitHub.
2. In Vercel, click `Add New Project`.
3. Import the repo or folder.
4. Use these settings:

```text
Framework Preset: Next.js
Root Directory: moonshot-next-deploy, if the repo contains that folder
Root Directory: leave empty, if package.json is at the repo root
Install Command: npm install
Build Command: npm run build
Output Directory: leave empty
```

5. Deploy.

No Express server is needed. Vercel runs the Next.js routes for you.

## Optional Environment Variables

The app works without these, but you can set them in Vercel if needed:

```text
NEXT_PUBLIC_SITE_URL=https://your-vercel-app.vercel.app
BACKEND_ORIGIN=https://portal-moonshot.top
TOKEN_IMAGE_URL_TEMPLATE=https://static.datapi.jup.ag/images/dex-profile//{contract_id}
```

`NEXT_PUBLIC_SITE_URL` is useful if you later add a custom domain and want social tags to always use that exact domain.

## Test URLs

After deploy, test:

```text
https://your-vercel-app.vercel.app/api/health
https://your-vercel-app.vercel.app/api/og?ca=hf34pZHnV4entu9bdp4pFEmeKpivEUeSUhASgWopump&v=6
https://your-vercel-app.vercel.app/vote/hf34pZHnV4entu9bdp4pFEmeKpivEUeSUhASgWopump
```

The `/api/og` URL must return a PNG image. The `/vote/...` page must contain `twitter:card`, `twitter:image`, `og:title`, and `og:image` in the first HTML response.

## Local Test

Run:

```bash
npm install
npm run build
npm run start
```

In another terminal:

```bash
npm run check:embed -- http://localhost:3000 hf34pZHnV4entu9bdp4pFEmeKpivEUeSUhASgWopump
```

If it prints `Embed check passed`, Twitter/X has the server-rendered tags it needs.

## Important

Do not upload `node_modules`, `.next`, or `.vercel`. Vercel installs and builds from `package.json`.

Twitter/X caches previews aggressively. If you already posted a broken URL, test with a fresh contract URL or change the image query version from `v=6` to a new value in the code.
