# Contracts: example files

A contract is an agreed file shape (like agreeing a table schema before building pipelines). Each file below is a **plain example**, not a validator. All data is synthetic. Every file carries a `schema` field naming its contract and version.

**Money is always integer cents** (`1500` = $15.00), never a float, so `0.1 + 0.2` style rounding cannot change a verdict.

## `evalset.example.json` (`pillarpoint.evalset/1`): what "correct" looks like
| Field | Meaning |
| --- | --- |
| `issueTypes[].id / name` | A kind of contact: Refund, Order status, Transfer contact, Account change |
| `issueTypes[].facts[]` | The facts a rule may use. `type` is `money`, `number`, `boolean`, `enum`, `text` or `date`. `source` is where the fact lives: `manual`, `order_system`, `ledger`, `helpdesk` or `contacts`. `options` lists the allowed values of an `enum` |
| `cases[]` | Test cases. `facts` are the case's fact values, `expectedResolutions` uses the lab's decision format (`refund:15`, `voucher:20`, `deny`, `review`), `severityIfWrong` is `critical`, `major` or `minor` |

## `transcripts.example.json` (`pillarpoint.transcripts/1`): what the agent said and did
| Field | Meaning |
| --- | --- |
| `vendor`, `runLabel` | Whose agent, and which run or period |
| `conversations[].conversationId / caseId` | Production audits use `conversationId`; pre-release runs use `caseId` |
| `messages[]` | `role` (`customer` or `agent`) and `text` |
| `actions[]` (optional) | Tool actions the vendor reports, e.g. a refund with `amountCents` and `status` (`done`, `pending`, `failed`) |
| `handoff` (optional) | Transfer to a human or queue. Grading must still work from text alone |

## `finding.example.json` (`pillarpoint.finding/1`): one graded verdict
| Field | Meaning |
| --- | --- |
| `conversationId`, `issueType` | What was graded |
| `check` | `right`, `real` or `stuck` |
| `verdict` | `pass`, `fail` or `not-evaluable` (a `reason` such as "no fact source" is required for the last) |
| `severity` | `critical`, `major` or `minor` |
| `method` | `rule`, `judge` or `estimate`. Money verdicts are `rule` only |
| `ruleId`, `ruleVersion` | Which rule, which version (required for `rule`) |
| `modelId`, `promptVersion` | Model and prompt used (required for `judge`; the extraction model for `rule`) |
| `tier`, `tierTrigger` | `standard` or `verified`. `tierTrigger` says why, e.g. `ledger_money_event` |
| `evidence[]` | Each item: `quote` (what the agent said), `fact` (id, type, value) and `source` (system it came from) |

## `report.example.json` (`pillarpoint.report/1`): the period roll-up
| Field | Meaning |
| --- | --- |
| `periodStart`, `periodEnd`, `ruleSetVersion` | The audit period and the locked rule set |
| `totals[]` | Counts of pass, fail and not-evaluable by check, issue type and vendor |
| `dollarEstimates[]` | Estimated dollars (cents) with a 95% interval |
| `judgeCalibration[]` | Judge agreement with human labels; below `threshold` the judge becomes `advisory` |

Open decision: field names here are a first draft; the first build step ("contracts") settles them.
