# NORTHFORM marketplace rollout

## What changed
- Replaced the public storefront with a responsive men's clothing storefront branded NORTHFORM.
- Added French/Arabic switching with RTL/LTR direction and localized product fields.
- Added paginated product and order reads, product projections, and MongoDB connection-pool settings.
- Added authenticated product-image uploads from the admin app. Images are stored in Cloudinary and product documents store HTTPS URLs rather than Base64 payloads.
- Preserved the existing admin password + signed HTTP-only session cookie.
- Protected product creation/deletion, image uploads, order listing, and order status/deletion APIs with that admin session.
- Checkout validates customer fields and product availability server-side, and stores product title/price snapshots.
- Added an optional migration script for product names, descriptions, categories and sizes. It preserves existing image fields and never touches orders.

## Required Vercel environment variables
Keep the existing `MONGODB_URI`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `TELEGRAM_BOT_TOKEN`, and `TELEGRAM_CHAT_ID`.
Add:
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Copy the names from `.env.example`. Never put the Cloudinary API secret in a NEXT_PUBLIC variable.

## Product photos: manual admin workflow
1. Configure the three Cloudinary environment variables in Vercel.
2. Deploy the application and sign in to the admin area.
3. Edit each product and upload its real, licensed product photo through the app.
4. Save the product. The app uploads the image to Cloudinary and stores its HTTPS URL in MongoDB.
5. Repeat for each product. The migration script does not replace, delete, or otherwise alter existing photo fields.

## Optional database migration
Only run this if you want to replace existing product names/descriptions/categories/sizes with the NORTHFORM catalog:
1. Back up the MongoDB database.
2. Configure `MONGODB_URI` locally (never commit it).
3. Run `npm run migrate:products`.
4. Verify the products collection and storefront. The script keeps product _id, price, availability and all existing image fields; it updates bilingual title/description, category and clothing sizes, and creates indexes.
5. The script does not update or delete any order document.

The script assigns the six catalog templates cyclically to existing products. Review the generated product names before running it if your catalog contains more than six distinct products.

## Important remaining production work
- Add a durable queue (e.g. Vercel Workflow/Queue) for Telegram notifications. The current checkout awaits Telegram after the order has been saved, so notification slowness can still increase checkout latency.
- Add rate limiting and CAPTCHA/bot protection to public checkout.
- Add pagination controls to the admin orders/products screens; the API already supports pagination.
- Run a production build and a load test against the actual MongoDB Atlas tier and Vercel plan before estimating concurrent-user capacity.
- Review and configure Cloudinary transformations and retention policies.

## Rollback
Back up MongoDB before running the optional migration. Existing order documents and product photo fields are not modified by that migration.
