@AGENTS.md

# DumaBuy web

The customer website: Next.js 16.5, React 19, Tailwind. Food ordering only.
Restaurant, operations, work and catering screens belong in the desktop app
(`../Duma-desktop`). The name is DumaBuy in anything people see; `swivt` stays
in file and class names.

## Commands

```bash
npm run dev          # http://localhost:3000
npm run lint
npx tsc --noEmit
npm run build
```

The API only accepts the site from the addresses in its `CORS_ALLOWED_ORIGINS`,
locally `http://localhost:3000`. When that port is taken Next moves to another
one and every request fails with "Can’t reach DumaBuy". Free the port, or
use `npm run dev -- -p 3000` to stop instead of moving.

There are no automated tests, so run the last three and try the change in a
browser, including at phone width.

## API

- The Laravel API is a separate repo (`../Duma_api`). Read it to learn routes
  and response shapes, never edit it from here. If it lacks something a screen
  needs, report the gap.
- Every request goes through `src/lib/api.ts`. The address is
  `NEXT_PUBLIC_API_URL`, by default `http://localhost:8000`. The hosted API is
  production: no test accounts or test data there.
- Sign-in is a Sanctum cookie session, so open the site on the same host name
  as the API (`localhost` for both, not `127.0.0.1` for one).
- Amounts are whole tambala (`*_minor`, 100 = MWK 1); show them with `kwacha`.
  Times arrive in UTC and are shown in Malawi time.
- The API prices everything. Never send a price or total.
- Cart changes send the cart's `version`. A 409 `stale_resource` means it was
  changed elsewhere: read it again and say so, never overwrite.
- Placing an order and paying go through `Attempt` in `api.ts`, which keeps the
  `Idempotency-Key` when the same thing is sent again after a lost answer.
- `expected_total_minor` at checkout only confirms the total on screen; a 409
  `price_changed` means it is different now.
- The API sends no push. Open orders are read again with `useRepeat`.
- Placing an order turns the cart into the order, so the cart is empty from then
  on. A mobile money order is placed before it is paid, and waits as
  `awaiting_payment`. `ChangeOrder` (`live/Orders.tsx`) cancels it and fills the
  cart again with `cart.refill`; the empty cart offers that and paying.
- The local payment provider is a pretend one that never answers by itself, so a
  payment started there stays unpaid until it is settled by hand.
- Never run the API's own tests (`php artisan test`, `composer test`) against a
  local database in use: they empty it.
- An entry in `errors` isn't always text (cart lines send objects). Fall back
  to `message`.

## Environment

In `.env.local`, which is gitignored. Never commit or print its values.

- `NEXT_PUBLIC_API_URL`: required in a build for real users.
- `NEXT_PUBLIC_GOOGLE_MAPS_KEY`: maps and address search.
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID`: Google sign-in, hidden until this is set. The
  API needs the same client ID. Not tested with a real one yet.

## Structure (`src/components/swivt`)

- `App.tsx` joins the pages; `navigation.ts` holds the addresses
  (`/cart`, `/restaurant/kfc`), and `pages.ts` the pages there are. Move with
  `useRoute().navigate`, which doesn't reload. Old `/#/customer/...` links still
  open.
- `src/app/(app)/layout.tsx` holds the app, not the page under it, so a guest's
  cart stays when the page changes. A new page only needs its name in `pages.ts`.
- `cart.ts` (`useCart`): the account's cart, or one on the page for a guest,
  which joins the account's at sign-in. A cart holds one branch's food.
  `cart.loading` and `cart.error` say it isn't known yet: show a skeleton or
  `Failed`, never "Your cart is empty".
- `useOpenOrders` (`live/Orders.tsx`): orders in progress, for the count on the
  Orders tab.
- `live/News.tsx` (`useNews`): notifications, made from the `events` of the 10
  latest orders because the API keeps none. The phone app has the same rule
  (`AppStore.notifications`) and the same words for a status (`live/orderText.ts`
  here, `Order.headlineAt` there). Change both. Which were read stays in the
  browser.
- `live/Schedule.tsx`: choosing a time for later (`TimeDialog`). A cart keeps
  its own time (`cart.when`); the restaurant page has one until there is a cart.
- `live/Checkout.tsx`: contact, note and cash or online. `live/Orders.tsx`: the
  list, one order, paying for it, cancelling and disagreeing with a refund.
- `places.ts` (`usePlaces`): saved addresses, on the account or in the browser
  for a guest.
- `live/Offers.tsx`: the coupons restaurants list, and the cart's coupon box. The
  API decides what a coupon is worth; `quote.coupon.refusal` says why it takes
  nothing off. `menu_items` are the only dishes it is for; empty means all food.
  A guest signs in first. `live/Reviews.tsx`: ratings, a
  restaurant's reviews, and writing one on a received order (`order.review`).
- `stored.ts` (`useStored`): only for what the API can't store yet, such as
  saved restaurants.
- `live/kit.tsx`: shared pieces (`useApi`, `Loaded`, `Failed`, `ApiForm`,
  `Field`, `ActionButton`, `NotYet`, `useToast`). Look there first, then in
  `src/components/ui`.

## Waiting for the API

Saved restaurants and notifications have no endpoints. Nor can
the API say beforehand whether online payment is on, so checkout learns it from
`online_payment_unavailable`. Check `../Duma_api/routes/api.php` before building
one, and until it is there show `NotYet`.

## Product and design rules

- Open on the food. Ask for sign-in only when an action needs an account.
- No made-up data (ratings, offers, orders).
- Keep the existing look: warm neutrals, ink buttons, orange used sparingly.
  Colours are the tokens at the top of `swivt.css`; don't add new ones.
