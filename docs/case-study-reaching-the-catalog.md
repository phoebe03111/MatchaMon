# Case study: getting a trustworthy signal from a protected store page

MatchaMon checks one page every hour: Marukyu Koyamaen's Principal Matcha catalog. It decides which products are in stock and alerts me when something comes back. Building the dashboard was the easy part. The hard part was getting the page at all, and then being able to trust what I got.

This is how that went, in the order it happened. Commit hashes are included for anyone who wants to read the code at each step.

## The constraints I set first

Before writing any code, I decided what the monitor would and would not do:

- **Low volume.** One request per hour, for one page.
- **Identify honestly.** The first version sent `User-Agent: MatchaMon/0.1 (personal availability checker)` instead of pretending to be a browser.
- **Never guess.** If the page is not the real catalog, the check fails. It never reports a guess about availability.
- **No evasion tooling.** No residential proxies and no automatic CAPTCHA solving.

The last two constraints shaped almost every decision below.

## Attempt 1: a plain HTTP request and Cheerio (`27e46d0`)

The simplest version used a server-side `fetch` and parsed the HTML with Cheerio. It worked perfectly against a saved copy of the catalog.

I expected the store might sit behind a bot check, so the first commit already included a fixture of a Cloudflare interstitial ("Just a moment…", "Performing security verification"). It also had a test showing that the parser rejects that page instead of reading it as "zero products in stock". A challenge page that parses as "everything sold out" would be the worst possible failure: it looks like valid data.

## Attempt 2: test from where the code actually runs (`926c022`)

A request from my laptop says little about a request from a cloud function. So the next step was a protected endpoint, `POST /api/monitor/check`, behind a shared secret. Its only purpose was to answer one question: *can the deployed environment reach the catalog?*

It could not. The production request was intercepted by Cloudflare. I added explicit detection for Cloudflare's `cf-mitigated: challenge` response header and gave it its own error code, so a block shows up as a block and not as a generic HTTP failure:

```ts
if (response.headers.get("cf-mitigated") === "challenge") {
  throw new MarukyuKoyamaenCatalogError("…blocked by a Cloudflare challenge.", {
    code: "cloudflare_challenge",
  });
}
```

The same commit also made the parser stricter. Earlier it looked for "sold out" text. Now it reads the store's own `.instock` and `.outofstock` markers, and it throws an error if a product has both markers or neither.

## Attempt 3: prove a real browser can get through

Before paying for anything, I wanted to know whether the page could be reached by a real browser at all, or whether this was a dead end.

I wrote a local probe (`npm run probe:catalog:browser`). It opens a visible Chrome window with a separate MatchaMon profile, loads the catalog, and gives me two minutes to complete a security check by hand if one appears. Then it runs the same parser used in production.

It worked, although it sometimes needed that human check. So the catalog was reachable. The problem was purely how the request was made.

## Attempt 4: a hosted browser (`84bab7b`)

I moved the fetch step to [Browserless](https://www.browserless.io/), driven by Playwright over the Chrome DevTools Protocol (CDP). My first remote attempt hit the same challenge. Browserless's stealth endpoint finally rendered the real catalog: 11 products, with each product's availability matching what the site showed.

I want to describe this honestly. Stealth mode is itself a way of looking less like automation. I drew the line there: no residential proxy, no CAPTCHA solving, and no retries of a blocked request. If a check is challenged, it fails visibly.

A deployment bug followed seven minutes later (`ca826cd`). The serverless bundle left out Playwright's `browsers.json`, so the route crashed in production but not locally. The fix was a single `outputFileTracingIncludes` entry in `next.config.ts`.

## The design decision that came out of it

The most useful result was not the tool choice. It was the split it forced between two steps:

- **Getting the page** is the unreliable part. It may be blocked, time out or return a challenge, and it may change providers.
- **Reading the page** is deterministic. It is a pure function from rendered HTML to products.

```ts
// Before: one function fetched and parsed
checkMarukyuKoyamaenCatalog(): Promise<CatalogCheck>

// After: the transport hands over HTML; parsing knows nothing about networks
summarizeMarukyuKoyamaenCatalog(html: string): CatalogCheck
```

That split has paid off ever since:

- The parser is tested against saved HTML fixtures, with no network and no mocked browser.
- Three ways of getting the page share one parser: hosted Browserless, local Chrome, and test fixtures.
- Every failure is recorded as a failed check and never overwrites the last trusted product state. The rest of the system was built on that rule: restock events, the notification outbox, and the dashboard's "unavailable" state.

## Postscript: the source changed again

Some time later, the store stopped showing stock markers to logged-out visitors. The monitor behaved exactly as designed. The parser could not find a marker, so it refused to guess, recorded a failed check, and left the last trusted data alone. It sent no false restock alerts and showed no fake "sold out" state.

I paused scheduled monitoring rather than automate a signed-in session. Doing that would mean handling store credentials and working around the shop's own access rules, which is a line I did not want to cross for a personal project.

## What I'd tell myself at the start

- **Test from the environment that matters.** "Works on my machine" was true the whole time and told me nothing.
- **Write the failure fixture first.** The challenge-page test existed before I ever saw a real challenge, and it is why a block never became bad data.
- **Decide your limits before you're frustrated.** It is easier to draw the ethical line on day one than after hours of being blocked.
- **Keep unreliable I/O away from the logic you want to trust.** That one split made everything after it simpler.
