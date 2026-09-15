This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Routing: adding a new page

This project uses the Next.js App Router. Each route is a folder under `app/`, with a `page.tsx` inside exporting the page's default React component.

```
app/settings/page.tsx        -> /settings
app/dashboard/settings/page.tsx -> /dashboard/settings
```

Current routes: `app/page.tsx` (`/`), `app/login/page.tsx` (`/login`), `app/utility-login/page.tsx` (`/utility-login`), `app/dashboard/page.tsx` (`/dashboard`).

Other conventional files you'll run into:

- `layout.tsx` - wraps all pages in that folder (and subfolders) with shared UI, e.g. `app/dashboard/layout.tsx`. It persists across navigations within that section.
- `loading.tsx` - automatic loading UI (Suspense boundary) for the route.
- `not-found.tsx` - custom 404 UI.
- `route.ts` - for an API endpoint instead of a page (rare here, since the API lives in `alveos-api`).

Folders prefixed with `_` (e.g. `app/_providers/`) are private folders: Next.js excludes them from routing, so they're safe for shared components/utilities that shouldn't become a route.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
