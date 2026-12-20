# MMcute-studio

Live storefront and chat-sales shop administration backed by the dedicated Supabase project `fjqqdcrphgsmudqjeaue`.

## Build and verify

- `npm ci`
- `npm run build` creates `dist/` with only public assets.
- `npm test` checks discounts, partial payments, sale/receipt month boundaries and CSV export safety.
- `tests/permissions.sql` runs authorization and receipt tests in a transaction ending in ROLLBACK.

The public `config.js` contains only the project URL and publishable key. No service-role key is used. Database RLS protects shop data; unpublished products are visible only to permitted staff. Private product files use a private Storage bucket and short-lived signed links. Database validators recompute sale totals; version conditions reject concurrent overwrites. Financial records are retained rather than deleted.

## Owner activation

The owner must explicitly supply their email. A database administrator adds that exact verified email to `shop_members` with role `owner`. No owner email is inferred from organization metadata. The owner then creates their account at `/admin`, confirms the email, and signs in. An email signup alone never grants staff access.

The owner can add approved helper emails and choose catalog, sales or viewer access. Helpers register and verify the same email themselves. Adding an email does not automatically send an invitation.

## Implemented routes

Public: `/`, `/products` (search/filter/sort/load more/density), `/products/:id` (gallery, zoom and inquiry reference), `/categories`, `/about`, `/contact`, `/how-to-order`.

Admin: `/admin` (summary), `/admin/products` (create/edit/copy/draft/publish/multiple categories/images/private file), `/admin/categories` (add/order/hide), `/admin/sales` (multiple products/discount/partial receipts/delivery/cancellation of unpaid sale), `/admin/customers` (history grouped by entered customer name), `/admin/appearance` (banner/slideshow/about/featured selection through products), `/admin/promotions` (product special prices), `/admin/reports` (sale-month report and CSV), `/admin/accounts` (dated cash receipts/expenses and CSV), `/admin/team`, `/admin/settings`, `/admin/help` and `/admin/monitor` (reported problems and data-change audit).

## Limits and commissioning checks

- The seed is the existing verified storefront catalog (63 products, 10 categories), not the illustrative sales/customers/prices in the design sheet.
- Real LINE/Facebook URLs must be supplied in Settings. No payment account or contact link is fabricated.
- Promotions currently support a special price per product; bundle products are not implemented.
- CSV opens in Excel; native XLSX is not generated. Browser print supports printing/saving a report to PDF.
- No automatic checkout, file delivery, emailed helper invitations, refund workflow or automated code repair is provided.
- Monitor records reported problems and data changes. It does not continuously scan production runtime errors or automatically resolve bugs.
- Customer records currently group by the name entered on a sale. Use distinct names for different customers.
- Product/category changes and sales transaction validation are enforced in Supabase; source schema is recorded in `db/schema.sql`.
- The first owner's browser workflow and responsive device acceptance still require verification after owner activation. Unit and transaction/RLS tests do not substitute for that acceptance.
