== secintent | 8 | What did the user approve?
what: A login establishes identity. Transfer approval should cover a specific instruction, including payee, amount, currency and relevant fees.
know: An approval that survives a meaningful change can authorize something the person never saw.
part: Bind intent to execution
Build the confirmation from authoritative terms. Bind the approval to that operation and version, expire it, and consume it once. Compare the final instruction immediately before committing. Any material change needs fresh review.
part: A worked example
A person approves 80 units to Kai with a fee of 2. A later instruction still totals 82 but names Lee. A total-only comparison misses the changed recipient.
ai: A familiar display name can hide different underlying recipients.
do: Draft the confirmation screen. Identify every field that invalidates an earlier approval.
q: Should a corrected fee keep the old approval?
a: Obtain fresh consent when the actual charge or approved terms change.
got: You can explain why matching totals alone are insufficient.
ref: OWASP Transaction Authorization | https://cheatsheetseries.owasp.org/cheatsheets/Transaction_Authorization_Cheat_Sheet.html
ref: OWASP API security risks | https://owasp.org/API-Security/editions/2023/en/0x11-t10/
seq: A User user; B Service server; C Ledger database
A>B approve :: The user confirms the terms.
B# compare :: The payee now differs.
B!C refuse :: No entry is posted under old consent.
lab: Approval versions
Approved Kai 80 BDT fee 2
A Kai 80 BDT fee 2
B Lee 80 BDT fee 2
C Kai 80 BDT fee 3
? Which version matches exactly? | A | Compare every field. | Only A matches all approved terms.
? Which changed version preserves the total? | B | Compare amount plus fee. | B has the same cost but a different recipient.

== secidem | 8 | Retries and idempotency
what: A network timeout leaves the outcome uncertain. Idempotency lets a repeated instruction return the earlier result without another financial effect.
know: An operation key identifies one intent within a defined caller and operation scope.
part: Keep a durable decision
Associate the key with the authenticated actor, canonical request and outcome. Reserve the operation atomically. Handle pending attempts explicitly. A changed payload under the same key is a conflict. Reconcile unknown outcomes before creating new operations.
part: A worked example
Payment P9 posts once, then the response disappears. A retry with the same terms retrieves P9’s result. The journal still contains one transfer.
ai: A disabled button cannot protect against a retry after restart.
do: Draw pending, posted and refused outcomes. Identify when another attempt can safely reuse the stored result.
q: Can a fresh key guarantee a timed-out operation never posted?
a: No. A new key describes a new operation. Resolve the original outcome first.
got: You can count effects separately from attempts.
ref: Stripe idempotent requests | https://docs.stripe.com/api/idempotent_requests
ref: OWASP Transaction Authorization | https://cheatsheetseries.owasp.org/cheatsheets/Transaction_Authorization_Cheat_Sheet.html
seq: A Phone smartphone; B API server; C Journal database
A>B P9 :: One instruction arrives.
B>C post :: The journal records one effect.
B~A lost :: The result fails to reach the phone.
A>B P9 again :: The stored result is reused.
lab: Attempt log
Same actor and currency
A K4 30 posted
B K4 30 retry
C K4 40 retry
? Which attempt can reuse A’s result? | B | Match both the key and the terms. | B represents the same intention.
? How many total postings should exist? | 1 | A retry is not a new payment. | C conflicts and B repeats A.

== secrace | 8 | Concurrent spending
what: A race condition occurs when correctness depends on the timing of concurrent work.
know: An invariant is a condition that must always hold. Here the available balance must never become negative.
part: Make the decision atomic
Two independent operations can each pass a stale balance check. Enforce the condition and update as one database decision or protect the whole invariant with appropriate transactions. Handle conflicts and retries explicitly.
part: A worked example
Two purchases of 70 see a balance of 100. Both appear affordable alone. If the service commits one first, only 30 remains. The next must fail or take a different approved path.
ai: Idempotency handles duplicate intent. Two distinct purchases still compete for funds.
do: Draw both possible winning orders. Assert the final balance and count of successful purchases in each.
q: Why can a final positive balance still hide a bug?
a: A lost update can overwrite a debit. Reconcile the journal as well as the balance.
got: You can separate duplicate handling from concurrent resource protection.
ref: PostgreSQL isolation | https://www.postgresql.org/docs/current/transaction-iso.html
ref: OWASP Transaction Authorization | https://cheatsheetseries.owasp.org/cheatsheets/Transaction_Authorization_Cheat_Sheet.html
seq: A Order_A file-text; B Balance database; C Order_B file-text
A>B reserve 70 :: The first transaction wins.
B# 30 left :: The balance update is durable.
C!B 70 refused :: The current balance cannot cover another purchase.
lab: Balance replay
Initial 120 · no credit allowed
A 75 committed first
B 60 pending
? What balance remains after A? | 45 | Subtract the first debit. | 120 minus 75 leaves 45.
? How many more units would B need? | 15 | Compare 60 against 45. | B exceeds the remaining balance by 15.

== secledger | 8 | Webhooks and reconciliation
what: A webhook is an event delivered by another service. It may arrive more than once or out of order.
know: Reconciliation compares independent records to locate missing, duplicated or inconsistent effects.
part: Verify and record
Verify sender authenticity with the provider’s supported library and required message format. Match the operation and terms, enforce permitted state transitions and record processed event identities durably. A balanced journal has equal total debits and credits per currency.
part: A worked example
One provider event arrives twice. Both notices name P4. The journal shows a debit and matching credit of 40 once. Duplicate delivery occurred without duplicate posting.
ai: A balanced journal can still contain the same balanced transfer twice.
do: Match provider operations to journal pairs, then list unexplained differences for owner review.
q: Can a later notification automatically replace a final state?
a: Check the permitted transition and authoritative state. Delivery order can differ from event order.
got: You can distinguish a delivery anomaly from a money movement.
ref: Stripe webhook handling | https://docs.stripe.com/webhooks
ref: Stripe idempotent requests | https://docs.stripe.com/api/idempotent_requests
seq: A Partner globe; B Handler server; C Ledger database
A>B E7 :: The handler verifies the event.
B>C post P4 :: One balanced pair is recorded.
A>B E7 again :: The duplicate is recognized before posting.
lab: Settlement comparison
Provider P4 40 · P8 25
Journal P4 debit 40 credit 40
Journal P8 debit 25 credit 25
Journal P8 debit 25 credit 25
? Which payment appears twice? | P8 | Count pairs by operation. | P8 has two balanced pairs.
? What is the excess debit amount? | 25 | Count only the repeated pair. | One extra debit of 25 was recorded.

== secfraud | 8 | Scams and fraud decisions
what: In an authorized payment scam, a genuine customer may act under deception. A technically valid login can coexist with a harmful outcome.
know: A risk signal changes confidence. A confirmed policy violation can justify a hard refusal.
part: Choose proportionate friction
Use relevant context such as changed recovery details and a new payee. Provide a clear recipient preview and an independent route to help. Use a reviewed escalation policy and measure unnecessary interruptions alongside prevented harm.
part: A worked example
In this example, new recovery and a new payee together require review. An ordinary repeat payment stays available. A changed approval is refused regardless of risk score.
ai: Flagging every new customer can exclude legitimate people and flood reviewers.
do: Write a short customer warning without blame or a request for secrets. Record two costs of a false alarm.
q: Does an additional confirmation guarantee the customer is safe?
a: A deceived customer may confirm again. Clear context and trusted help still matter.
got: You can match an intervention to the evidence.
ref: OWASP Transaction Authorization | https://cheatsheetseries.owasp.org/cheatsheets/Transaction_Authorization_Cheat_Sheet.html
ref: OWASP Multifactor Authentication | https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html
seq: A Customer user; B Risk shield; C Review users
A>B payment :: The user has authenticated.
B# context :: A new contact and new payee coincide.
B>C hold :: The review path interrupts immediate execution.
lab: Decision table
Hold if both signals are present
Refuse if terms changed
ID recovery payee changed
A  old old no
B  new new no
C  old new yes
D  old new no
? Which row requires a risk hold? | B | Look for two new signals. | B has both context changes.
? Which row requires refusal for changed terms? | C | Read the last column. | The earlier authorization no longer covers C.
> A | A · Regular | allow
> B | B · Review before release | block
> C | C · Changed terms | block
> D | D · New payee only | allow
+ Hold two-signal cases | B
+ Hold every new payee | B,C,D
+ Reject changed terms | C
