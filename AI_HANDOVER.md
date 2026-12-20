# MMcute-studio — AI HANDOVER

Shared log for every AI (ChatGPT, Codex, Claude) working on this repo. Add a new entry at the top of **Log** each time you hand over. Never store passwords, service-role keys or other secrets here.

Planning sheet (master record of scope and designs): Google Sheets "MMcute-studio — แผนหน้าหลังบ้านและภาพตัวอย่าง", tab **AI HANDOVER — ส่งต่องาน**.

## Current state (verified 2026-12-20 16:50 UTC)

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

### 2026-12-20 16:50 UTC — Claude (Claude Code)
- Read all 5 tabs of the planning sheet. Audited GitHub, Vercel, Supabase and Drive (20 design PNGs in Drive folder). No work was redone.
- Created this file (sheet item 14).
- Next: get owner email + contact links from the person; then owner activation, browser QA on preview, and request approval to release to production.
