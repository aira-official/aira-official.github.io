# aira-official.github.io

Official website of **AIRA – Your AI Companion**: https://aira-official.github.io

Plain HTML, CSS and JavaScript, hosted free on GitHub Pages. No paid services, no tokens or secrets in the code.

## Files

| Path | What it is |
|---|---|
| `index.html` | Main page (Home, Download, Screenshots, Features, About, Reviews, Support) |
| `privacy.html` | Privacy Policy |
| `data/site.json` | All editable text: version, What's New, features, about, FAQ, links |
| `data/reviews.json` | Approved reviews (written automatically) |
| `assets/` | CSS, JS, fonts, images, screenshots |
| `.github/workflows/pages.yml` | Publishes the site on every push to `main` |
| `.github/workflows/reviews.yml` | Adds a review to the site when the issue gets the `approved` label |

## Updating

- **New APK:** upload it to the `apk-latest` release of `rupanatha16-hub/AIRA-Download` with the exact name `AIRA.apk`. The website reads the size and date automatically.
- **Version / What's New / text:** edit `data/site.json` (the Private Access dashboard on the site helps you make the new file).
- **Reviews:** visitors submit reviews as issues with the `review` label. Add the `approved` label to show one on the site; remove it (or close the issue) to hide it.
