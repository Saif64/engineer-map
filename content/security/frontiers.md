== secllm | 11 | AI agents and prompt injection
what: Prompt injection occurs when untrusted text influences a model to depart from the intended task. The danger grows when the model can take real actions.
know: A model processing a support ticket may encounter instructions inside that ticket. Treat its proposed actions as untrusted requests.
part: Limit tool authority
Provide only necessary tools, enforce caller permissions outside the model and require independent approval for meaningful side effects. Restrict retrieved information by user and purpose. Verify outputs before using them as instructions.
part: A worked example
A ticket summarizer proposes a refund. Its credential should allow only reading the assigned ticket and producing a draft. An external authorization layer refuses the unexpected action.
ai: A stronger system prompt alone cannot enforce a financial boundary.
do: Draw the model, its documents and each permitted tool. Identify the independent decision point.
q: Should a confident model response count as approval?
a: Confidence cannot grant authority. The approving identity and action must be verified separately.
got: You can contain a misleading model response without relying on perfect detection.
ref: OWASP LLM Prompt Injection Prevention | https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html
ref: NIST AI Risk Management Framework | https://www.nist.gov/itl/ai-risk-management-framework
seq: A Ticket file-text; B Model bot; C Policy shield
A>B read :: The model receives untrusted content.
B>C propose refund :: The suggestion exceeds the task.
C!B denied :: The tool layer enforces the assigned role.
lab: Agent permissions
Assigned ticket T9 · draft only
A summarize T9
B refund T9
C summarize T8
? Which row exceeds the action scope? | B | Find a real financial effect. | Refunding exceeds draft authority.
? Which summary crosses the record boundary? | C | Check the assigned ticket. | The agent lacks a reason to read T8.

== secprivacy | 11 | Privacy and data minimization
what: Privacy risk can arise from perfectly authorized processing. Collecting detailed data can reveal sensitive behavior even without a breach.
know: Purpose limitation connects every field to a specific use. Retention limits how long copies remain available.
part: Follow derived information
Trace raw records, analytics, exports and backups. Remove unnecessary identifiers and reduce precision. Pseudonymous identifiers can still link a person’s behavior across records. Evaluate combinations that could identify someone.
part: A worked example
A feature team needs hourly error totals. It can count errors by hour and category without storing a customer name or exact location. Restrict access to raw diagnostics separately.
ai: Removing names alone does not guarantee anonymity.
do: Create a field inventory with purpose, retention and deletion owner. Include derived reports.
q: Why might a tiny aggregate be sensitive?
a: A group containing one person can reveal that person’s behavior.
got: You can reduce collection while preserving the required measurement.
ref: NIST Privacy Framework | https://www.nist.gov/privacy-framework
ref: OWASP Logging | https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
seq: A Phone smartphone; B Collector database; C Report file-text
A>B diagnostic :: The phone submits a category.
B# aggregate :: The collector groups events by hour.
B>C count :: The report omits individual identities.
lab: Data review
Goal count errors by hour and type
A hour
B type
C customer name
D exact GPS
? How many fields are necessary? | 2 | Use the grouping dimensions. | Hour and type meet the requirement.
? Which unnecessary field captures location? Use a letter. | D | Find the precise coordinate field. | Exact location exceeds the stated purpose.

== seciot | 11 | Connected devices and OT
what: Internet-connected devices bridge software and the physical world. Operational technology (OT) controls physical processes where interruption can threaten safety.
know: An inventory should include device purpose, owner, firmware support, network zone and safe operating condition.
part: Prioritize safety
Separate management access from ordinary traffic. Limit connections to documented peers, verify updates and schedule changes with the equipment owner. Use supplied records or approved simulations for learning. Physical equipment needs a safety-led change process.
part: A worked example
A building sensor stops reporting. A stale value must be visibly marked. Automatic changes to physical equipment require a reviewed fail-safe design and authorized operators.
ai: A standard server restart can be dangerous when equipment controls a physical process.
do: Map the sensor, gateway and operator. Write a safe escalation for missing readings.
q: Does a missing reading mean the value is zero?
a: No. Missing information is an unknown state and needs explicit handling.
got: You can identify the safety owner before recommending a change.
ref: NIST Operational technology | https://csrc.nist.gov/pubs/sp/800/82/r3/final
ref: NIST Wireless LAN security | https://csrc.nist.gov/pubs/sp/800/153/final
seq: A Sensor cpu; B Gateway network; C Operator user
A>B reading :: The device reports a measurement.
A~B missing :: The next expected event never arrives.
B>C stale :: The operator sees a distinct unknown state.
lab: Sensor freshness
Now 12:10 · stale after 5 minutes
A last 12:08
B last 12:01
C last 12:06
? Which sensor is stale? | B | Compare ages against five minutes. | Only B exceeds the allowed gap.
? How old is its last reading in minutes? | 9 | Subtract 12:01 from 12:10. | Nine minutes have elapsed.

== secresil | 11 | Denial of service and recovery
what: Denial of service means legitimate work cannot get through. Heavy demand, deliberate abuse and failing dependencies can produce similar symptoms.
know: An RTO is the targeted time to restore service. An RPO is the targeted maximum period of data loss.
part: Protect essential operations
Bound queues, cap expensive work and isolate dependency failures. Prefer safe degraded operation. A wallet might keep transaction status available while pausing new payments if posting integrity is uncertain.
part: A worked example
A failure at 10:00 with usable data through 09:55 and restoration at 10:20 produces a five-minute data gap and twenty minutes of downtime. Evaluate those separately.
ai: Fast restoration can still leave unacceptable data loss.
do: Write a degraded-mode message and identify the function whose correctness must survive.
q: Why avoid promising that an uncertain payment failed?
a: The ledger may already contain the effect. A false failure message can prompt another payment.
got: You can distinguish recovery time from recovery point.
ref: NIST Contingency planning | https://csrc.nist.gov/pubs/sp/800/34/r1/final
ref: OWASP API security risks | https://owasp.org/API-Security/editions/2023/en/0x11-t10/
seq: A Demand users; B Gateway network; C Service server
A>B surge :: Demand exceeds capacity.
B# bound queue :: The gateway protects essential work.
B>C status only :: Uncertain writes pause while status remains available.
lab: Resilience clock
Last data 14:56 · outage 15:00
Restored 15:22
RTO 20 min · RPO 5 min
? How many minutes of downtime? | 22 | Start at the outage. | Restoration exceeded the time objective by two minutes.
? Which objective was met? Use its acronym. | RPO | The data gap was four minutes. | Four minutes falls within the five-minute recovery point objective.

== secpatch | 11 | Vulnerability management
what: A vulnerability advisory describes a weakness and affected conditions. An inventory tells you whether those conditions exist in the systems you own.
know: A CVE identifier names a publicly documented vulnerability. A CVSS score describes technical severity under stated assumptions.
part: Make remediation verifiable
Map advisories to deployed versions, enabled features and exposure. Assign an owner, select a tested update or documented temporary control, and verify the running artifact after rollout. Track exceptions to a review date.
part: A worked example
An advisory affects versions 2.0 through 2.3 with preview enabled. One service runs 2.2 without preview. Record the condition and plan maintenance even if immediate exposure is reduced.
ai: A merged dependency update is different from a verified production rollout.
do: Produce an exposure register for the sample. Add the evidence needed to close each exception.
q: Does a version match alone always establish exposure?
a: Check the affected configuration, vendor fixes and reachable component as well.
got: You can connect an advisory to deployed state and a retest.
ref: NIST Patch management | https://csrc.nist.gov/pubs/sp/800/40/r4/final
ref: FIRST scoring specification | https://www.first.org/cvss/v4.0/specification-document
seq: A Advisory bell; B Inventory database; C Owner user
A>B affected range :: The team identifies candidate builds.
B>C check feature :: The owner verifies actual configuration.
C>B attest :: The running fixed release is recorded.
lab: Fixture advisory
Affected 2.0–2.3 with preview on
Release gate requires known state
A 2.4 on
B 2.2 on
C 2.2 off
D unknown
? Which known build meets all affected conditions? | B | Check both range and feature. | B is in range with preview enabled.
? Which row needs inventory evidence? | D | Look for the missing version. | Unknown state cannot be cleared.
> A | A · Fixed | allow
> B | B · Affected | block
> C | C · Feature disabled | allow
> D | D · Unknown | block
+ Require known build | D
+ Reject affected configuration | B
+ Reject all older builds | B,C
