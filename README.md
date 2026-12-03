# Senate Atlas

Buildless static senator directory. Serve `dist/` with any static HTTP server.

Data sources and capture dates are presented in the site. Directory and committee data were captured 2026-12-03; biography text comes from the 2026-02-20 Congressional Directory. Unmatched records remain explicitly unavailable. Portraits are from unitedstates/images and may be historical.

`dist/data.json` is the reviewed snapshot. Scripts contain the extraction workflow; their /tmp inputs are downloaded source documents, not runtime dependencies. Do not overwrite the reviewed snapshot without repeating name matching and committee-boundary checks. No API keys or server dependencies are required. Favorites remain in browser localStorage.
