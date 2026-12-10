# ShopBook demo regression tests

Browser tests (Playwright, Chromium) for the money and control logic in `index.html`.

    cd tests && ./run-all.sh

Each run builds `app-test.html`, a copy of `index.html` with a hook that exposes the demo's state to the tests. Suites:

- `core.test.js`: sales, single-use transfers, part payments, close the day, month lock, goods arrived, staff counts, card retries, cost-card prices, staff clock, lock, offline.
- `salon.test.js`: chairs, prices, guest chairs, customer booking, stylist app, held payments.
- `network.test.js`: hold-then-handover orders, the booking-fee rule, customer-link plans per trade, driver safety, partner exceptions, price log.
- `smoke.test.js`: every trade and role renders without a page error.
