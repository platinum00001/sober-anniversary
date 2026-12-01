# Root to Rise sober anniversary tracker

A private sobriety counter for Root to Rise, a recovery community and café program of Inspiration Is Everywhere in Falmouth, Massachusetts. The site is static. A name and sobriety date stay in this browser's localStorage.

**Live site:** https://platinum00001.github.io/sober-anniversary/

GitHub still needs Pages turned on once before that address will load. Open the repository **Settings → Pages**, set **Source** to **GitHub Actions**, then re-run the failed **Deploy GitHub Pages** workflow. Later pushes to `main` publish on their own.

## Edit the café offer

Open `config.js`.

- Set `cafeCoffeeOffer` to `false` to hide the free-coffee note on milestone days.
- `cafeOfferText` is the sentence shown when that offer is on.

Commit the change and push to `main`. The GitHub Actions workflow publishes the site again.

## Preview locally

```bash
python3 -m http.server 4173
```

Visit http://127.0.0.1:4173/

## Tests

```bash
node --test
```
