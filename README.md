# Long Term Unsupported

[![Pixel elephants labelled with PHP versions walk along ledges above lava.](share.png)](https://longtermunsupported.com)

**Play it at [longtermunsupported.com](https://longtermunsupported.com).**

Every PHP version, walking to its end of life on schedule. LTS is a temple nobody gets into.

Click the moon: a quarter moon is endless, a half moon plays PHP's history once, and a full moon is today. Pick elephants up. Click things.

Open `index.html` in a browser. There is nothing to build or install.

- `node update.mjs` refreshes `data.js` from [php.net](https://www.php.net/releases/branches.php). It stops without writing if the dates look wrong.
- `node build.mjs <folder>` writes the site, with the dates in the page.
- `node --test test.mjs` runs the tests.
- `.github/workflows/site.yml` does all three every Monday, then publishes to GitHub Pages.

Not affiliated with the PHP project.
