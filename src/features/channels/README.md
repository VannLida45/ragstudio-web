# features/channels

The **Channels** screen: `/channels?chatbot=<id>`, where an owner connects a
chatbot to a public link, a website widget and Telegram.
`/chatbots/[chatbotId]/channels` redirects here.

**Connected to the API.**

| Card | Endpoints |
| --- | --- |
| All three | `GET /api/chatbots/{id}/channels` |
| Public link | `POST …/channels/public-link` (generate or regenerate), `PUT …/channels/public-link` (enable, disable, expiry) |
| Website widget | `PUT …/channels/widget` (enable and allowed domains; the first save creates the channel) |
| Telegram | `POST …/channels/telegram` (connect), `DELETE …/channels/telegram` |
| "N messages this week" | `GET /api/analytics/chatbots/{id}/channels`, twice: this week and the week before |

Reads are in the page, saves in `src/actions/channel.action.ts`, and `map.ts`
joins the two answers into what the cards read. `map.ts` is pure and tested.

**After a save, map the API's answer with `countsOf(current)`, never the card's
whole settings object.** `PublicLinkSettings` and the other two *are* a
`ChannelCounts`, so passing one back as the counts compiles — and the spread
then wrote the card's old values over everything the API had just returned.
Regenerate looked like it did nothing (the card kept the old token) while the
backend had already issued a new one, so the link the owner had copied was
dead. The mappers now spread the counts first, and `countsOf` takes only the
two fields that really are counts.

## What the API decides, and we no longer do

- **The embed code is the same exception.** `WidgetResponse.snippet` loads
  `<gateway>/widget.js`, which answers 404: the gateway serves no such file,
  and the page the script frames (`/w/<widgetKey>`) is a page of this app, not
  of the gateway. The card builds the snippet itself with `widgetSnippet()` in
  `links.ts`, from `NEXT_PUBLIC_APP_URL` (or the page's own origin) and the
  widget `token`. Use the API's `snippet` again once it points at the web app.
- **The script itself is `public/widget.js`** in this repo. It is the file the
  owner's website loads: it adds the chat bubble and opens `/w/<widgetKey>` in
  an iframe. Plain JavaScript, no build step, no library. CLAUDE.md still names
  a separate Vite package for this; until that package is built and deployed,
  this file is what makes a pasted snippet work.
- **The guest URL is the exception too.** `PublicLinkResponse.url` is built from
  the gateway's host (`https://api.…/c/<token>`), where the guest page does not
  exist, so that address answers 404. The card builds the URL itself from
  `NEXT_PUBLIC_APP_URL` (or the page's own origin) and the `token`, which is
  where `/c/[slug]` really is. Use the API's `url` again once it points at the
  web app.
- **Regenerate** is the same `POST` as generate: a new token every time, and
  the previous link stops working. That is what the confirm dialog warns about.
- **Telegram** is checked by the API with Telegram itself, which also sets the
  webhook. The token is never stored here, not even masked.
- A channel the API does not return has never been set up (`NONE` /
  `DISCONNECTED`).

## Kept in the browser, because the API cannot store them

The public link's **page title** and **theme colour**, and the widget's
**primary colour**, have no field in `GeneratePublicLinkRequest`,
`SaveWidgetRequest` or `ChannelsResponse`. The fields are still on the cards
and `use-local-setting.ts` remembers them per browser, under
`channel:<chatbotId>:<setting>`.

Be clear about what that means: the value is **not** shared. Another device,
a teammate and the **guest page itself** never see it, because the guest page
runs in the visitor's browser and only the API can carry a setting there. The
line under each field says so.

When the backend adds the fields:

1. add them to `SaveWidgetRequest` / the public-link requests in
   `src/actions/channel.action.ts`,
2. read them in `toPublicLink` and `toWidget` in `map.ts`,
3. replace `useLocalSetting` in the two cards with those values, and delete
   `use-local-setting.ts`.

## Waiting on the backend

These lines are still on the cards and stay empty until the API has the field:

- a **masked token** for a connected Telegram bot (`tokenHint`),
- the date a Telegram bot **stopped answering** (`stoppedAt`),
- **last activity** for any channel (`lastActivityAt`).

`toPublicLink`, `toWidget` and `toTelegram` in `map.ts` set all three to
`null`. Fill them there when the fields exist.

## Status, and what guests really get

`status.ts` keeps the difference between what the owner switched on and what a
guest gets: a link can be LIVE while the chatbot is PAUSED, and then guests
still cannot chat. The cards show both, which is why `linkState`, `widgetState`
and `telegramState` take the chatbot's status as well.
