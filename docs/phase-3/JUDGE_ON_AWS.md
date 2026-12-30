# Players' code in production: the judge function on AWS Lambda

Decided by the owner on 2026-12-29 (decision D4); why, and what else there was: [PRODUCTION_SANDBOX_OPTIONS.md](PRODUCTION_SANDBOX_OPTIONS.md).

**State:** the function, the runner in the API, the packages and the checks are written and pass in a container laid out like Lambda. **Nothing has run in AWS yet:**
the template was checked for its structure and against the documentation only. Production stays without a code runner until the trial below has passed. Development goes on with Docker.

## How it works

The API sends the same program, code and limits that the Docker sandbox gets (`LambdaCodeRunner`, `runner/lambda-runner.ts`). The function (`runner/judge-function.ts`) starts them
as a child process and sends the output back; judging happens in the API, so no expected value leaves it. The function has the libraries in `/opt/judge`, as the container has.

| Danger | What stands against it |
|---|---|
| One player reaches another | Tenant isolation: a virtual machine is never used for two players. AWS sees a random name, not the user's id |
| The code calls out | A network without internet and without a name server, and a security group that lets nothing out |
| It reads keys or files | The child process has an empty environment and may only read the libraries (Node.js `--permission`). The function's role may use nothing |
| It never ends, or takes all memory | 15 s, then it is killed; a heap limit for each program; 64 KB of output; the function itself ends after 20 s |
| It writes something for later | It may not write or start processes, and the function answers only when the child has ended |
| It forges the answer | The API checks the form, and the code does not know the expected values |
| Costs run away | One run for each player, ten at once, a budget with mails at 50% and 100%. **The mails switch nothing off** |

Node.js calls its permission model a help against mistakes, not a wall against attackers; the wall is the virtual machine.

If the function cannot be reached, players see `503 RUNNER_UNAVAILABLE`; if AWS has no room, `503 RUNNER_BUSY`. Nothing is recorded in either case.

## Commands

| Command | What it does |
|---|---|
| `npm --prefix backend run judge:build` | Packs `function.zip` and `libraries.zip` (9 MB) into `.cache/judge/` |
| `npm --prefix backend run judge:check` | Reference solutions and hostile programs in a local container (Docker). `JUDGE_ALL=1` takes all 164 solutions |
| `npm --prefix backend run judge:check:aws` | The same against the function in AWS |

## Setting it up

The owner does steps 1 to 5. Keys never go into the repository, a chat or a screenshot.

1. **Account.** Open one at <https://aws.amazon.com/>, turn on two-step sign-in for it, and choose a region near the API, for example Frankfurt (`eu-central-1`).
2. **Packages.** Run `npm --prefix backend run judge:build`.
3. **Files.** In the AWS console open CloudShell in that region and upload `function.zip`, `libraries.zip` (from `.cache/judge/`) and `infra/judge/template.yaml`.
4. **Deploy.** In CloudShell, with your own address in the last line:

   ```bash
   BUCKET=codearena-judge-$(aws sts get-caller-identity --query Account --output text)
   aws s3 mb s3://$BUCKET
   F=function-$(sha256sum function.zip | cut -c1-12).zip; L=libraries-$(sha256sum libraries.zip | cut -c1-12).zip
   aws s3 cp function.zip s3://$BUCKET/$F && aws s3 cp libraries.zip s3://$BUCKET/$L
   aws cloudformation validate-template --template-body file://template.yaml
   aws cloudformation deploy --stack-name codearena-judge --template-file template.yaml --capabilities CAPABILITY_IAM \
     --parameter-overrides Bucket=$BUCKET FunctionKey=$F LibrariesKey=$L AlarmEmail=you@example.com
   aws cloudformation describe-stacks --stack-name codearena-judge --query 'Stacks[0].Outputs'
   ```

5. **Key.** In IAM open the user shown as `CallerName`, create an access key, and write these lines into `backend/.env` yourself. That key can call this one function and nothing else.

   ```
   AWS_REGION=eu-central-1
   JUDGE_FUNCTION=codearena-judge
   AWS_ACCESS_KEY_ID=…
   AWS_SECRET_ACCESS_KEY=…
   ```

6. **Trial.** Run `npm --prefix backend run judge:check:aws`, then once with `JUDGE_ALL=1`.
7. **Use.** Only after the trial: `CODE_RUNNER=lambda` in the production environment. `docker` stays forbidden there.

After a change of the function or a library: steps 2 to 4 again. To remove everything: `aws cloudformation delete-stack --stack-name codearena-judge`, then empty and delete the bucket.

## What the trial has to answer

- Does tenant isolation work together with a private network? The documentation does not say. Without it the design has to change.
- How long does the first run of a player take, and is 35 s enough for the API to wait?
- How small are the limits of a new account (`aws lambda get-account-settings`)? AWS allows 2,500 tenant environments for every 1,000 simultaneous runs, so a small account may be
  full after a few players. More is asked for in Service Quotas, "Concurrent executions".
- Do the solutions pass on Lambda's own Node.js 22? It gets updates by itself, while Docker's is pinned. AWS plans to end `nodejs22.x` on 30 May 2027.
- What does it cost? Look at the bill after the trial, not at the estimate.
