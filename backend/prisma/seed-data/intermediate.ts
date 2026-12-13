import { exam } from "./scenario-quiz.js";
import type { SeedAssessment } from "./skills.js";

/** The sandbox receives an ordinary object. It needs no access to the host environment. */
const nodeConfig: SeedAssessment = {
  code: "nodejs-intermediate",
  target: { skill: "nodejs", level: "INTERMEDIATE" },
  title: "Validate Node.js startup settings",
  instructions: "Implement readConfig(env) as a pure function. Use only the supplied object. " +
    "Each case is worth one point. Pass at 8 of 10, then submit for mentor review.",
  passingScore: 80,
  timeLimitSeconds: 1800,
  maxAttemptsPerDay: 3,
  practical: {
    language: "javascript",
    functionName: "readConfig",
    signature: "readConfig(env)",
    starterCode: "function readConfig(env) {\n  // Parse the provided configuration snapshot.\n}",
    maxSourceLength: 6000,
    description: "A service receives its settings as strings. Return { port, debug } with a number and a boolean. " +
      "Default a missing PORT to 3000 and a missing DEBUG to false. For supplied values, trim surrounding whitespace. " +
      "PORT must contain only decimal digits and be in 1–65535 (leading zeros allowed). DEBUG must be true or false " +
      "in any letter case. Return null for any invalid setting, including an explicitly empty string. Ignore other keys. " +
      "Validate the entire port string so a numeric prefix cannot hide a typo. Convert DEBUG explicitly because even the string 'false' is truthy.",
    tests: [
      { input: [{ PORT: " 8080 ", DEBUG: "True" }], expected: { port: 8080, debug: true }, hidden: false },
      { input: [{ PORT: "42ms" }], expected: null, hidden: false },
      { input: [{}], expected: { port: 3000, debug: false }, hidden: true },
      { input: [{ PORT: "0001", REGION: "east" }], expected: { port: 1, debug: false }, hidden: true },
      { input: [{ PORT: "65535", DEBUG: " FALSE " }], expected: { port: 65535, debug: false }, hidden: true },
      { input: [{ PORT: "0" }], expected: null, hidden: true },
      { input: [{ PORT: "65536" }], expected: null, hidden: true },
      { input: [{ PORT: "1e3" }], expected: null, hidden: true },
      { input: [{ DEBUG: "  " }], expected: null, hidden: true },
      { input: [{ PORT: "80", DEBUG: "yes" }], expected: null, hidden: true },
    ],
  },
};

export const INTERMEDIATE_ADDITIONS: SeedAssessment[] = [
  exam("html-css", "INTERMEDIATE", "Repair a responsive checkout form", [
    [
      "The shipping form repeats its address fields for billing. Both street labels focus the first input. How should the pairs be wired?",
      ["Share the id and use different name values", "Give each input a unique id and match its label's for attribute", "Remove both labels and use distinct placeholders"],
      "b", "An explicit label refers to an element by ID. The name controls form submission, not label association.",
    ],
    [
      "An input set to width: 100% overflows its column by exactly the horizontal padding and border widths. Which change includes both in that 100%?",
      ["Set box-sizing: border-box on the input", "Set max-width: 100% with content-box", "Set overflow: hidden on the column"],
      "a", "Border-box counts the border and padding inside the declared width. Clipping would only conceal the overflow.",
    ],
    [
      "Shipping method buttons occupy a single flex row. On a phone they must keep their minimum widths and move onto additional lines. Which change permits this?",
      ["Use justify-content: space-between", "Set flex-shrink: 0 on every button", "Set flex-wrap: wrap on the container"],
      "c", "A flex container defaults to a single line. Wrapping allows a new line once the item sizes no longer fit.",
    ],
    [
      "The form has a Show fees button inside it. Clicking that button submits the checkout before validation is complete. Which markup keeps the control keyboard-operable without submitting?",
      ["A button with type=button", "A button with formnovalidate", "A span with an onclick handler"],
      "a", "A native button remains keyboard accessible. An explicit button type prevents the form's default submit action.",
    ],
  ]),
  nodeConfig,
  exam("rest-api-design", "INTERMEDIATE", "Design a shipment tracking API", [
    [
      "Support needs a shareable read-only URL for delivered shipments belonging to account 17. Which request models this as a filtered collection?",
      ["POST /accounts/17/shipments/search with a JSON filter", "GET /shipments/17 with a filter in the body", "GET /accounts/17/shipments?status=delivered"],
      "c", "The path scopes the collection to an account and the query carries the filter in a bookmarkable URL.",
    ],
    [
      "An operator edits only the delivery note. The API defines PUT as full replacement and supports JSON Merge Patch. Which request keeps unspecified fields intact?",
      ["PUT the note alone to the shipment URL", "PATCH the shipment with a merge document containing the note", "POST the note to the shipment collection"],
      "b", "Merge Patch updates the supplied member. A replacement document would need the rest of the resource as well.",
    ],
    [
      "Cancellation is valid only before pickup. A well-formed request arrives after the courier has collected the parcel. Which response best explains the failure?",
      ["409 Conflict with the current shipment state", "415 Unsupported Media Type", "404 Not Found for the existing shipment"],
      "a", "The server understood the cancellation. The conflict is with the shipment's current state.",
    ],
    [
      "A DELETE succeeded but the response was lost. The retry returns 404 because the shipment is already gone. What does this imply about idempotency?",
      ["The retry must recreate the record before deleting it", "Both responses must be 204 to be idempotent", "The operation can be idempotent because the intended final state is unchanged"],
      "c", "Idempotency concerns the intended server effect of repeats. Response codes can differ.",
    ],
  ]),
  exam("sql-fundamentals", "INTERMEDIATE", "Audit a monthly sales report", [
    [
      "A PostgreSQL report needs customers with at least three paid orders. Which fragment counts only paid orders and then removes small groups?",
      ["GROUP BY customer_id HAVING COUNT(*) >= 3 AND status = 'paid'", "WHERE status = 'paid' GROUP BY customer_id HAVING COUNT(*) >= 3", "WHERE status = 'paid' AND COUNT(*) >= 3 GROUP BY customer_id"],
      "b", "WHERE limits input rows. HAVING evaluates an aggregate once each customer group exists.",
    ],
    [
      "A sales row has amount 40 and discount NULL, meaning no discount. SUM(amount - discount) omits that row. Which expression correctly includes all sales?",
      ["COALESCE(SUM(amount - discount), 0)", "SUM(amount - COALESCE(discount, 0))", "SUM(COALESCE(amount - discount, 0))"],
      "b", "Default the missing discount before subtraction. Defaulting the net amount would count this sale as zero.",
    ],
    [
      "An order has three line items. The report joins orders to items and needs the number of distinct orders containing a selected product group. What should it count?",
      ["COUNT(DISTINCT orders.id)", "COUNT(items.order_id)", "COUNT(DISTINCT items.product_id)"],
      "a", "The join produces one row per matching item. Distinct order IDs restore the requested order count.",
    ],
    [
      "Sales timestamps include fractional seconds in UTC. Which UTC range covers all of June 2026 without counting July rows in adjacent reports?",
      ["BETWEEN June 1 00:00 and June 30 23:59:59", "BETWEEN June 1 00:00 and July 1 00:00", "At or after June 1 00:00 and strictly before July 1 00:00"],
      "c", "A half-open interval includes every fractional second of the last day and gives the next month exclusive ownership of midnight.",
    ],
  ]),
  exam("data-modeling", "INTERMEDIATE", "Enforce inventory data quality", [
    [
      "A supplier's SKU is unique only within that supplier. Both fields are mandatory. Which constraint prevents duplicates while allowing two suppliers to use the same SKU?",
      ["UNIQUE(sku)", "Separate UNIQUE constraints on supplier_id and sku", "UNIQUE(supplier_id, sku) with both columns NOT NULL"],
      "c", "The business identifier is the pair. Individual uniqueness constraints would reject valid supplier catalogs.",
    ],
    [
      "Every product row repeats the current supplier support address. A contact change requires editing thousands of products. Which design removes that update anomaly?",
      ["Store the address once on Supplier and reference its ID from Product", "Add a unique index on the copied address in Product", "Copy the address into a second product column for reconciliation"],
      "a", "The current contact address depends on the supplier. A foreign key lets all products refer to the same current value.",
    ],
    [
      "A PostgreSQL quantity must always be known and nonnegative. Which definition covers both missing and negative values?",
      ["INTEGER DEFAULT 0", "INTEGER NOT NULL CHECK (quantity >= 0)", "INTEGER CHECK (quantity >= 0)"],
      "b", "A check can evaluate to unknown for NULL. NOT NULL closes that gap, while a default alone permits explicit invalid values.",
    ],
    [
      "Invoices must retain a valid product reference for seven years. Retired products should disappear from the order form. Which policy satisfies both?",
      ["Cascade deletes from product to invoice line", "Delete the product and set the invoice reference to NULL", "Restrict deletion, mark the product inactive and filter new orders"],
      "c", "Retirement changes availability without deleting historical records or breaking their references.",
    ],
  ]),
  exam("git-workflow", "INTERMEDIATE", "Prepare a focused pull request", [
    [
      "A single source file contains a bug fix and a separate logging experiment in different hunks. How do you prepare just the fix for review without losing the experiment?",
      ["Use git add -p and select only the fix hunk", "Stage the entire file and run git diff", "Use git commit -a with a message describing only the fix"],
      "a", "Patch staging puts selected hunks in the index while leaving the other edits in the working tree.",
    ],
    [
      "After staging a file you edit it again. Which comparison shows exactly what a plain git commit would include relative to HEAD?",
      ["git diff", "git diff HEAD", "git diff --cached"],
      "c", "The cached comparison shows HEAD versus the index. The other views can include unstaged changes.",
    ],
    [
      "A teammate has pushed fixes to the remote main branch. You want to inspect them before deciding whether to integrate them. What updates origin/main without integrating into your current branch?",
      ["git pull --rebase origin main", "git fetch origin", "git merge origin/main"],
      "b", "Fetch updates remote-tracking references. Pull and merge can change the checked-out branch.",
    ],
    [
      "A generated report is already tracked. Adding it to .gitignore did not stop changes appearing. How do you stop tracking it in future commits while keeping your local copy?",
      ["Keep the ignore rule, use git rm --cached on that report and commit the index change", "Add the same path to the global ignore file", "Mark it assume-unchanged and commit only the ignore rule"],
      "a", "Ignore rules apply to untracked paths. Removing the report from the index records the change for other checkouts too.",
    ],
  ]),
  exam("containers", "INTERMEDIATE", "Diagnose a Compose deployment", [
    [
      "An API and a database named db share a Compose network. The database listens on 5432 and publishes 15432 on the host. Which address should the API container use?",
      ["localhost:15432", "db:5432", "db:15432"],
      "b", "Service discovery resolves db inside the shared network. The published port is for host access.",
    ],
    [
      "The API responds to requests inside its own container but cannot be reached through the published port. It listens on 127.0.0.1 inside the container. How do you make it reachable only from the developer's host?",
      ["Keep the loopback listener and add EXPOSE", "Publish the port on all host interfaces and keep the loopback listener", "Listen on 0.0.0.0 inside and publish the host port on 127.0.0.1"],
      "c", "The container listener must accept forwarded traffic. The host-side binding limits where the published port is reachable.",
    ],
    [
      "Reports written to the container's writable layer disappear after recreation. Which storage choice preserves them across container replacement on the same host?",
      ["Mount a named volume at the reports directory and reuse it", "Mount a tmpfs at the reports directory", "Assign the replacement the same container name"],
      "a", "A named volume has its own lifecycle. The writable layer belongs to one container and tmpfs is temporary.",
    ],
    [
      "The database process starts before the API, but rejects the API's first connections while initializing. Which design handles variable startup time and later reconnects?",
      ["Add a fixed five-second sleep", "Use a database readiness check and bounded client retries with backoff", "Depend only on container creation order"],
      "b", "Process start does not guarantee readiness. A readiness signal handles startup and bounded retries cover transient loss of connectivity.",
    ],
  ]),
  exam("web-security-fundamentals", "INTERMEDIATE", "Review a web release for privacy", [
    [
      "A bug report needs a way to correlate a failed request with server logs. The request contains personal form fields and a session cookie. What should be recorded?",
      ["The complete request with a shorter retention period", "The cookie value and form field names", "A request ID, operation, result code and approved diagnostic fields"],
      "c", "An opaque correlation ID links events without copying session material or the form into diagnostic logs.",
    ],
    [
      "A public HTTPS landing page still references a stylesheet over plain HTTP. The browser blocks the stylesheet. Which change preserves transport protection?",
      ["Serve the stylesheet over HTTPS and update its URL", "Add a longer cache lifetime to the HTTP response", "Move the HTTP link into an inline style import"],
      "a", "The stylesheet needs protected transport too. Changing how it is referenced or cached does not secure its delivery.",
    ],
    [
      "A profile form can edit a display name and headline. The user record also stores role and verification status. How should the API map the request to an update?",
      ["Copy the request into the record and rely on hidden form controls", "Validate and copy only the two editable fields, rejecting unexpected properties", "Accept any field that already exists on the record"],
      "b", "A narrow server-side input contract keeps privileged fields outside this operation regardless of the UI.",
    ],
    [
      "A cookie-authenticated application uses GET links to unsubscribe users. A link preview unexpectedly unsubscribes someone. Which design addresses the unintended action?",
      ["Keep GET and hide the link behind a confirmation dialog in the browser", "Set a shorter session lifetime for the existing link", "Use GET for the confirmation page and a CSRF-protected POST for the actual change"],
      "c", "Automated clients may retrieve links. Keep reads safe and require explicit, protected submission for a state change.",
    ],
  ]),
  exam("secure-authentication", "INTERMEDIATE", "Review an account settings workflow", [
    [
      "A visitor has an anonymous cart session. The visitor signs in and should keep the cart. Which session transition is appropriate?",
      ["Keep the anonymous session identifier and attach the account", "Copy the cart into a newly issued authenticated session and invalidate the old identifier", "Keep both identifiers active with the same signed-in privileges"],
      "b", "Renewing the session at a privilege change separates pre-login state from authenticated access while retaining the cart.",
    ],
    [
      "An account owner changes the recovery email from a long-lived signed-in session. Which additional check provides fresh evidence of identity before the change?",
      ["Require reauthentication with an existing trusted factor", "Send confirmation only to the proposed new address", "Ask for the account's public display name"],
      "a", "Control of a proposed destination alone does not prove control of the existing account. A trusted factor checks the current owner.",
    ],
    [
      "A user signs out on a shared workstation. The application uses server-side sessions keyed by opaque cookies. Which operation ends that session immediately?",
      ["Clear only the React state", "Remove the cookie locally but keep the server record valid", "Invalidate the current server session and expire its browser cookie"],
      "c", "Server invalidation ends the identifier's authority. Expiring the cookie cleans up the browser state.",
    ],
    [
      "A staff tool adds an export action before any role has been granted that permission. An authenticated employee opens the tool. How should the server decide?",
      ["Allow anyone who can sign in to the staff tool", "Deny the export until the policy explicitly grants the action", "Infer export rights from permission to view a summary"],
      "b", "Authentication establishes identity. A new sensitive action needs its own explicit authorization decision.",
    ],
  ]),
];
