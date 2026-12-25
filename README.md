# Join Lens ◐

**See the join before you run it.** An interactive, no-install CSV join visualizer for data analysts, educators, and engineers.

A table may look fine until a join silently multiplies rows. Join Lens makes that failure visible before you write SQL or merge data in a spreadsheet. It predicts row counts using key frequencies, without creating a large joined table.

## Try it

Clone or download this repository, then open `index.html` in a modern browser. No package installation, network access, account, or server needed.

1. Click **Load example data** to see a deliberately broken customer lookup.
2. Or choose two CSV files (or paste CSV text), and select the matching keys.
3. Optionally choose a second key on both sides.
4. Click **Analyze join** and inspect the forecast, duplicate keys, unmatched rows, and extra left-join rows.
5. Export a count-only JSON summary if needed.

The example contains five orders and four customer rows. The inner/left/right/full forecasts are **5 / 7 / 6 / 8**. Two extra rows in the left join could inflate order revenue.

## What is R × L?

A key that occurs three times on the left and twice on the right contributes six joined rows. A left join preserves unmatched left rows, too. Join Lens counts each key on each side, multiplies the frequencies, and then adds unmatched rows according to the join type.

## Design and boundaries

- Everything happens in the browser. No analytics, external assets, API calls or storage.
- CSV supports commas, UTF-8 BOM, escaped quotes, quoted newlines and LF/CRLF.
- Exact text comparison preserves case and leading zeroes. Empty and whitespace-only key fields never match (SQL-like null treatment). Nonblank values are not trimmed.
- The observed relationship describes key uniqueness across both inputs, not a database constraint.
- Orphan row counts include blank-key rows.
- UI file limit: 5 MB; key breakdown displays at most 100 rows. Summary includes all keys. For larger inputs, use the companion [CSV Join Audit CLI](https://github.com/harshinprogress14226-oss/csv-join-audit).
- Forecasts are counts, not a joined-data export; no claim about whether a duplicate is legitimate. The app cannot interpret business rules automatically.
- All demo data is fictional. This is a new project; real adoption is not yet established.

## Use the analysis engine in your code

The repository includes a package-ready, dependency-free JavaScript library and TypeScript declarations. It is **not yet published to npm**. After cloning this repository, install the local directory from your own Node project:

```sh
npm install /path/to/join-lens
```

```js
import {parseCSV, analyze} from '@harshinprogress14226-oss/join-lens';

const customers = parseCSV('customer_id,city\nC01,Mumbai');
const orders = parseCSV('order_id,customer_id\nO01,C01\nO02,C01');
const report = analyze(orders, customers, ['customer_id'], ['customer_id']);
console.log(report.totals); // { inner: 2, left: 2, right: 2, full: 2 }
```

CommonJS users can use `require('@harshinprogress14226-oss/join-lens')`. Supply valid parsed tables (or use `parseCSV`); results are independent of the browser interface. The package exposes detailed key counts; avoid sharing those counts or keys from confidential data. The browser export already omits individual key values.

## Development

Node.js 22+ for tests; runtime browser code has no dependencies.

```sh
node --test tests/*.test.js
```

Suggestions, reproducible bugs, more parser fixtures, accessibility and performance contributions are welcome. Include a tiny synthetic CSV rather than private data.

## License

MIT.
