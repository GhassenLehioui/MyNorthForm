# NORTHFORM marketplace rollout

## What changed
- Replaced the public storefront with a responsive men's clothing storefront branded NORTHFORM.
- Added French/Arabic switching with RTL/LTR direction and localized product fields.
- Added paginated product and order reads, product projections, and MongoDB connection-pool settings.
- Added Cloudinary-backed authenticated product-image uploads. Product documents store HTTPS URLs, not Base64 image payloads.
- Preserved the existing admin password + signed HTTP-only session cookie.
- Protected product creation/deletion, image uploads, order listing, and order status/deletion APIs with that admin session.
- Checkout now validates customer fields and product availability server-side, and stores product title/price snapshots.
- Added a migration script that updates existing product documents in place and leaves the orders collection untouched.

## Required Vercel environment variables
Keep the existing `MONGODB_URI`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `TELEGRAM_BOT_TOKEN`, and `TELEGRAM_CHAT_ID`.
Add:
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Copy the names from `.env.example`. Never put the Cloudinary API secret in a NEXT_PUBLIC variable.

## Database migration (manual, after backup)
1. Back up the MongoDB database.
2. Configure `MONGODB_URI` locally (never commit it).
3. Run `npm run migrate:products`.
4. Verify the products collection and storefront. The script keeps product _id, price and availability; replaces old image values; adds bilingual title/description, category and clothing sizes; and creates indexes.
5. The script does not update or delete any order document.

The migration uses Unsplash editorial image URLs as launch placeholders. Replace them with your own licensed product photos through the admin uploader; new uploads are stored in Cloudinary.

## Important remaining production work
- Add a durable queue (e.g. Vercel Workflow/Queue) for Telegram notifications. The current checkout awaits Telegram after the order has been saved, so notification slowness can still increase checkout latency.
- Add rate limiting and CAPTCHA/bot protection to public checkout.
- Add pagination controls to the admin orders/products screens; the API already supports pagination.
- Run a production build and a load test against the actual MongoDB Atlas tier and Vercel plan before estimating concurrent-user capacity.
- Review and configure Cloudinary transformations and retention policies.

## Rollback
Do not merge this branch until the preview deployment has been checked. Existing order documents are not touched by the migration. Keep the database backup until the new catalog and checkout have been verified.
