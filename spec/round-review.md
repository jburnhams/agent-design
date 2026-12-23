# Reviewing and drawing for a learning product

How the review and authoring lifecycles are used for two products that are not
pull requests: Flashtap, whose rounds are made from templates, and Etch, which
keeps the pictures. This describes mechanisms already in `strata-agent`
([`docs/round-review.md`](https://github.com/jburnhams/strata-agent/blob/main/docs/round-review.md),
[`docs/authoring.md`](https://github.com/jburnhams/strata-agent/blob/main/docs/authoring.md))
that had no design text until 2026-12-22 [@DEC-ROUND-REVIEW-AND-ETCH]. The
authoring lifecycle itself is [`keel/tools-and-agents.md` §4j](./keel/tools-and-agents.md#4j-authored-artifacts-one-harness-a-kind-for-each-artifact-adopted-2026-12-17-jonathan-amended-2026-12-20-and-2026-12-22).

## 1. Round review

A code review reads a diff and anchors findings to lines. A round review reads
a **kind** of round and anchors findings to the sampled rounds that show them.
It is a first pass for the person who signs a kind off, and it changes nothing
in the product.

- **The review kit is the whole contract.** The product exports the sampled
  rounds, their screenshots and sound, a guide to what a good round is, and
  the kind's dossier (skills, difficulty steps, what the programmes say). The
  reviewer never imports the product or reads its database.
- **Meet the round as a learner does.** The reviewer sees the board, hears what
  is said (when sound is on) and answers before it may see the key. The first
  attempt is kept as evidence.
- **A different model solves each sampled round blind.** A disagreement with
  the key, or an unsure solver, marks a round that may be ambiguous. The
  reviewer and the solver must be different models.
- **The completion gate checks that it looked, not what it thought.** `done`
  is refused until every round was tried and its screenshot seen, a sample of
  the speech was listened to when sound is on, and a third of the rounds went
  to the solver (waived, and said, if the solver cannot run). A finding names its round, a severity, a category, what a learner
  would meet and the evidence.

## 2. Batch triage

Triage runs that review across a product's templates, the live and easiest
ones first, and gives each `(template, version, content hash)` one verdict:

| Verdict | Means | Goes to |
|---|---|---|
| `perfect_review` | nothing found by code, render checks, review or sanity reader, on **two model families** | may be trialled |
| `clean_with_notes` | nothing that blocks | a person |
| `template_curable` | an authoring run can fix it | the round-template kind, started with the findings |
| `upstream_content` | the source content is wrong | whoever owns the content |
| `code_bug` | the generator or renderer is wrong | a code change |

- **Certifying needs two model families.** One model finding nothing is weak
  evidence, so `perfect_review` needs a second family to find nothing either.
  Without a second model the best verdict is `clean_with_notes`.
- **A verdict belongs to the exact content.** A new version or hash is judged
  again.
- **Faults go where they can be fixed.** A person starts each refinement;
  nothing is refined on its own. `template_curable` is the verdict made for it.
  `upstream_content` and `code_bug` must not be papered over in the template:
  an author sent one leaves that part as it was, ends `blocked` and says so (§4j, "The work must not hide a problem").
- **It never publishes.** A trial or a promotion is the product's own step,
  under its own rules.

## 3. Drawing requests

Etch asks for a picture and polls for it. The request is an ordinary, low
priority authoring run of a diagram kind; there is no second queue or loop.

- **The request is fixed once accepted.** An idempotency key and a digest of
  the request stop a retry from drawing twice, or the same key from asking for
  another picture. Attempts are capped.
- **Only named models, and free unless a person says otherwise.** The author
  and judge models must be on the service's allowed list. The cost ceiling is
  zero by default; a request may set one of at most 1 USD, and a run over its
  ceiling is never delivered.
- **It delivers a candidate, not a live picture.** The one version that passed
  goes back marked unapproved. Etch says it has stored it with a receipt that
  names the picture's hash; approval happens in Etch, which sends what the
  person decided back to the run that drew it (§4j, "What a person made of it").
- **Opt-in and authenticated.** The routes exist only when the service is
  configured, and every call needs its token.
