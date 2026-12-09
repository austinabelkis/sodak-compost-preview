# SoDak Compost website

The website for SoDak Compost, a community composting nonprofit in Sioux Falls, South Dakota.

It is a static site built with [Eleventy](https://www.11ty.dev/). All of the words, hours, prices and lists live in plain data files, so content can change without touching the page templates.

## Run it

```bash
npm install
npm start          # local preview at http://localhost:8080
npm run build      # builds the live site into _site/
npm run build:preview   # builds a preview copy (banner, hidden from search engines) into _preview/
```

## Where the content lives

| To change | Edit |
| --- | --- |
| Drop-off sites, addresses, hours by season | `src/_data/locations.json` |
| Closed days (holidays, weather) | `src/_data/closures.json` |
| Announcement bar, email, Instagram, menu, sign-up and donation links | `src/_data/site.json` |
| What is and is not accepted, and search keywords | `src/_data/accepted.json` |
| Questions and answers | `src/_data/faqs.json` |
| Team | `src/_data/team.json` |
| Buckets, liners and prices | `src/_data/products.json` |
| Headings and text on each page | `src/_data/pages/*.json` |
| News posts | one Markdown file each in `src/news/` |
| Workshops and events | one Markdown file each in `src/events/` |
| Photos and the compost guide PDF | `src/assets/img/`, `src/assets/files/` |

The live status ("Staffed now", "Next bucket swap…"), the season shown in the announcement bar and the footer hours are all worked out from `locations.json` and `closures.json`, in Sioux Falls time.

### Add a closed day

```json
[
  { "date": "2026-12-26", "location": "all", "note": "Closed for the holiday" }
]
```

`location` is `"all"`, `"ironfox"` or `"spiritofjoy"`. Past closures hide themselves.

### Add an event

Create `src/events/compost-workshop.md`:

```md
---
title: Backyard composting workshop
date: 2027-04-17
time: 10 AM to 12 PM
place: IronFox Farm
summary: Learn how a pile works and take home a bucket.
link: https://example.org/rsvp
---
```

Events show on the Learn page and drop off after their date.

### Add a news post

Create `src/news/my-post.md` with `title`, `date` and `summary` at the top, then write the post in Markdown underneath.

## Editing without touching files

The site is set up for [Pages CMS](https://pagescms.org), a free editor that turns each content file into a form. The forms are described in `.pages.yml`.

What editors can change there:

- Drop-off sites, seasons and staffed hours; closed days
- Workshops and events; news posts
- The announcement bar, menu, contact details and outside links
- The accepted and not-accepted list, questions and answers, shop items, team
- Every heading, paragraph, button and photo on the seven pages
- Extra pages of their own (a title, an intro, a photo and free text), which they can then add to the menu

What still needs a developer: page layout, new kinds of sections, colors and fonts.

How it fits together:

1. The site's files live in a GitHub repository.
2. One person (the manager) signs in to app.pagescms.org with the GitHub account that owns the repository, and invites the other editors by email. Invited editors do not need a GitHub account.
3. Each save in the editor is a commit to `main`.
4. `.github/workflows/deploy.yml` rebuilds and publishes the site on every commit, usually within a couple of minutes.

To set it up on a new repository: push this folder to it, set Pages to deploy from GitHub Actions (repository Settings, Pages, Source), install the Pages CMS GitHub App on the repository, then open the repository in app.pagescms.org.

## Before going live

- **Donations.** `donateUrl` in `site.json` points at the donation page on the current Squarespace site. Replace it with the new donation page before Squarespace is cancelled.
- **Forms.** With `forms.endpoint` empty, the contact, volunteer, business and shop forms open the visitor's email app with the message filled in. Set `forms.endpoint` (and `forms.accessKey` if the service needs one) to a form service to have messages sent straight from the page.
- **Newsletter.** Set `newsletter.action` to the sign-up address from the newsletter tool. Until then the sign-up form sends an email request.
- **Hours.** The current site says summer hours run "April to November" and winter hours "November to March". November is treated as winter here; confirm with the team.
- **Logo.** The header and browser-tab logo are a clean redraw of the bucket label. The source files (SVG and PNG, in color, one color and white) are in `brand/`.
- **Old links.** `src/_redirects` sends the old Squarespace addresses to their new pages (works on Cloudflare Pages and Netlify).
