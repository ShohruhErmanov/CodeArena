# Virtual economy: how a purchase works

For everything that goes to `item_ownerships`. Homes, cars, furniture and products keep their flows (`docs/phase-3/ECONOMY.md`,
`docs/career-simulator/PHASE_7_HOMES.md`), which follow the same rules.

`ItemOwnershipService.buy(tx, { userId, item, requestId, ip })`, inside one database transaction of the caller:

1. **Lock the wallet.** Purchases of one player wait for each other from here on.
2. **Look for the `requestId`.** Found with the same item: it is the same purchase, its id is returned, nothing is paid. Found with another
   item: `409 REQUEST_ALREADY_USED`.
3. **Take the lowest free copy number** up to the item's limit, or refuse: `409 PRODUCT_ALREADY_OWNED` for a thing one has once,
   `409 ITEM_LIMIT_REACHED` for the others.
4. **Write the ownership** with the price of the moment.
5. **Pay** through `WalletService.spend`: type `PURCHASE`, source `ITEM`, key `item:<ownership id>`. Too little: `409 INSUFFICIENT_FUNDS`.
6. **Write the audit entry** `ITEM_PURCHASED`.

If any step fails, or a later step of the caller, all of it is undone: there is never a payment without a thing or a thing without a payment.

| From the client | From the server |
|---|---|
| The code of the item, a `requestId` | User (session), price, currency, limit, kind, name, balance |

The client makes a new `requestId` for each wish to buy and repeats the same one when it did not get an answer.

There are no refunds, resale, gifts or trading, and no paid chance: what is bought is known beforehand.
