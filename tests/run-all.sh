#!/bin/sh
# Runs every suite; exits non-zero if any check fails.
cd "$(dirname "$0")"; rc=0
for f in core.test.js salon.test.js network.test.js live.test.js costs.test.js marketing.test.js nearme.test.js daily.test.js simple.test.js menu.test.js bakery.test.js cakes.test.js farm.test.js produce.test.js identity.test.js invoices.test.js bankrec.test.js branches.test.js bills.test.js hbill.test.js tailor.test.js uxaudit.test.js ux.test.js smoke.test.js; do [ -f "$f" ] && { node "$f" || rc=1; }; done
exit $rc
