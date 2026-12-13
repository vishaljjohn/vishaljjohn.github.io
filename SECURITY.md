# Security policy

This repository is the source of www.vishaljohn.com (a static GitHub Pages site plus one Cloudflare Worker, `cloudflare-worker.js`, for the chat bot, guestbook and contact form).

## Reporting a vulnerability

Please report security problems privately, not in a public issue:

- Use GitHub's **Report a vulnerability** button on the repository's Security tab (private vulnerability reporting), or
- use the contact form at https://www.vishaljohn.com/pages/contact.html and say it is a security report.

Include what you found, how to reproduce it, and the affected URL. I aim to reply within 7 days. Please don't access other people's data, run denial-of-service tests, or test against the guestbook/contact inbox beyond what is needed to show the problem.

## Scope

In scope: the site's pages and scripts, the Worker endpoints, and the GitHub Actions workflows in `.github/workflows/`.
Out of scope: third-party services the site links to or embeds (Medium, Google Translate, OpenAlex, ListenBrainz, Cloudflare and GitHub themselves).
