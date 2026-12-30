== seccase | 12 | Case file W17: the complaint
what: A fictional customer reports seeing a stranger’s receipt after a wallet update. You own the review of case W17. Work only from these five rooms of supplied records.
know: The incident owner authorizes offline analysis of synthetic events and policy simulations. Stop and report any unexpected real data. Do not contact users or external systems.
part: Turn a claim into questions
Start a case note with scope, owner, timestamps and the original claim. Separate a wrong display from a server delivery and both from a wrong debit. Consider a stale client cache and an incorrect server authorization decision as competing explanations.
part: A worked example
The complaint concerns a receipt image. If only the display is incorrect, a service delivery record might still show the right owner. If a server delivered another owner’s document, the delivery log and owner table should disagree.
ai: A support statement is valuable evidence of symptoms but cannot by itself establish the cause.
do: Write the case heading, allowed evidence, two competing explanations and the record that would distinguish them. Carry these notes through room 60.
q: What is the smallest useful next artifact?
a: A sanitized delivery decision with a request reference that can be compared to the owner record.
got: You can turn a complaint into a bounded investigation.
ref: NIST Incident response | https://csrc.nist.gov/pubs/sp/800/61/r3/final
ref: NIST technical assessment guide | https://csrc.nist.gov/pubs/sp/800/115/final
seq: A Support users; B Analyst search; C Owner shield
A>B W17 :: Support reports an unexpected receipt.
B>C confirm scope :: The analyst asks for the evidence boundary.
C>B offline only :: The exercise is limited to synthetic records.
lab: W17 · Intake
A sanitized event file approved
B real inbox excluded
C ledger summary approved
Claim: wrong receipt, debit unknown
? Which file can establish delivery? Use a letter. | A | Look for a record of service activity. | The event file can distinguish delivery from a display-only problem.
? Which file is outside this exercise? | B | Read the scope beside each source. | The real inbox is explicitly excluded.

== secjoin | 12 | Reconstruct the timeline
what: The W17 evidence pack contains a session record, object owners and service decisions. Join the smallest set of records that can confirm or refute the report.
know: A join combines records sharing a stable identifier. Account IDs, document IDs and request IDs answer different questions.
part: Test competing explanations
Match session to caller, document to owner and request to final delivery. Exclude blocked attempts from the delivery count. Use the journal separately to assess payment effects. Record any missing intervals.
part: A worked example
If an event says “sent” for caller A and the authoritative record belongs to B, the service crossed the boundary unless delegation applied. The supplied exercise has no delegation. A stale display alone cannot explain the delivery event.
ai: A nearby event from a different session may belong to another customer.
do: Write one sentence stating the verified impact, one describing the remaining uncertainty and one rejecting a weaker explanation.
q: Can you claim that only one customer was affected worldwide?
a: No. The supplied extract establishes only what occurred in this sample.
got: You can defend a conclusion with exact event references.
ref: NIST Forensic techniques | https://csrc.nist.gov/pubs/sp/800/86/final
ref: OWASP Logging | https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
seq: A Session key; B Delivery server; C Owner database
A>B identity :: The session establishes the caller.
B>C owner lookup :: The analyst joins the document record.
C!B mismatch :: A sent document belongs to another customer.
lab: W17 · Evidence extract
Caller S4 = Ana · no delegates
Owners R1 Ana · R2 Bo
E1 S4 R1 sent
E2 S4 R2 sent
E3 S4 R2 denied
Ledger changes in extract = 0
? Which event confirms cross-account delivery? | E2 | Only count successful delivery to a different owner. | S4 belongs to Ana while R2 belongs to Bo.
? How many ledger changes does this extract confirm? | 0 | Use the independent journal summary. | Disclosure is confirmed. A money movement is not.

== seccause | 12 | Find the failed decision
what: W17 has one confirmed cross-account disclosure. Compare decision records from the old and new releases to identify the missing control.
know: A regression is a previously satisfied requirement that stops holding after a change.
part: Compare one variable at a time
Use matched fixtures with the same caller and document. Compare the release, policy decision and delivery result. A role check alone establishes permission to use the receipt feature. The owner check determines which receipt is permitted.
part: A worked example
The earlier release required an active session and an owner match. The revised service checked only the session. An authorized owner works in both. Only the cross-owner fixture distinguishes those rules.
ai: A failure introduced near a release is not automatically caused by it. Compare the actual decisions.
do: Write the failing invariant in one sentence. Specify the service-side correction and the permitted behavior that must remain intact.
q: Would changing receipt identifiers close this defect?
a: No. The authorization decision would remain incomplete.
got: You can demonstrate why a positive smoke test missed the regression.
ref: OWASP Authorization | https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
ref: OWASP Authorization Testing Automation | https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Testing_Automation_Cheat_Sheet.html
seq: A Caller user; B Policy shield; C Receipt file-text
A>B active :: A valid session reaches the new handler.
B>C sent :: The record leaves without an owner decision.
B#! missing check :: The trace identifies a missing relationship check.
lab: W17 · Matched fixtures
All sessions active
     owner  other  owner check
V6   sent   deny   yes
V7   sent   sent   no
? Which release introduced the observed regression? | V7 | Compare the other-owner column. | V7 changed the result for another owner.
? Which fixture would catch it? Enter owner or other. | other | Find the column that changes. | Positive owner cases succeed on both releases.

== secretest | 12 | Verify containment and repair
what: The incident owner restricts receipt delivery while a service fix is reviewed. You need evidence for safe reopening.
know: Containment reduces immediate harm. Remediation changes the underlying decision. A retest verifies the corrected outcome.
part: Test the allowed path too
Check active owners, unrelated users, expired sessions and missing ownership. Inspect delivery evidence as well as status. A denial with private content still fails. Verify caches, exports and background delivery separately before broadening the claim.
part: A worked example
A draft fix refuses non-owners but also prevents owners from reading receipts. Confidentiality improves while availability regresses. Refine the rule and repeat the positive case.
ai: Passing three of four mandatory tests does not satisfy a four-condition release gate.
do: Write a regression table with expected decision, observed decision, bytes disclosed and owner. Attach the simulator results to your notes.
q: Why inspect the body even when status indicates denial?
a: A faulty error handler may attach private fields despite the status.
got: You can decide whether the candidate deserves release.
ref: NIST Incident response | https://csrc.nist.gov/pubs/sp/800/61/r3/final
ref: OWASP Authorization Testing Automation | https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Testing_Automation_Cheat_Sheet.html
seq: A Reviewer user; B Policy shield; C Delivery server
A>B mixed cases :: The test set includes legitimate work.
B>C enforce :: Session and ownership must both hold.
C>A verify :: The reviewer inspects actual output.
lab: W17 · Candidate V8
Require active session and owner
ID  active owner result private bytes
A   yes    yes   sent   120
B   yes    no    deny     0
C   no     yes   sent   120
D   yes    ?     deny     0
? Which fixture still fails? | C | Both conditions must pass. | The inactive session obtained a private document.
? How many private bytes did that denial case wrongly receive? | 120 | Read C’s last field. | A correct denial must return zero private bytes.
> A | A · Active owner | allow
> B | B · Wrong owner | block
> C | C · Inactive session | block
> D | D · Missing owner | block
+ Require active session | C
+ Require proven ownership | B,D
+ Disable receipt delivery | A,B,C,D

== secreport | 12 | Deliver a security review
what: Close W17 with a report another engineer can act on. Share through the approved private route. Use fictional evidence in a portfolio.
know: The best report says what failed, who was affected, what remains unknown, what changed and how to verify the result.
part: Write the handoff
Use this template in your own notes.
1. **Title and scope** Name the component, reviewed builds and source of permission.
2. **Expected and observed** State the invariant and cite the smallest redacted event set.
3. **Impact and limits** Separate observed harm, plausible risk and unsupported claims.
4. **Response** Record containment, durable change, owner and rollback condition.
5. **Retest** List each fixture, actual result, linked evidence and residual gaps.
6. **Briefing** Explain the decision in plain language, demonstrate one failed check and show how the repaired version behaves.
part: A worked example
“Receipt delivery in V7 returned Bo’s document to Ana in event E2. No debit appears in this extract. V8 still served an expired session. V9 passes the four supplied checks. Review alternate delivery paths before expanding the release.” This wording ties each claim to its evidence.
ai: Do not publish real identifiers, internal diagrams or production records to promote your work.
do: Score one point for each of the six sections backed by evidence. Rework every missing section. Give a private demonstration and invite a reviewer to challenge the scope.
q: What is the strongest defensible closing statement?
a: The V9 policy passed the defined fixtures for this delivery path. Wider exposure and untested paths remain open questions for the incident owner.
got: You have a reusable review, a regression test and a clear statement of what is still unknown.
ref: OWASP Vulnerability Disclosure | https://cheatsheetseries.owasp.org/cheatsheets/Vulnerability_Disclosure_Cheat_Sheet.html
ref: NIST Incident response | https://csrc.nist.gov/pubs/sp/800/61/r3/final
seq: A Analyst user; B Owner shield; C Team users
A>B finding :: The private report cites the incident evidence.
B>A retest :: The owner supplies a corrected build.
A>C lesson :: A synthetic example teaches the team without exposing records.
lab: W17 · Release review
V7 cross-owner delivery E2
V8 expired session failure C
V9 four of four fixtures pass
Alternate exports = untested
Release rule: reviewed path only
? Which build passed the defined suite? | V9 | Find the build with four passes. | V9 meets the stated fixture requirement.
? Which path still needs verification? Enter one word. | exports | Look for untested scope. | The evidence does not establish export behavior.
> A | Scoped V9 conclusion | allow
> B | All paths secure | block
> C | Production details in public notes | block
> D | Synthetic teaching example | allow
+ Limit claims to tested scope | B
+ Remove production details | C
+ Suppress all learning notes | A,B,C,D
