# SHADOW OSINT

A static, browser-based public-source research dashboard.

## Run locally
Open `index.html` in a modern browser. For best results, use a local static server:
- Python: `python -m http.server 8000`
- Then visit `http://localhost:8000`

## Deploy to Vercel
1. Create a GitHub repository and upload `index.html`, `styles.css`, and `app.js`.
2. Import that repository in Vercel.
3. Select **Other** / static site if prompted. No build command is needed.
4. Deploy. Vercel will provide a public URL.

You can also deploy the folder with Vercel's CLI from your computer.

## Included modules
- Domain RDAP lookup
- IP RDAP lookup
- Public DNS record lookup (A, AAAA, MX, NS, TXT)
- Username search links for public pages
- Email format and domain MX self-audit
- Local basic file properties inspection

## Important limitations
- This is a static frontend; it has no private database or backend.
- Live public lookups depend on third-party services, internet access, CORS policy, and service availability.
- Username search results are not verified identity matches.
- IP registration is not exact geolocation.
- File properties are inspected locally; no file upload occurs.
- Search only your own assets or information you are authorized to assess.
