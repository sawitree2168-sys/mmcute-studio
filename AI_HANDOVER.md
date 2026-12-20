# MMcute-studio — AI HANDOVER

Shared log for every AI (ChatGPT, Codex, Claude) working on this repo. Add a new entry at the top of **Log** each time you hand over. Never store passwords, service-role keys or other secrets here.

Planning sheet (master record of scope and designs): Google Sheets "MMcute-studio — แผนหน้าหลังบ้านและภาพตัวอย่าง", tab **AI HANDOVER — ส่งต่องาน**.

## Latest handover — 2026-12-21 (Thailand time), Nova / ChatGPT

**Read this first. The historical snapshot below is retained for audit, not the current login instructions.**

### Follow-up — Vercel dashboard / browser verification (same session)

The Vercel connector access issue below was bypassed by using the authenticated Vercel dashboard (no protection changes). Verified Production is still `main` @ `a43bbbd`, READY. Preview for the ID/password implementation `3541202` was already READY at https://mmcute-studio-2rjvfbuyd-sawitree2168-sys.vercel.app. The log-only commit `f4da8ed` automatically produced a READY Preview at https://mmcute-studio-23ze5xwc0-sawitree2168-sys.vercel.app. Active branch alias listed by Vercel: https://mmcute-studio-git-feat-live-shop-management-sawitree2168-sys.vercel.app.
Verified browser `/admin`: ID + password, no signup button, first-time setup link. Verified `/admin/setup`: setup code, ID, password and confirmation. Form NOT submitted. Account creation, concurrent one-time setup guard, representative helper role flows and actual mobile QA remain open. Do not onboard until these gates are checked. The old ixalpgrwj URL remains historical only. No Production change.



- Branch `feat/live-shop-management` @ `3541202277574ccd436b1f7143b62e1a18a3c9f6` before this log-only update; compared against `main` @ `a43bbbd55123b55c47748e37d75e40f45e4123b5`, ahead 5 commits, behind 0.
- Current source has ID/password sign-in (no self-sign-up), internal ID email mapping, `/admin/setup`, and `shop-accounts` Edge Function. The earlier email owner activation instructions below are superseded. Supabase read-only check: 63 products, 10 categories, 1 settings, 0 members, RLS enabled on 3 public tables, shop-accounts ACTIVE. No owner created; real ID creation/reset and login still need QA.
- Browser opened old Preview URL successfully; `/products` displayed 63 items, search A_001 found one match, load-more reached 63, first 24 card images loaded, product A_001 detail showed prices/images and contact flow retained code. At desktop viewport ~1363px, 5 columns, and pressing 3/4 control changes class but not column count. Current CSS defines 3 columns <=600px, 4 in compact mode, not yet visually tested on actual mobile. Preview `/admin` still showed *email/password plus email signup*. This URL is stale for account QA; don't use it for owner setup.
- Vercel connector could not locate this project/deployment with its current account scope (404/403, project search empty); cannot verify newest deployment metadata or publish a fresh Preview via that connection. Reconnect the correct project/account or use an authorized preview build route; verify commit and /admin login before onboarding.
- Owner setup should be checked for server-side one-time enforcement under concurrent requests before activation, plus permission tests and end-to-end creation in a test environment. No DB write/migration or account creation performed here.
- All 63 products have nonempty image reference arrays; preview's sample images already serve from /images/catalog. Audit remaining references and match Drive originals by product code before importing or replacing any. Do not expose paid source files.
- Contact page confirms no configured LINE or Facebook. Ask owner for actual links (no guesses). Keep chat-sale model.
- No main merge, production deployment, authentication change or data mutation by Nova. Production release requires explicit owner approval. Record every step in the planning sheet AI HANDOVER tab without deleting prior rows.

## Historical state (verified 2026-12-20 16:50 UTC; superseded where noted)

| Item | Value |
|---|---|
| Repo | `sawitree2168-sys/mmcute-studio` (public) |
| Production | https://mmcute-studio.vercel.app → `main` @ `a43bbbd` (static storefront with 3 banners; no admin, no Supabase) |
| Latest preview | `feat/live-shop-management` @ `d0cc0b5` → https://mmcute-studio-ixalpgrwj-sawitree2168-sys.vercel.app (READY, Vercel-auth protected) |
| Other branches | `feat/customer-catalog-admin` @ `d0f6e84` (earlier localStorage admin prototype, superseded by live-shop-management, not merged) · `fix/mobile-bottom-nav` @ `91d92f1` (storefront polish, not merged) · `release/storefront-banners` = `main` |
| Pull requests | none open or closed |
| Supabase | project `mmcute-studio`, ref `fjqqdcrphgsmudqjeaue`, ap-southeast-1, ACTIVE_HEALTHY |
| Tables (RLS on) | `shop_records` (63 products, 10 categories, 1 settings) · `shop_members` (**0 rows: no owner yet**) · `shop_audit` |
| Migrations | 4 applied (2026-12-20 16:18–16:34 UTC) |
| Security advisors | no findings |
| Tests | `npm test` 3/3 pass · `npm run build` OK |

## Open items / blockers

1. **Owner activation**: needs the owner's email from the person. Then insert it into `shop_members` with role `owner`; owner signs up at `/admin` and verifies email.
2. **Contact links**: real LINE / Facebook URLs not yet supplied. Do not invent them.
3. **Production release**: `feat/live-shop-management` is not on `main`. Needs the person's approval before merging (it replaces the current production storefront with the Supabase-backed app).
4. **Browser QA** (responsive + function flows) on the preview has not been done. Needs the owner account first for admin flows.
5. Sheet tab **รอยืนยัน** items (product types, payment channels, shipping, helper roles, promotions, price/deadline) are still unconfirmed.
6. `fix/mobile-bottom-nav` storefront polish: decide whether to carry it into the live app or drop it.

## Log

### 2026-12-21 — Nova / visual QA and editable category media
- Category records now preserve a stable `key` (legacy title for existing categories, UUID for new categories), while title is editable independently. Public filters and product category checkboxes resolve the stable key. Existing products need no bulk migration. Store category cover, separate banner, description, order and visibility in the existing JSON record; preserve RLS and role policy.
- Product gallery displays images, sets primary image, removes URL references, supports upload; category admin shows counts and image previews. Added category and status filters, CSV, shared brand/menu styling, mobile admin shortcuts, dashboard monthly chart/top products/pending deliveries, sales month filter, configurable logo and per-page banners, related cards, product code copy, promotional image.
- Demo branch allows isolated session-only edits to public catalog/settings/promotions; does not connect live Supabase or create accounts. Actual save/upload must still be verified with an authorized owner. Google Drive/Sheets OAuth remains not connected. No main merge, no production deployment, no database schema or data mutation.

### 2026-12-20 16:50 UTC — Claude (Claude Code)
- Read all 5 tabs of the planning sheet. Audited GitHub, Vercel, Supabase and Drive (20 design PNGs in Drive folder). No work was redone.
- Created this file (sheet item 14).
- Next: get owner email + contact links from the person; then owner activation, browser QA on preview, and request approval to release to production.
