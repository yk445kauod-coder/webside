# Roadmap (owner requirements, 2026-12-29)

## Phase 0 - fixes
- Remove the floating assistant that covered buttons. Block signup with admin emails.
- Per-visitor rate limits, signup protection, security headers.

## Phase 1 - plans and billing (account level; only hosting is per site)
| Plan | Sites / month | Post-publish edits / month | AI credits / month |
| --- | --- | --- | --- |
| Starter | 2 | 3 | 50 |
| Growth | 5 | 10 | 200 |
| Top | unlimited | unlimited | from 1000, more models, BYOK, bring your own agent |

Credit ledger, new prices, hosting far below 1000 EGP/month. Drop custom domains.

## Phase 2 - Webby is the builder/editor agent
Thinking / typing / executing states (orb, shimmer), multi-cursor build animation,
better preview, editing, tracking page and drag-and-drop.

## Phase 3 - real integrations on the customer's own accounts
Supabase, Neon, Firebase, GitHub, Render, Google, Cloudflare (D1, R2, vector). OAuth or scoped tokens, encrypted.

## Phase 4 - products
E-commerce and marketplace with the customer's Paymob/Stripe account and setup guides, mobile apps,
APK via GitHub CI releases, PWA, SEO/AEO/GEO, animated components, launch copy.

## Open constraint
Cloudflare Pages allows 100 projects per account (soft limit), so one project per site does not scale.

## Priority order
1. Plans, limits, credits, billing view (mostly done; checkout per account remains).
2. Webby builder/editor agent experience.
3. Real integrations.
4. E-commerce, mobile/APK, PWA, SEO/AEO/GEO.
5. Per-site Pages deployment (not urgent).
6. Last: redesign SUDO as a proper SaaS admin (tenants, subscriptions, usage, roles, audit log, safe actions).
