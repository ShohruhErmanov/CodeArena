# Virtual economy: test report

## Phase 1, 2027-01-02

Run on the development computer, on the uncommitted tree above commit `c85f3d4`.

| Check | Result |
|---|---|
| TypeScript (client and API), ESLint, both builds | no errors |
| Client tests (`npm test`) | 1,798 passed, 8 skipped (172 files) |
| Backend unit tests (`npm run api:test`) | 1,281 passed (39 files) |
| Integration tests against `codearena_test` (`npm run api:test:integration`) | 305 passed (28 files) |
| The new player's journey in Chrome (`npm run e2e:journey -- --audit`) | 23 of 23 steps, no error in the browser |

New tests:

- `backend/test/integration/ownership.test.ts` (8): the list and the payments over HTTP, other players' data, strange pages; the purchase
  service on the real database: six equal requests at once are one purchase, five wishes at once stop at a limit of three, two purchases with
  coins for one, a later failure takes the payment back, the trigger against rewriting and deleting, a revoked copy.
- `src/features/ownership/ownership.test.tsx` (4): groups and currencies, empty states, pages without doubles, errors and trying again.
- `career-security.test.ts` finds the two new routes by itself: both refuse a visitor.
- The journey now buys a monitor and finds it on `/career/property`; the audit also reads that page in Uzbek and Russian and at 360 px.

Looked at in Chrome with an account of the test database (two homes, two cars, two pieces of furniture, 24 payments): the page in Uzbek at
1440 px and in Russian at 375 px, the links from the wallet, the homes page and the profile.

Not checked: a real phone, a screen reader, and the speed of the list with thousands of payments.
The purchase service has no route and no catalogue yet, so nobody has bought an item through the site.
