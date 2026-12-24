# Daily Digest USA website

A free-to-host website. `docs/` is the finished site. Everything else is what it is made from.

- `stories.json`: the stories, newest first
- `config.json`: site name, web address and TikTok link
- `build.mjs`: turns the stories into the finished site. Run `node build.mjs` after any change
- `story.mjs`: adds, replaces or removes one story and rebuilds the site

## Put it online with GitHub Pages (free)

1. In this repository, open Settings, scroll to "Danger Zone", and change the visibility to **public**.
2. Open Settings, then Pages. Under "Branch", choose `main` and `/docs`, then Save.
3. After a few minutes the site is at https://pw7rvv949g-cloud.github.io/daily-digest-usa/

## Use your own web address

1. Buy the address from any registrar.
2. In Settings, then Pages, enter it under "Custom domain". Do this before the next step.
3. At the registrar, add four A records pointing to 185.199.108.153, 185.199.109.153, 185.199.110.153 and 185.199.111.153, and a CNAME record for `www` pointing to `pw7rvv949g-cloud.github.io`.
4. Put the address in `config.json` as `"url": "https://yourname.com"`, run `node build.mjs` and upload the changes. This also turns on link previews and the search engine sitemap.

Fonts: Anton and Archivo, both under the SIL Open Font License.
