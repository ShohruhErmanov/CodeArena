# Where players' code can run in production (decision D4)

Researched on 2026-12-29. **The owner chose AWS Lambda the same day;** what was built is in [JUDGE_ON_AWS.md](JUDGE_ON_AWS.md). The rest of this page is the research as it stood before. Prices are those of the providers' pages on that day, without tax; check them again before paying.

**Recommendation: AWS Lambda with tenant isolation**, behind the existing `CodeRunner` class, after a small trial. E2B is the second choice. Which one is possible may be
decided by a plain question: which of the two accepts the owner's card. That was not checked.

## What is needed

Production forces the code runner off (`backend/src/config/env.ts`), because containers on the API's own Docker share its kernel with strangers' code. A solution must:

- run Node.js 22 with our harness, and for some lessons jsdom (15 MB), React or Express as read-only files;
- give 128 to 384 MB of memory and up to one CPU, and stop after 15 s;
- have no network, no secrets, and nothing left over from another player;
- return at most 64 KB. Expected values stay in the API, as today.

The code is ready for a replacement: everything goes through `CodeRunner.runProgram`, which has one real implementation (`DockerCodeRunner`).

**Measured** on the development computer, 30 reference solutions, all passed, container start included:

| Track | Runs | Time |
|---|---|---|
| JavaScript | 7 | 0.5 to 3.0 s |
| React | 7 | 2.6 to 2.8 s, one of 10.9 s |
| Node.js | 8 | 0.6 s |
| Express | 8 | 2.0 to 2.1 s |

The estimates below take 5 s for every submission, which is more than most need.

## Options

| | AWS Lambda, tenant isolation | E2B | Own server with gVisor | Cloudflare Containers |
|---|---|---|---|---|
| Separation | Firecracker microVM; an environment is never reused for another tenant | Firecracker microVM for each sandbox | A second kernel in user space; the server's own kernel lies below it | microVM with its own kernel |
| Meant for strangers' code | Yes, named in the documentation | Yes | It adds defence; the production guide says it is not written for this case | Yes |
| Network off | A private network (VPC) without a way out | One option when a sandbox starts | `--network none`, as today | One option |
| Fixed price a month | 0 | 0 (Hobby, one-time credit of $100) | $24 (DigitalOcean, 2 CPU, 4 GB); Hetzner from €5.99, but marked unavailable that day | $5 |
| 2,000 submissions a month | about $0.60 | about $0.30, from the credit | the same | within or near the $5 |
| 20,000 submissions a month | about $6 | about $3, from the credit | the same, one server is enough | not calculated |
| Who installs security updates | AWS | E2B | We do, for ever | Cloudflare |
| Changes in our code | New runner class, a small function, the AWS client | New runner class, a template, the E2B client | A runner service with its own sign-in; the Docker command stays | New runner class and a Worker in front |

How the sums were made:

- **Lambda:** 1,769 MB, because that gives one full CPU. 5 s are 8.8 GB-seconds, so the free 400,000 GB-seconds a month cover about 45,000 submissions. What costs money is
  a new environment for a tenant: $0.000167 at 1 GB in AWS's example, so about $0.0003 here, counted for every submission. In truth a player's next one often reuses theirs.
- **E2B:** its default sandbox (2 CPU, 512 MB) costs about $0.00015 for 5 s, so the credit covers about 660,000 submissions. What Hobby asks for after the credit was not found.

## Why Lambda first

- It has the strong separation, and its documentation names "execute end-user supplied code" as a use of tenant isolation.
- Nobody has to look after a server. With one developer, that matters more than a few dollars.
- The free amount comes back every month, while E2B's credit is given once.

Its costs: AWS is harder to set up than E2B, the first run of a player is slower, and tenant isolation can only be chosen when the function is created.
AWS also has "Lambda MicroVMs" for running users' code. They live for hours and suit interactive work; for runs of seconds they are more machinery than needed.

## Not suitable

- **Judge0:** the newest entry of its changelog is from April 2024 and fixes three critical escapes from its sandbox. Hosted plans start at €27 a month.
- **Piston:** closed to the public since February 2026; running it oneself needs a privileged container.
- **The player's own browser:** the server would have to believe the result, and coins, XP and rank depend on it.
- **Docker beside the API:** what the deployment guide already forbids.

## Rules for the design, whichever is chosen

1. One tenant or sandbox per player, never shared; the harness runs in a child process that is ended after each submission.
2. The function gets no permissions beyond writing its log, no database address and no secrets in its environment.
3. The API sends only what the container gets today: code, harness, inputs, limits. A player's id is replaced by a random one.
4. A ceiling on simultaneous runs, a spending alarm, and `RunSlots` as today: one run for each player.
5. If the provider does not answer, the API says `503 RUNNER_UNAVAILABLE` and records nothing, as today.
6. `CODE_RUNNER` gets a third value; `docker` stays forbidden in production, and a test keeps it so.

## Steps

1. The owner opens the account, sets the spending limit and keeps the keys. No key goes into the repository or a chat.
2. Trial: the 30 solutions above, plus hostile ones (endless loop, memory, processes, network, reading the environment, files of the run before). It decides, not this page.
3. The runner class, configuration and tests; local development stays on Docker.
4. All reference solutions and the 23-step journey against the new runner, then `SECURITY_REVIEW.md` and `DEPLOYMENT_GUIDE.md`.

D4 is not the only step to a release: the API, the database and the site have no server yet, and the checklist in `DEPLOYMENT_GUIDE.md` section 7 is open. That was not researched here.

## Not verified

- Whether AWS or E2B accepts a card from the owner's country, and how low AWS sets the limits of a new account (it says only that they are reduced).
- Start-up times in the cloud, and our harness under Lambda, E2B or gVisor: nothing was run there.
- AWS prices are for US East; the price of a new environment comes from an example on the page.

## Sources

[Lambda tenant isolation](https://docs.aws.amazon.com/lambda/latest/dg/tenant-isolation.html) ·
[Lambda pricing](https://aws.amazon.com/lambda/pricing/) ·
[Lambda memory](https://docs.aws.amazon.com/lambda/latest/dg/configuration-memory.html) ·
[Lambda quotas](https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html) ·
[Lambda networking](https://docs.aws.amazon.com/lambda/latest/dg/configuration-vpc-internet.html) ·
[E2B](https://e2b.dev/) · [E2B pricing](https://e2b.dev/pricing) · [E2B internet access](https://e2b.dev/docs/sandbox/internet-access) ·
[gVisor production guide](https://gvisor.dev/docs/user_guide/production/) · [gVisor security model](https://gvisor.dev/docs/architecture_guide/security/) ·
[DigitalOcean](https://www.digitalocean.com/pricing/droplets) · [Hetzner](https://www.hetzner.com/cloud/cost-optimized) ·
[Cloudflare Containers](https://developers.cloudflare.com/containers/pricing/) · [Cloudflare Sandbox](https://developers.cloudflare.com/sandbox/) ·
[Judge0](https://judge0.com/) · [Judge0 advisories](https://github.com/judge0/judge0/security/advisories) · [Piston](https://github.com/engineer-man/piston)
