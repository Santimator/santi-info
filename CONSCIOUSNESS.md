# Consciousness research library

Edit [consciousness/sources.json](consciousness/sources.json) to add a link. Each topic contains a list of entries, strongest first. Every entry needs a level (Essential, Solid, Exploratory or Cases and archives) and can have a one-sentence finding that says what the study showed, null results included. Every entry has a review status. Use "full" when the methods and main results were checked in the paper itself, "abstract" when the finding rests on the abstract, and "pending" when nobody has assessed the content yet. The page has a filter for it, so pending sources are easy to list. The page opens on Essential. The criteria are in the "How sources are ranked" section of [index.html](consciousness/index.html). A level rates the method, not whether the claim is true. Copy an entry, replace its values and separate adjacent entries with commas. A new topic automatically appears in the index. Use an HTTPS URL, a short descriptive label and the publication year as a number. Use null for undated sources. The Narby field report uses the year of fieldwork. Keep experiments, case reports, reanalyses, datasets and archives distinct. Source labels are summaries and links may lead to abstracts.

For a local preview run `python3 -m http.server 8000 --directory consciousness` from the repository root and visit http://localhost:8000/.

## Hosting

Use Cloudflare Workers Static Assets. Connect the Worker named `consciousness` to the `main` branch of this repository, with the repository root as the working directory. Leave the build command empty and keep the deploy command `npx wrangler deploy`. The root [wrangler.jsonc](wrangler.jsonc) publishes only the static files under `consciousness/`. The Hugo site has a separate GitHub Actions workflow and keeps its existing CNAME.

After the first deployment, add `consciousness.santimj.com` as a custom domain in the Worker's settings. The domain is managed in Cloudflare.

Run `npx wrangler deploy --dry-run` from the repository root to validate the configuration without publishing.

## Private feedback

Enable Cloudflare Email Sending for santimj.com. The sender is library@santimj.com. Verify the receiving address under Email Service destination addresses (required on Workers Free). In the consciousness Worker's runtime settings add a **secret** named CONTACT_TO containing just the receiving address. Keep the address out of this repository, the static directory and build variables.

The Worker handles /api/contact. GET checks configuration presence only. POST uses a fixed sender and recipient, two preset subjects and a plain-text body. Visitor email is optional and unverified. The rate limit is three requests per minute per IP per Cloudflare location. No message is sent when the secret is missing. Confirm delivery with a test after activation.

Run `node --test tests/contact.test.mjs` for the handler tests. Preview with `npx wrangler dev --local --var CONTACT_TO:editor@example.org` to capture mail locally. A static HTTP preview alone cannot deliver mail.
