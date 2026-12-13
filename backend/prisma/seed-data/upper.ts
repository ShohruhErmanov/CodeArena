import type { QuestionContent, PracticalContent } from "../../src/modules/skills/domain/content.js";
import type { SeedAssessment } from "./skills.js";

type Level = "ADVANCED" | "EXPERT";
type Item = [prompt: string, options: [string, string, string], key: "a" | "b" | "c", explanation: string];

function exam(skill: string, level: Level, title: string, items: Item[]): SeedAssessment {
  const questions = items.map(([prompt, choices, key, explanation]): QuestionContent => ({
    prompt, options: choices.map((text, index) => ({ id: "abc"[index]!, text })),
    correctOptionIds: [key], explanation, difficulty: level, points: 1,
  }));
  return { code: skill + "-" + level.toLowerCase(), target: { skill, level }, title, questions,
    instructions: "Choose one answer for each engineering decision. Consider all constraints in the scenario.",
    passingScore: 75, timeLimitSeconds: 1200, maxAttemptsPerDay: 3 };
}

export const UPPER: SeedAssessment[] = [
  exam("html-css", "ADVANCED", "Diagnose a responsive dashboard", [
    ["A grid uses 1fr 18rem. An unbroken identifier in the first track forces the entire layout wider. Which track definition allows the track to shrink below its content minimum?",
      ["minmax(0, 1fr) 18rem", "min-content 18rem", "minmax(max-content, 1fr) 18rem"], "a", "A zero track minimum permits shrinking. Wrapping can then be handled inside the track."],
    ["The same article card sits in a narrow sidebar and a wide feed on one screen. What should determine when its children switch layout?",
      ["The viewport aspect ratio", "An inline-size query on the card container", "The device pixel ratio"], "b", "The available component width differs within the same viewport."],
    ["A visually reordered form now has an unpredictable Tab sequence. Which repair also preserves reading order for assistive technology?",
      ["Assign positive tabindex values in visual order", "Add aria-label to each input", "Put controls in logical DOM order and align the layout to it"], "c", "DOM order controls sequential reading as well as default focus navigation."],
  ]),
  exam("html-css", "EXPERT", "Rendering costs and accessible interaction", [
    ["A virtual feed estimates heights of skipped offscreen cards. Which pair lets the browser skip rendering and reserve estimated space?",
      ["display:none and min-height", "content-visibility:auto and contain-intrinsic-size", "opacity:0 and will-change"], "b", "Intrinsic sizing supplies a layout estimate during rendering deferral."],
    ["Normal vendor declarations use highly specific selectors. You control the import and need low-specificity app rules to win. Both are author styles. Which strategy works?",
      ["Import vendor CSS into an earlier cascade layer and put app rules in a later layer", "Wrap app selectors in :where()", "Put vendor CSS outside all layers and layer the app rules"], "a", "For normal declarations layer order precedes selector specificity."],
    ["A modal is rendered inside a transformed ancestor with clipping. Which native approach escapes that stacking context and makes background controls inert?",
      ["A fixed div with maximum z-index", "A dialog with only the open attribute", "A dialog opened with showModal()"], "c", "Modal dialogs enter the top layer and make the rest of the document inert."],
  ]),
  exam("nodejs", "ADVANCED", "Node streams under load", [
    ["A producer writes faster than a file stream can flush. write() returns false. What prevents unbounded buffering?",
      ["Retry the same chunk immediately", "Stop producing until drain, then continue with the next chunk", "Raise the high water mark for each write"], "b", "The chunk was accepted. The signal requests backpressure."],
    ["A CPU-intensive parser stalls every HTTP request on the event loop. How can independent requests stay responsive on a multicore host?",
      ["Run the parser through Promise.resolve", "Make the parser an async function", "Dispatch parsing to a bounded worker thread pool"], "c", "CPU work needs a separate execution thread and admission control."],
    ["A CSV record can cross several incoming Buffer chunks, including a split UTF-8 character. Which parser is correct?",
      ["Use an incremental decoder and carry partial record state", "Decode each chunk separately and split at newlines", "Assume the stream high water mark aligns records"], "a", "Chunk boundaries guarantee neither character nor record boundaries."],
  ]),
  exam("nodejs", "EXPERT", "Service shutdown and overload", [
    ["A deployment must drain in-flight requests within 30 seconds. Which shutdown sequence honors that contract?",
      ["Exit as soon as SIGTERM arrives", "Close the database pool before stopping new admissions", "Stop admitting requests, drain with a deadline, then close dependencies"], "c", "Requests need their dependencies until completion or cancellation."],
    ["A fan-out endpoint has a total 500 ms budget. Which policy bounds downstream work after a caller disconnects?",
      ["Propagate cancellation and remaining deadline to each operation", "Race a timeout against Promise.all only", "Give every retry its own 500 ms budget"], "a", "Observing a timeout alone leaves outstanding work running."],
    ["A connection pool is saturated while CPU stays idle. Waiting clients grow faster than completions. Which first change bounds memory without increasing database load?",
      ["Double each request timeout", "Cap queued requests and reject excess work promptly", "Create a separate pool for each request"], "b", "Bounded queues prevent pending work growing without bound."],
  ]),
  exam("rest-api-design", "ADVANCED", "Reliable resource updates", [
    ["Two editors read the same version. Which request condition lets the server reject an update based on stale data?",
      ["If-None-Match: *", "If-Match with the version's strong ETag", "Cache-Control: no-store"], "b", "A strong validator supports compare-and-set updates."],
    ["A client retries an order POST after a timeout. How can the server return the original outcome without creating a second order?",
      ["Assign a new correlation ID on every retry", "Use a longer keep-alive interval", "Persist a caller-scoped idempotency key with the payload fingerprint and outcome atomically"], "c", "The logical operation must be recognized across requests."],
    ["An export is accepted but takes minutes to produce. What response communicates acceptance and a way to track progress?",
      ["202 with a job status URL", "204 with the export body", "206 before any bytes are available"], "a", "A status resource separates acceptance from completion."],
  ]),
  exam("rest-api-design", "EXPERT", "Pagination and cache correctness", [
    ["Messages sort by immutable created_at and id, both descending. Several share a timestamp. Which cursor avoids skipping ties?",
      ["Only created_at", "Offset from the start of the current result", "Both fields with a strict lexicographic boundary"], "c", "The unique secondary key creates total order."],
    ["A shared cache stores public responses localized by Accept-Language. Which header tells the cache to distinguish variants?",
      ["Vary: Accept-Language", "Content-Language alone", "ETag shared by all translations"], "a", "Vary selects request headers for cache matching."],
    ["A list spans several pages while records change. A client requires an exact point-in-time export. What additional guarantee is needed beyond a stable cursor?",
      ["A larger page size", "A consistent snapshot or materialized export bound to the cursor", "An ETag for each individual page"], "b", "A cursor orders rows but does not freeze a changing dataset."],
  ]),
  exam("sql-fundamentals", "ADVANCED", "Query correctness and index design", [
    ["A report must include customers with zero paid orders. Where should the paid predicate go when counting order IDs?",
      ["In the LEFT JOIN condition", "In WHERE after the LEFT JOIN", "In HAVING count(*) > 0"], "a", "The join condition preserves unmatched customers."],
    ["For a large PostgreSQL table, which B-tree best supports WHERE tenant_id = ? ORDER BY created_at DESC, id DESC LIMIT 20?",
      ["(id, tenant_id)", "(tenant_id, created_at DESC, id DESC)", "(created_at, tenant_id, id)"], "b", "An equality prefix followed by ordering columns supports a short ordered scan."],
    ["A join between invoice lines and multiple payments multiplies each line total. What preserves equal-valued lines while fixing the total?",
      ["SUM(DISTINCT line_amount)", "A final SELECT DISTINCT", "Aggregate each child set by invoice before joining"], "c", "Matching the grain prevents multiplication without discarding legitimate equal values."],
  ]),
  exam("sql-fundamentals", "EXPERT", "PostgreSQL concurrency and consistency", [
    ["Two transactions read different rows to enforce a shared invariant, then update disjoint rows. Which PostgreSQL approach handles write skew without explicit locking?",
      ["READ COMMITTED with longer transactions", "SERIALIZABLE with whole-transaction retry on serialization failure", "REPEATABLE READ with a final local check"], "b", "Snapshot isolation alone can admit write skew."],
    ["A worker pool claims pending rows. Workers may skip work locked by other workers. Which pattern allows concurrent claims without waiting on the first locked job?",
      ["SELECT FOR UPDATE SKIP LOCKED and mark claimed in the same transaction", "SELECT LIMIT 1 then update in a later transaction", "Read under REPEATABLE READ without a claim update"], "a", "The lock and state change form one claim."],
    ["A running total must advance one row at a time, even for equal timestamps. Which window specification gives deterministic results?",
      ["ORDER BY ts alone with the default frame", "RANGE with ORDER BY ts alone", "ORDER BY ts, unique_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW"], "c", "A unique order plus an explicit rows frame avoids peer grouping."],
  ]),
  exam("data-modeling", "ADVANCED", "Model changing relationships", [
    ["Students can enroll in many courses with a different enrollment date per course. Where does that date belong?",
      ["On the student", "On a student-course association", "On the course"], "b", "The date depends on both keys."],
    ["Product labels and prices change. An invoice must always show the exact label and price at purchase. What should be stored?",
      ["Only a foreign key to the current product", "The product's last update timestamp", "An immutable snapshot of the purchased label and price on each invoice line"], "c", "The historical fact differs from today's catalog."],
    ["A child row must reference a parent in the same tenant. Parent IDs are tenant-local. Which constraint enforces this?",
      ["A composite foreign key on tenant and parent IDs to a matching unique key", "An index on tenant alone", "Independent foreign keys for the tenant and a global parent ID"], "a", "The pair must identify a single parent."],
  ]),
  exam("data-modeling", "EXPERT", "Temporal records and reliable projections", [
    ["PostgreSQL room bookings use half-open time ranges. Which database mechanism rejects overlapping bookings for the same room, including concurrent writes?",
      ["Unique room and start timestamp", "A row check on end after start", "A range exclusion constraint combining room equality with overlap"], "c", "Exclusion constraints compare ranges across records."],
    ["A correction is learned today but effective last month. Reports must reconstruct both what was known then and what is valid now. Which design captures both?",
      ["Separate system-time and valid-time intervals", "A single last_updated timestamp", "The latest record plus a deletion flag"], "a", "Bitemporal history separates recorded and effective time."],
    ["Events arrive at least once. A projection increments account totals. Which persistence design prevents a replay from incrementing twice?",
      ["An in-memory cache cleared on restart", "A unique processed-event record committed atomically with the projection update", "A daily update timestamp on the account"], "b", "Durable deduplication must share the projection's transaction."],
  ]),
  exam("git-workflow", "ADVANCED", "Repair shared release history", [
    ["A faulty commit on a shared branch has good commits after it. How can you undo only the faulty change while preserving the published history?",
      ["Hard reset to its parent", "Revert that commit and resolve any conflicts", "Rebase the branch onto its parent and force-push"], "b", "A revert records an inverse change in a new commit."],
    ["A maintenance branch needs one independent fix from main without the intervening features. Which operation applies just that fix as a new commit?",
      ["Merge main", "Fast-forward to main", "Cherry-pick the fix"], "c", "Cherry-pick replays one selected commit."],
    ["A repeatable regression lies between known good and bad revisions. How do you minimize builds in a long linear history?",
      ["Automate git bisect with the regression check", "Test every revision from oldest onward", "Inspect blame for the newest file only"], "a", "Bisect repeatedly reduces the candidate range."],
  ]),
  exam("git-workflow", "EXPERT", "Integrate divergent branches safely", [
    ["You reverted a merge with the correct mainline parent. Why might merging the same unchanged topic again bring back no code?",
      ["The topic branch was deleted", "Revert permanently blocks edits to those files", "The original commits remain ancestors and Git sees no new topic commits"], "c", "Reverting changes the tree without erasing ancestry."],
    ["After an approved topic rewrite, the remote may have advanced since the reviewed tip. Which push condition protects that exact reviewed tip?",
      ["Use a lease with the explicit expected remote object ID", "Use unconditional force after a fetch", "Compare local file timestamps"], "a", "An explicit lease requires the ref to match the reviewed object."],
    ["An upstream rebase changed all commit IDs. What best compares two iterations of the same patch series, highlighting changed patches?",
      ["Compare only the two tip trees", "Use git range-diff over the two commit ranges", "Compare the number of commits"], "b", "Range-diff pairs patches across rewritten series."],
  ]),
  exam("containers", "ADVANCED", "Build and operate small images", [
    ["An image requires compilers during build but only a binary and runtime libraries at startup. Which approach excludes the compiler layers from deployment?",
      ["Delete the compiler in a later layer", "Use a multi-stage build copying runtime artifacts to the final image", "Disable the build cache"], "b", "A separate final stage excludes build layers."],
    ["Dependency installation reruns after every source edit. Dependency inputs rarely change. Which layer order improves cache reuse?",
      ["Copy manifests and lockfile, install dependencies, then copy source", "Copy the entire source before installing", "Move installation into the entrypoint"], "a", "Only changes to earlier inputs invalidate installation."],
    ["A shell wrapper starts a service that misses termination signals. The wrapper needs no work after startup. How should it launch the service?",
      ["Run in the background then exit", "Run it under a second shell", "Use exec so the service replaces the shell"], "c", "The service becomes the direct signal recipient."],
  ]),
  exam("containers", "EXPERT", "Rollouts under partial failure", [
    ["A service is alive but temporarily cannot accept traffic while warming caches. What should the orchestrator observe?",
      ["Failed liveness and immediate restart", "Successful liveness and failed readiness", "Successful readiness until the first request fails"], "b", "Readiness controls traffic admission independently from recovery."],
    ["A rollback must deploy exactly the bytes previously tested despite a mutable release tag. What should be recorded?",
      ["The build date", "The repository's latest tag", "The immutable image digest and target platform"], "c", "A digest identifies content while tags may move."],
    ["Old and new application containers coexist during a rolling update. How should a required database column rename be introduced?",
      ["Expand with a compatible column, migrate readers and writers, then remove the old column later", "Rename before the first instance starts", "Drop the old column when the first new replica passes readiness"], "a", "Overlapping versions need a compatible transition period."],
  ]),
  exam("web-security-fundamentals", "ADVANCED", "Protect application data boundaries", [
    ["A support dashboard renders untrusted notes as plain text. Which rendering contract is appropriate?",
      ["Use HTML insertion after trimming", "Write through a text node or framework text binding", "Apply URL encoding then render as markup"], "b", "A text binding keeps the value in the intended output context."],
    ["An authenticated user requests a private invoice. What should decide whether its data is returned?",
      ["The user's access to this invoice in the current tenant, checked by the server", "The fact that the invoice ID looks valid", "Whether the frontend rendered its link"], "a", "Object access is a server-side authorization decision."],
    ["A cookie-authenticated SPA uses a custom mutation header. Which cross-origin configuration maintains the intended trust boundary?",
      ["Reflect every requesting origin", "Allow credentials from all customer-managed domains", "Allow only explicitly trusted application origins"], "c", "Only trusted applications should receive credentialed cross-origin access."],
  ]),
  exam("web-security-fundamentals", "EXPERT", "Privacy across shared infrastructure", [
    ["A shared edge serves personal statements that must never be stored by HTTP caches. Which response directive expresses that requirement?",
      ["Cache-Control: no-store", "Cache-Control: no-cache", "Vary: Cookie"], "a", "Revalidation and variant separation still allow storage."],
    ["Support staff need request correlation without retaining confidential form fields. Which logging design fits?",
      ["Retain raw requests in searchable logs", "Use a correlation ID with an allowlist of non-sensitive event fields", "Record all bodies and mask only the dashboard display"], "b", "Minimize information at collection time."],
    ["A signed-in user belongs to several organizations. A permission cache must reflect revocations immediately. What is essential?",
      ["Cache by user alone until logout", "Use organization name as the only cache key", "Scope by principal, tenant and action and invalidate on policy changes"], "c", "Correct scoping and timely invalidation are both required."],
  ]),
  exam("secure-authentication", "ADVANCED", "Session and recovery decisions", [
    ["A service upgrades its password hashing cost. How can existing users migrate gradually without retaining plaintext?",
      ["Rehash after a successful sign-in using the supplied password", "Encrypt existing digests and treat them as new hashes", "Change the recorded cost without recomputing"], "a", "Successful verification provides a chance to upgrade safely."],
    ["Two recovery confirmations arrive concurrently. Which mechanism makes a recovery grant single-use?",
      ["Remove the form after success", "Read the unused flag before starting the transaction", "Atomically consume an unexpired grant and update the account in the same transaction"], "c", "Only one transaction can claim an unused grant."],
    ["A browser session must accompany HTTPS requests and stay inaccessible to browser scripts. Which cookie attributes meet both goals?",
      ["SameSite alone", "Secure and HttpOnly", "Path and Max-Age"], "b", "Transport and script visibility are distinct cookie policies."],
  ]),
  exam("secure-authentication", "EXPERT", "Identity lifecycle at scale", [
    ["A product needs per-device sign-out while leaving other devices active. Which state model supports it?",
      ["One shared global session version only", "A revocable per-device session record checked on authenticated requests", "A single account-level last login timestamp"], "b", "Independent records allow selective revocation."],
    ["Several independent issuers can use the same subject identifier. Which durable key distinguishes their users?",
      ["Display name and locale", "Subject alone", "The trusted issuer and subject together"], "c", "Subject identifiers have issuer-local meaning."],
    ["A sensitive action requires authentication within five minutes. A token was refreshed just now. Which evidence should the policy evaluate?",
      ["Trusted authentication time and required assurance, with reauthentication if stale", "The refreshed token issue time alone", "The session creation date from the browser"], "a", "Token renewal does not necessarily involve a new authentication event."],
  ]),

  challenge("javascript", "ADVANCED", "Reconcile event snapshots", "latest(events)",
    "Each event is [string ID, integer revision, value]. Return one original event per ID in first-seen ID order. Choose the highest revision and the last arrival on a tie. Values may be null. Treat IDs as opaque strings.", [
      [[[["a",1,"old"],["b",2,0],["a",2,"new"]]], [["a",2,"new"],["b",2,0]]],
      [[[]], []],
      [[[["x",3,1],["x",1,2],["x",3,null]]], [["x",3,null]]],
      [[[["10",0,true],["2",0,false],["10",-1,0]]], [["10",0,true],["2",0,false]]],
      [[[["constructor",-1,0],["",2,""],["constructor",0,[]]]], [["constructor",0,[]],["",2,""]]],
    ]),
  challenge("javascript", "EXPERT", "Resolve dependent templates", "expand(definitions, key)",
    "Definitions map keys to arrays of tokens. A string token is literal. A one-element array [name] references another definition. Concatenate recursively from key. Return null for a reachable cycle or unknown key. Ignore unreachable failures and support repeated references. Keys are own properties only.", [
      [[{a:["hi ",["b"]],b:["there"]},"a"], "hi there"],
      [[{a:[["a"]]},"a"], null],
      [[{a:[["b"],["b"]],b:[["c"],"!"],c:["x"],d:[["d"]]},"a"], "x!x!"],
      [[{a:[["b"]],b:[["a"]]},"a"], null],
      [[{a:[["missing"]]},"a"], null],
      [[{a:[]},"a"], ""],
      [[{},"constructor"], null],
    ]),
  challenge("data-structures", "ADVANCED", "Track least recently used entries", "evictions(capacity, accesses)",
    "Starting empty, each string access inserts a missing key or refreshes the key as most recent. Evict the least recent key on overflow. Return evicted keys in order. At zero capacity every access immediately evicts its key.", [
      [[2,["a","b","a","c"]], ["b"]],
      [[0,["x","x"]], ["x","x"]],
      [[1,["a","a","b","a"]], ["a","b"]],
      [[3,["b","c","a","b","d","c","b","a"]], ["c","a","d"]],
      [[4,[]], []],
    ]),
  challenge("data-structures", "EXPERT", "Plan deterministic build order", "schedule(tasks, edges)",
    "Tasks are distinct lowercase ASCII names. Each pair [a,b] means a must finish before b. Return a valid order choosing the lexicographically smallest available task at every step. Ignore duplicate edges. Return null on any cycle. All endpoints exist.", [
      [[["b","a","c"],[["b","a"]]], ["b","a","c"]],
      [[[],[]], []],
      [[["x","y"],[["x","x"]]], null],
      [[["d","a","b","c"],[["a","b"],["a","b"],["c","b"]]], ["a","c","b","d"]],
      [[["q","p","r"],[["p","q"],["q","p"]]], null],
      [[["aa","a","ab"],[]], ["a","aa","ab"]],
    ]),
  challenge("problem-solving", "ADVANCED", "Find peak concurrent bookings", "peak(intervals)",
    "Bookings are pairs of integer times [start,end) with start <= end. Return the highest simultaneous booking count and earliest time reaching it as [count,time]. Ignore zero-length bookings. Return [0,null] if none remain.", [
      [[[[1,5],[3,4],[5,8]]], [2,3]],
      [[[]], [0,null]],
      [[[[4,4],[1,1]]], [0,null]],
      [[[[0,3],[-3,0],[-1,0],[0,7]]], [2,-1]],
      [[[[8,9],[2,5],[2,5],[4,8]]], [3,4]],
    ]),
  challenge("problem-solving", "EXPERT", "Optimize a maintenance schedule", "reward(jobs)",
    "Each job is [start,end,reward] with integer start < end. Maximize total reward from non-overlapping jobs. Touching endpoints are compatible. You may skip all jobs. Return the optimal total, independent of input order. Aim for O(n log n).", [
      [[[[1,4,5],[1,2,3],[2,4,4]]], 7],
      [[[]], 0],
      [[[[0,1,-4],[2,4,-1]]], 0],
      [[[[4,6,4],[1,5,11],[0,2,5],[2,4,5],[6,9,8]]], 22],
      [[[[0,2,2],[0,2,5],[1,3,6],[2,3,1],[3,4,1]]], 7],
      [[Array.from({ length: 70 }, (_, i) => [i, i+2, 3])], 105],
    ]),
];

function challenge(skill: string, level: Level, title: string, signature: string, description: string,
  cases: [unknown[], unknown][]): SeedAssessment {
  const practical: PracticalContent = {
    language: "javascript", signature, description, functionName: signature.split("(")[0]!,
    starterCode: "function " + signature + " {\n  // Implement your solution\n}", maxSourceLength: 12000,
    tests: cases.map(([input, expected], i) => ({ input, expected, hidden: i !== 0, points: i ? 2 : 1 })),
  };
  return { code: skill + "-" + level.toLowerCase(), target: { skill, level }, title, practical,
    instructions: "Implement the named JavaScript function. Return the result synchronously. Examples count once and hidden cases count twice.",
    passingScore: 80, timeLimitSeconds: level === "ADVANCED" ? 2400 : 3600, maxAttemptsPerDay: 3 };
}
