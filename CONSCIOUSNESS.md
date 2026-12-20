# Consciousness research library

Edit [consciousness/sources.json](consciousness/sources.json) to add a link. Each topic contains a list of entries. Copy an entry, replace its values and separate adjacent entries with commas. A new topic automatically appears in the index. Use an HTTPS URL, a short descriptive label and the publication year as a number. Use null for undated sources. The Narby field report uses the year of fieldwork. Keep experiments, case reports, reanalyses, datasets and archives distinct. Source labels are summaries and links may lead to abstracts.

For a local preview run `python3 -m http.server 8000 --directory consciousness` from the repository root and visit http://localhost:8000/.

## Hosting

Use a separate Cloudflare Pages project connected to this repository. Select main, leave the root at the repository root, choose no framework, use `exit 0` for the build command and `consciousness` for the output directory. Register consciousness.santimj.com under Custom domains in that project. Leave the Hugo site and its CNAME unchanged.
