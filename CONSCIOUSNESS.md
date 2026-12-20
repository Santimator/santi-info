# Consciousness research library

Edit [consciousness/sources.json](consciousness/sources.json) to add a link. Each topic contains a list of entries. Copy an entry, replace its values and separate adjacent entries with commas. A new topic automatically appears in the index. Use an HTTPS URL, a short descriptive label and the publication year as a number. Use null for undated sources. The Narby field report uses the year of fieldwork. Keep experiments, case reports, reanalyses, datasets and archives distinct. Source labels are summaries and links may lead to abstracts.

For a local preview run `python3 -m http.server 8000 --directory consciousness` from the repository root and visit http://localhost:8000/.

## Hosting

Use Cloudflare Workers Static Assets. Connect the Worker named `consciousness` to the `main` branch of this repository, with the repository root as the working directory. Leave the build command empty and keep the deploy command `npx wrangler deploy`. The root [wrangler.jsonc](wrangler.jsonc) publishes only the four files under `consciousness/`. The Hugo site has a separate GitHub Actions workflow and keeps its existing CNAME.

After the first deployment, add `consciousness.santimj.com` as a custom domain in the Worker's settings. The domain is managed in Cloudflare.

Run `npx wrangler deploy --dry-run` from the repository root to validate the configuration without publishing.
