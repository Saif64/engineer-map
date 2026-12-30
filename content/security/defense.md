== seclogs | 10 | Design security telemetry
what: A security event should explain who attempted which action, what the system decided and why. A security operations center (SOC) uses those events to investigate alerts.
know: A correlation ID links records from one request. Event time describes when something happened. Ingestion time describes when the collector received it.
part: Preserve useful evidence
Use structured fields, consistent time zones and bounded reason codes. Protect access and retention. Exclude credentials and unnecessary personal details. Monitor missing records and unexpected changes in volume.
part: A worked example
A denial at 10:01 arrives after a success at 10:02. Sorting by arrival alone reverses the apparent sequence. Compare event clocks and record any uncertainty.
ai: An empty dashboard can indicate a broken collector.
do: Design a five-field event and write an alert for missing telemetry.
q: Why use a correlation ID instead of a session credential?
a: A purpose-built identifier supports linking without granting session access.
got: You can reconstruct a request without copying private contents.
ref: OWASP Logging | https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
ref: NIST Incident response | https://csrc.nist.gov/pubs/sp/800/61/r3/final
seq: A API server; B Collector database; C Analyst user
A>B event :: The service records the policy decision.
B# delay :: Delivery is delayed by buffering.
B>C indexed :: The analyst compares both timestamps.
lab: Collector delay
IDs   event  arrival UTC
A R8  10:01  10:07
B R9  10:02  10:03
C R8  10:04  10:05
? Which row arrived last? | A | Use arrival time. | A arrived at 10:07 despite occurring first.
? What is A’s delay in minutes? | 6 | Subtract 10:01 from 10:07. | The collector lagged by six minutes.

== secmail | 10 | Phishing and email identity
what: A phishing message tries to influence a person into a harmful action. Distinguish message authenticity from the legitimacy of its request.
know: SPF checks sending infrastructure against an envelope domain. DKIM verifies a domain signature over selected message content. DMARC considers whether a passing domain aligns with the visible From domain.
part: Read trusted results
Use the trusted receiving system’s authentication result. One aligned passing mechanism can satisfy DMARC. An unrelated domain’s success cannot establish the claimed identity. Even authenticated mail may come from a compromised sender.
part: A worked example
A payment change request passes domain checks. Use an independently maintained contact to confirm the instruction, keep the change pending and preserve the original through the approved reporting channel.
ai: A recognizable display name is weak evidence of origin.
do: Write a triage decision covering identity, requested action and independent verification.
q: Can DMARC pass when SPF fails?
a: Yes, if a passing DKIM signature aligns with the visible sender domain.
got: You can explain why email authentication and payment approval are separate.
ref: SPF specification | https://www.rfc-editor.org/rfc/rfc7208.html
ref: DMARC specification | https://www.rfc-editor.org/rfc/rfc9989.html
seq: A Sender mail; B Gateway shield; C Reviewer user
A>B message :: The receiver evaluates sender evidence.
B>C aligned :: One passing identity aligns.
C# confirm :: A payment instruction still needs independent confirmation.
lab: Authentication summary
For this case use exact alignment
Visible From = wallet.test
SPF pass for relay.test
DKIM pass for wallet.test
? Which mechanism supplies alignment? | DKIM | Compare each passing domain with From. | Only the signature domain matches.
? Does this simplified DMARC check pass? Enter yes or no. | yes | One aligned pass suffices. | The result authenticates a domain relationship only.

== secrules | 10 | Detection engineering
what: A detection rule turns observations into leads. Each lead costs investigation time, and some harmful events produce no alert.
know: A true positive is a correctly flagged incident. A false positive is benign activity flagged. A false negative is an incident missed.
part: Measure the tradeoff
Precision is true positives divided by all alerts. Recall is true positives divided by all known incidents. Use labeled exercises, keep a separate evaluation sample and inspect important misses by severity.
part: A worked example
A rule finds eight of ten incidents and also flags twelve normal events. Precision is 8 divided by 20, or 40 percent. Recall is 8 divided by 10, or 80 percent.
ai: A quiet rule can still miss most incidents. Unknown real-world incidents make field recall difficult to estimate.
do: Compute both metrics and choose a change to review. State which failure would make you undo that change.
q: What happens if a rule never fires?
a: It misses every labeled incident. Precision is undefined when there are no alerts.
got: You can explain the workload and blind spots of a rule.
ref: OWASP Logging | https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
ref: MITRE ATT&CK knowledge base | https://attack.mitre.org/
seq: A Events database; B Rule gauge; C Analyst user
A>B labeled set :: Test data contains both normal and harmful cases.
B>C alerts :: The analyst checks each alert.
C>A misses :: Review unflagged incidents as well.
lab: Labeled exercise
Correct alerts 12
Benign alerts 8
Missed incidents 4
Enter percentages as whole numbers
? Precision percentage? | 60 | Divide 12 by total alerts. | 12 of 20 alerts were correct.
? Recall percentage? | 75 | Divide 12 by all known incidents. | 12 of 16 incidents were detected.

== sechunt | 10 | Threat hunting and forensics
what: Threat hunting starts with a specific hypothesis about behavior. Digital forensics preserves and interprets evidence so others can repeat the reasoning.
know: A chain of custody records who collected an item, its source, timing, transfers and handling.
part: Build a defensible timeline
Work from approved copies. Preserve originals, record integrity checks and normalize time zones. Compare independent sources using stable identifiers. Account for clock drift and alternative explanations.
part: A worked example
A document viewer appears before a network alert on one host. A separate signed maintenance record shows an approved update on another host. Matching times alone cannot join them.
ai: A hash can establish that a copy matches a reference. It cannot establish whether the source recorded the truth.
do: Write one hypothesis, its strongest alternative and the evidence that would separate them.
q: Why keep the original timestamps after converting to UTC?
a: A reviewer needs to reproduce the conversion and correct any mistaken offset.
got: You can identify a valid join and describe what remains uncertain.
ref: NIST Forensic techniques | https://csrc.nist.gov/pubs/sp/800/86/final
ref: MITRE ATT&CK knowledge base | https://attack.mitre.org/
seq: A Host monitor; B Evidence hard-drive; C Analyst user
A>B preserve :: The collector records host identity and time.
B>C copy :: The analyst uses an approved copy.
C# correlate :: Time and identity must both fit.
lab: Timeline puzzle
A host Q job 8  11:00 UTC+2
B host Z job 8  09:01 UTC
C host Q job 8  09:02 UTC
? What is A in UTC? Use HH:MM. | 09:00 | Subtract two hours. | 11:00 at UTC+2 is 09:00 UTC.
? Which later row shares host and job? | C | Match both identifiers. | B is from another machine.

== seccontain | 10 | Containment and ransomware
what: Ransomware can deny access to data and may accompany disclosure. Response must address ongoing harm, evidence, recovery and communication.
know: Containment limits spread. Eradication removes the cause. Recovery returns validated services under monitoring.
part: Coordinate the response
Use the incident owner’s procedures. Isolate affected resources where authorized, preserve relevant evidence and protect known-good backups. Investigate the original failure and potential exposure. Restore in a clean environment and verify integrity before reopening.
part: A worked example
A restored billing service responds to requests but its latest journal differs from the settlement record. Keep sensitive operations restricted while reconciliation proceeds.
ai: A readable backup proves little until a controlled restore succeeds.
do: Write a containment decision with owner, impact, rollback and reopening criteria.
q: Does restoring files resolve a possible privacy incident?
a: No. Investigate possible disclosure and involve the designated response and privacy owners.
got: You can state when it is safe to restore normal operations.
ref: NIST Incident response | https://csrc.nist.gov/pubs/sp/800/61/r3/final
ref: NIST Contingency planning | https://csrc.nist.gov/pubs/sp/800/34/r1/final
seq: A Host monitor; B Response shield; C Recovery hard-drive
A>B alert :: Unexpected file changes trigger review.
B>C restore copy :: The team tests a protected backup in isolation.
C!B mismatch :: Reopening waits for reconciliation.
lab: Recovery board
Require clean, balanced and monitored
A yes yes yes
B no  yes yes
C yes no  yes
D yes yes no
? Which candidate meets all gates? | A | Every column must be yes. | A alone satisfies the reopening rule.
? Which row needs reconciliation? | C | Inspect the balance column. | C lacks agreement with the journal.
> A | A · Validated restore | allow
> B | B · Unclean | block
> C | C · Unbalanced | block
> D | D · Unmonitored | block
+ Require clean environment | B
+ Require journal agreement | C
+ Require monitoring | D
+ Keep all service offline | A,B,C,D
