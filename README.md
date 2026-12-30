# Personal site

A static blog made with Astro. Posts are Markdown files.

## Run it

You need Node 22.23.4 or newer.

```sh
npm install
npm run dev
```

Then open http://localhost:4321. Drafts are visible here, but they are never published.

## Before you publish

Edit `src/site.ts`:

- `url`: your domain
- `links`: your LinkedIn and email addresses (empty ones are hidden)
- `intro`, `about` and `projects`: check the text

## Write a post

Add a Markdown file to `src/content/posts/`. The file name becomes the address.

```md
---
title: My title
summary: One sentence for the homepage.
date: 2027-01-15
topic: not-tech
draft: true
---

The text starts here.
```

Remove `draft: true` to publish it. The topics and their colours are in `src/site.ts`.

There are two optional fields for posts that were published somewhere else:

- `externalUrl`: the homepage links to the other site, and there is no page here.
- `originalUrl`: the full text is here, and search engines are told that the other site has the original.

To move an article here, replace `externalUrl` with `originalUrl` and paste the text below the `---`.

## License

The code is under the MIT license. The posts and images in `src/content/` are not. Please don't republish them without asking me.

If you use this code for your own site, change everything in `src/site.ts`, including the `goatcounter` code.
