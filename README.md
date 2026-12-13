# Liza & Krutarth · Pop-up Storybook (3D)

A standalone static site: `index.html` opens at the site's main address (/). No build step.

## Put it on GitHub Pages
1. Create a new repository on GitHub (a private repository needs a paid GitHub plan; on a free plan it must be public, which makes the photos downloadable from the repository).
2. **Add file → Upload files**: drag in everything *inside* this folder (so `index.html` is at the top level), then **Commit changes**.
3. **Settings → Pages**: Source **Deploy from a branch**, branch **main**, folder **/ (root)**, **Save**.
4. After a minute or two it is live at `https://<your-username>.github.io/<repository-name>/`.
5. For the WhatsApp preview picture, change the `og:image` line in `index.html` to the full address,
   e.g. `https://<your-username>.github.io/<repository-name>/og-image.jpg`, and upload `index.html` again.

Cloudflare Pages (Workers & Pages → Create → Pages → Upload assets) or Netlify Drop also work: drag this folder in.

## Change things
- **Song**: replace `assets/music.mp3` (same name), or put another MP3 in `assets/` and change `CONFIG.music` in `js/data.js`
  (`file`, `title` shown on the button, `start` second, `volume` 0 to 1).
- Names, events, venues, photos and family wording: `js/data.js`.
- Personal greeting: add `?to=Sharma%20Family` to the link.
- Every page has `noindex`, so search engines won't list it; anyone with the link can open it.
