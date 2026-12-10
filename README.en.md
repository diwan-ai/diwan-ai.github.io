# The Diwan website

[العربية](README.md)

This repo is the Diwan website at https://diwan-ai.github.io. It is a static site (plain HTML). Arabic is the main language; English is at `/en/`.

The site reads its data at build time from the Diwan repos:

- The directory: `index.json` from [diwan-ai/diwan](https://github.com/diwan-ai/diwan).
- The Agent-Ready Index: from [diwan-ai/agent-ready-index](https://github.com/diwan-ai/agent-ready-index).
- The manifesto and governance: from [diwan-ai/.github](https://github.com/diwan-ai/.github).

## Run it locally

You need Node.js 22.23.4 or newer.

```sh
npm install
npm run dev        # dev server
npm run build      # build the site into dist/
npm run preview    # preview the build
```

If the Diwan repos sit next to this repo (`../diwan` and the others), the build reads the local files. If not, it fetches them from GitHub.
Another folder: set `DIWAN_ROOT` to the folder that holds the repos, or `DIWAN_DATA_DIR` to the diwan repo itself (for example a git worktree).
To always use GitHub: `npm run build:remote`.

## For agents

- `/llms.txt` and `/llms-full.txt`
- `/index.json` (a copy of the directory data)
- Markdown twins of key pages, such as `/faq.md` and `/en/faq.md`

## Deploy

GitHub Actions builds the site and deploys it to GitHub Pages on every push to `main`, and once a day. See `.github/workflows/deploy.yml`.

## Licence

The code is MIT. The images in `public/img/` are AI-generated.
