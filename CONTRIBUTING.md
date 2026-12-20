# Contributing to WebSide

WebSide is a website builder: block editor, immutable site versions and an owner review
panel, built with Next.js and Supabase.

## Before you start

- Open an issue before building anything large.
- Issues labelled `good first issue` are scoped for a first contribution.

## Setup

```bash
npm ci
npm run dev
```

Copy `.env.example` to `.env.local` and fill in your own Supabase project. Never commit
`.env.local`.

## Checks before you push

```bash
npm run check     # typecheck + lint + tests
```

## Pull requests

- One topic per pull request.
- Say how you verified the change (commands, screenshots, or a short reproduction).
- Update the README when setup or behaviour changes.
