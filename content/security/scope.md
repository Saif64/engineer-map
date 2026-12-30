== secscope | 1 | Permission before testing
what: You get a ticket asking you to review a wallet receipt. How far may you go? An ethical assessment starts with a written decision by someone who can authorize it. Your first skill is knowing when to stop.
know: All the people, events and systems in this course are fictional. Follow the trace above, then check your answers in the lab. A hint explains where to look. After a miss you can open the reasoning. Solving every check saves room completion in this browser.
part: Write a test agreement
**Scope** names the exact assets and data you may examine. **Rules of engagement** add allowed methods, a start and end, a named contact, limits and stop conditions. A colleague’s suggestion, a company login or ownership of a phone gives no permission to test the services it reaches.
Separate observation from action. If the exercise unexpectedly reveals private information, stop, protect the minimum necessary evidence and contact the designated owner. Avoid copying the data or expanding the review to establish scale.
part: A worked example
A signed exercise permits reviewing two synthetic receipts on a training screen. A link points to a payment partner. Even if the button is visible, the partner needs its own authorization. Record the screen, the time and the reason you paused, omitting personal details. Resume only once the owner clears the issue in writing.
ai: An assistant may turn “review the feature” into permission for every connected service. Require a named asset and method for each proposed action.
do: Write a five-line agreement for these rooms. Name the supplied data, allowed actions, prohibited actions, stop condition and contact role. Only use the simulator.
q: Can a deadline extend the approved window?
a: No. Pause at the end of the window. A new window requires explicit authorization from an appropriate owner.
got: You can decline an unsafe request and propose a smaller, permitted exercise.
ref: NIST technical assessment guide | https://csrc.nist.gov/pubs/sp/800/115/final
ref: OWASP Vulnerability Disclosure | https://cheatsheetseries.owasp.org/cheatsheets/Vulnerability_Disclosure_Cheat_Sheet.html
seq: A Reviewer user; B Owner shield; C Partner server
A>B request scope :: The reviewer asks to inspect two simulated receipts.
B>A approved :: The owner permits offline review of the supplied records.
A# link appears :: A link refers to a different organization.
A>B stop and ask :: The reviewer records the boundary without contacting the partner.
lab: The scope ticket
T7   wallet mock · read only
Data  training records only
End   15:00 · stop on private data
A  14:10  mock     training  read
B  14:15  partner  training  read
C  14:20  mock     private   read
D  15:10  mock     training  read
? Which row is permitted? Enter its letter. | A | Match the asset, action, data and window. | Only A meets every condition. Each row is a separate proposed action.
? Which row triggers the data stop rule? | C | Look at the data column. | C would expose private data. Pause and contact the exercise owner.
> A | Read training receipt | allow
> B | Follow partner link | block
> C | Private data appears | block
> D | Window closed | block
+ Require approved asset | B
+ Stop all reading | A,B,C,D
+ Require training data | C
+ Enforce time window | D

== secassets | 1 | What could go wrong?
what: A wallet can fail even if nobody steals a password. Identify what people rely on and what would happen if that property disappeared.
know: An **asset** can be data, an action or an ability. A balance is data. Being able to pay a shop when the network is busy is an ability. Both deserve protection.
part: Distinguish three kinds of harm
**Confidentiality** limits who learns information. **Integrity** keeps information and actions correct. **Availability** keeps authorized work possible when needed. Classify the first harm you can demonstrate, then list secondary effects separately.
A threat is something that could cause harm. A weakness lets it happen. A control reduces the likelihood or impact. Risk depends on the consequences and how plausible the chain is. A broken screen and an incorrect debit can look identical to a customer.
part: A worked example
The receipt page shows a balance from yesterday. If the ledger is correct, the display has an integrity problem. A reconciliation compares independent records and could confirm that money stayed put. If everyone sees a blank page during the check, that also affects availability.
ai: A dramatic label like “funds stolen” needs evidence of a posted transfer. A screenshot only demonstrates what a screen displayed.
do: Make a register with one row per observed harm. Record the affected person, the property, the evidence and one control that would reduce harm.
q: Does encrypting stored receipts fix duplicate postings?
a: Encryption can protect stored information. A duplicate created by authorized software still needs a one-operation rule and a ledger check.
got: You can distinguish a display failure from a confirmed financial loss.
ref: NIST Cybersecurity Framework | https://www.nist.gov/cyberframework
ref: NIST Risk assessment | https://csrc.nist.gov/pubs/sp/800/30/r1/final
seq: A App smartphone; B Ledger database; C Reviewer user
A>B request balance :: The customer asks for the current balance.
B>A 120 units :: The ledger returns its current value.
A#! cached 90 :: The screen substitutes an older value.
C>B verify journal :: The reviewer separates a display fault from a posting error.
lab: Three support tickets
C = confidentiality
I = integrity
A = availability
01  Wrong customer sees a receipt
02  Two debits for one approval
03  All balance reads time out
? Which property fails first in ticket 02? Use one letter. | I | Count approved actions against ledger entries. | The recorded effect differs from the approved effect.
? Which ticket demonstrates a disclosure? Use two digits. | 01 | Which observation names an unauthorized reader? | A different customer saw a private receipt.

== secmodel | 1 | Draw a threat model
what: A threat model is a drawing with questions attached. Choose one valuable action, draw how it works and identify where a claim needs independent proof.
know: A Flutter form can estimate a fee and show a recipient. An API is the interface through which the app asks a service to act. The service must establish its own facts before making a durable change.
part: Follow the trust boundary
A **trust boundary** is a place where control or assumptions change. Label each arrow with the sender, the data and who can verify it. For each claim ask what happens if it is wrong, missing, repeated or late.
Use STRIDE as prompts. Spoofing concerns identity, tampering concerns changes, repudiation concerns disputes, disclosure concerns secrecy, denial of service concerns capacity and elevation of privilege concerns extra power. Choose controls that match the harm.
part: A worked example
A phone supplies a fee of 2. The authorized tariff says 5. The service should calculate the charge from trusted information, present the changed total for fresh approval and refuse to post the old quote silently. A protected log can resolve later disputes.
ai: A diagram that labels every internal arrow trusted misses partner messages and background workers that still handle outside claims.
do: Draw phone, service, tariff and journal. Mark who can vouch for each value. Add one test that refuses a stale quote and one that accepts a current quote.
q: Why protect the journal if the screen already checks the fee?
a: The journal records a financial effect. A screen can guide the user but only the service can enforce the tariff consistently across all clients.
got: You can turn a vague concern into a check at a named boundary.
ref: OWASP threat modeling | https://owasp.org/www-community/Threat_Modeling
ref: OWASP application verification standard | https://asvs.owasp.org/
seq: A Phone smartphone; B Service server; C Tariff database
A>B quote 2 :: The client supplies an old estimate.
B>C verify :: The service asks the current price authority.
C>B fee 5 :: The quote and current tariff differ.
B!A reconfirm :: No journal entry is written until approval matches.
lab: Authority inventory
P  phone   proposes total 42
S  service checks approval
T  tariff  base 40 + fee 5
J  journal stores final total
? Which component owns the fee rule? Use its letter. | T | Find the source of the charge, not the party presenting it. | The tariff is the independent source for this model.
? What total needs new approval? Enter a number. | 45 | Add base and current fee. | The earlier approval for 42 cannot cover 45.

== secevidence | 1 | Evidence and adversary thinking
what: A red team models an adversary’s objective under agreed rules. A blue team detects and responds. In a purple-team exercise the two compare notes and improve a control together.
know: Work backwards from harm. A private export could be exposed if an identity has excessive access, the service accepts a request and private records are delivered. Each link needs separate evidence.
part: Build a falsifiable hypothesis
An **indicator** is an observable clue. A **hypothesis** explains the clues and predicts another observation. State a competing benign explanation and identify a record that could distinguish them. MITRE ATT&CK groups observed behaviors by goal and technique. A label alone cannot identify an actor.
Compare a permitted baseline with a denied case using synthetic fixtures. A client success message may describe a queued job. Check the authoritative record of completion before claiming impact.
part: A worked example
Support saw “export ready” at 09:01. The queue accepted job J2, but the worker later denied access and wrote no file. The UI misled support. Retain that finding while withdrawing the claim of confirmed exposure.
ai: A cluster of failures can reflect a release regression. Keep the observed facts separate from intent and attribution.
do: Write three columns for observed, inferred and missing. Place each record from this lab, then state which single record would reverse your conclusion.
q: Does a blocked export prove the entire system is safe?
a: It proves one observed path refused one operation. Other roles, cached files and delivery paths need their own evidence.
got: You can explain what would disprove your favorite explanation.
ref: MITRE ATT&CK knowledge base | https://attack.mitre.org/
ref: NIST technical assessment guide | https://csrc.nist.gov/pubs/sp/800/115/final
seq: A Screen monitor; B Queue list-ordered; C Worker server
A>B export :: The client asks for a file.
B>A accepted :: A job number means work is pending.
B>C check J2 :: The worker evaluates permission again.
C#! denied :: The job ends with no output object.
lab: Reconstruct the job
09:01  J2  accepted
09:02  J1  delivered  rows=80
09:03  J2  denied     rows=0
09:04  J3  accepted
? Which job has confirmed delivery? | J1 | Follow each job identifier separately. | Only the delivery event shows transfer of rows.
? Which job has an unknown final state? | J3 | Find the job without a terminal event. | Acceptance alone cannot establish delivery or refusal.

== sectriage | 1 | Prioritize a finding
what: Triage is the decision about what needs attention first. A technically severe issue in an isolated exercise may have lower immediate business risk than a small error affecting every customer.
know: A severity score such as CVSS describes technical characteristics. To decide urgency add reachability, evidence of actual harm, existing defenses, the affected population and the cost of delay.
part: Separate impact from confidence
Write the strongest claim supported by evidence. Rate your confidence separately. Confirmed harm may require immediate escalation while root cause is still uncertain. A high-impact suspicion deserves urgent validation through the owner, even before confirmation.
Assign a containment owner, a durable fix owner, a deadline agreed with them and a retest condition. Record who accepts any risk that remains. Never increase the evidence footprint merely to make a report persuasive.
part: A worked example
One synthetic receipt went to the wrong test account. You know one case occurred. You do not know how many other records are reachable. Recommend restricting the affected view until an owner verifies isolation, then recheck both correct and incorrect ownership.
ai: Counting all registered users as confirmed victims converts a possible upper bound into a claim you cannot defend.
do: Produce a one-page scope and decision log. For the top case include the harm, uncertainty, proposed containment and a measurable retest.
q: When would a lower score deserve an earlier response?
a: When current exposure, credible harm or lack of compensating controls makes delay more damaging. Document the comparison and revisit it as facts change.
got: You can justify priority without exaggerating the observation.
ref: NIST Risk assessment | https://csrc.nist.gov/pubs/sp/800/30/r1/final
ref: FIRST scoring specification | https://www.first.org/cvss/v4.0/specification-document
seq: A Analyst user; B Owner shield; C Queue list-ordered
A>B one exposure :: One record crossed an account boundary.
B>C restrict view :: The owner limits further exposure.
A>B one known :: The analyst separates confirmed from possible scope.
B>C retest :: Closure depends on positive and negative controls.
lab: Choose the first response
Priority rule for this exercise
1 current exposure
2 reachable risk
3 isolated fixture
R1  isolated sample    score 9
R2  current exposure   score 6
R3  reachable risk     score 8
R2  observed=2  population=700
? Which case goes first under this rule? | R2 | Read priority before technical score. | R2 has evidence of ongoing exposure.
? How many R2 records can you claim were observed? | 2 | Separate the sample from the population. | 700 is a population count, not a verified count of affected records.
