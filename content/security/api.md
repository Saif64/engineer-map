== secobjects | 6 | Object-level authorization
what: Broken object-level authorization (BOLA) occurs when a service fails to check the caller’s right to a particular record.
know: The server should derive the caller from a verified session and compare the requested action to the relationship recorded in trusted storage.
part: Evaluate the relationship
Write the rule as subject, action, object and context. Deny missing relationships by default. Apply the same rule to list views, exports, caches and background jobs. Where possible scope the storage lookup to the authorized records.
part: A worked example
Customer Jo owns R7. A synthetic evaluator returns allow for Jo reading R7 and deny for Mo reading R7. If a permitted delegate exists, include its explicit scope and expiry.
ai: Hard-to-guess identifiers do not grant permission.
do: Write a two-customer matrix and one test for an expired delegation.
q: Why test both a list and an export?
a: Different handlers may implement the same access rule inconsistently.
got: You can distinguish login from a record-specific permission.
ref: OWASP API security risks | https://owasp.org/API-Security/editions/2023/en/0x11-t10/
ref: OWASP Authorization | https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
seq: A Reader user; B Policy shield; C Store database
A>B read R7 :: The reader has a valid session.
B>C owner? :: The policy checks the trusted relationship.
B!A refused :: The relationship is absent.
lab: Ownership matrix
Owners R1=Ada R2=Bo · no delegates
X Ada R1 allow
Y Bo  R1 allow
Z Bo  R2 allow
? Which decision violates ownership? | Y | Compare each reader to the owner. | Bo has no relationship to R1.
? How many reads should succeed? | 2 | Count matching relationships. | X and Z are intended reads.

== secfields | 6 | Roles, functions and fields
what: Permissions apply at several levels. A role may view a record without approving it or seeing every property.
know: Broken function authorization grants an operation. Broken property authorization exposes or changes a field outside the caller’s rights.
part: Constrain both directions
Define permitted input fields for each operation and build an explicit response shape for each audience. Server-owned values such as risk decisions stay under server control. Enforce the action again at the service boundary.
part: A worked example
Support can see receipt status. Finance can approve refunds. A support response containing a private risk note is a disclosure even if the approval endpoint is protected.
ai: Hiding an admin button does not enforce a server role.
do: Write the minimal support response and a denied operation. Check both directions of data flow.
q: Can an authorized editor update every stored property?
a: No. Only fields explicitly approved for that operation should change.
got: You can explain why field filtering and operation checks coexist.
ref: OWASP API security risks | https://owasp.org/API-Security/editions/2023/en/0x11-t10/
ref: OWASP Authorization Testing Automation | https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Testing_Automation_Cheat_Sheet.html
seq: A Support users; B API server; C Record file-text
A>B status :: The role permits a status view.
B>C read :: The record contains additional private fields.
B>A projection :: Only the permitted status is returned.
lab: Role review
Support = read status only
A read status    allowed
B approve refund allowed
C read risk note allowed
? Which row violates the operation rule? | B | Look for the approval action. | Support has no approval right.
? Which read exposes an extra property? | C | Find the private field. | The risk note exceeds the response contract.

== secbudget | 6 | Resource abuse and limits
what: Even valid requests can exhaust shared capacity. Cost depends on work performed, data returned and paid dependencies.
know: A quota caps consumption over a period. A concurrency limit bounds work running at once. Both protect availability.
part: Budget expensive work
Measure cost per operation. Put limits on page size, fan-out, time, per-customer usage and shared capacity. Reserve resources for critical operations. Reply clearly when throttled and avoid uncontrolled retries.
part: A worked example
A GraphQL query lets the caller select nested data. Ten receipts with five lines each may produce fifty line objects from one request. A request counter can underestimate this cost.
ai: A global limit alone can let one busy client crowd out everyone else.
do: Calculate the sample costs and propose a budget that still permits normal use.
q: Why cap simultaneous tasks as well as total work?
a: A short burst can exhaust workers before a longer quota is reached.
got: You can express a resource limit in units of work.
ref: OWASP API security risks | https://owasp.org/API-Security/editions/2023/en/0x11-t10/
ref: OWASP GraphQL | https://cheatsheetseries.owasp.org/cheatsheets/GraphQL_Cheat_Sheet.html
seq: A App smartphone; B Budget gauge; C Worker cpu
A>B one request :: The client asks for nested items.
B# estimate :: The cost depends on the number of resulting items.
B!C too large :: The service declines work above the budget.
lab: Query cost
Cost = receipts × lines each
Limit 60 inclusive
A 10 × 4
B 12 × 6
C 15 × 4
? Which case exceeds the budget? | B | Multiply both columns. | B costs 72. A and C fit.
? How many units does B exceed the limit by? | 12 | Subtract 60 from B’s cost. | 72 minus 60 equals 12.

== secsocket | 6 | Long-lived connections
what: WebSockets keep a two-way connection open. A permission can expire while the channel is still connected.
know: Opening the channel authenticates a moment in time. Each sensitive subscription and message needs current authority.
part: Handle changes in identity
Check allowed browser origins, authenticate the session, authorize each requested subscription and re-evaluate rights on changes. Expire stale channels and bound message size and frequency.
part: A worked example
A cashier subscribes at minute 2. A role change at minute 7 removes that shop. Delivery at minute 8 violates the new policy even though the underlying connection remains healthy.
ai: Checking only the initial handshake misses later revocation.
do: Write a test with one message before and one after a role change.
q: Does reconnecting automatically restore the old subscription rights?
a: A new session must receive a fresh decision under the current policy.
got: You can design a revocation check for an existing connection.
ref: OWASP WebSocket Security | https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html
ref: OWASP Authorization | https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
seq: A Shop monitor; B Socket network; C Roles users
A>B subscribe :: The role currently permits the feed.
C>B revoked :: An entitlement changes.
B!A stop :: The next private event is withheld.
lab: Subscription audit
Role valid before minute 7
ID A minute 4 delivered
ID B minute 6 delivered
ID C minute 8 delivered
? Which delivery violates the policy? | C | Compare event time with revocation. | C is after access ended.
? How many authorized messages should remain? | 2 | Count pre-revocation records. | The earlier events had a valid role.

== secpartners | 6 | Third-party API trust
what: A partner can authenticate correctly and still send a stale or malformed record. Validate external data before it changes your own system.
know: Inventory each integration, version, owner, data contract and retirement condition. Old integrations need the same review.
part: Bound the contract
Verify the sender through the approved mechanism, validate structure and business constraints, and bind each event to an expected operation. Quarantine inconsistencies and give the owner a reconciliation path.
part: A worked example
A partner returns 50 units in a different currency from the original order. Both amounts are numeric and the sender is trusted. The monetary meaning differs, so hold the event for review.
ai: A successful transport response does not establish business correctness.
do: Build a partner acceptance matrix covering identity, currency and expected amount.
q: Why retain mismatches for review?
a: A mismatch can represent a real unresolved obligation. Silently discarding it hides the discrepancy.
got: You can reject inconsistent data while preserving a clean order.
ref: OWASP API security risks | https://owasp.org/API-Security/editions/2023/en/0x11-t10/
ref: OWASP REST Security | https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html
seq: A Partner globe; B Gateway shield; C Order database
A>B event :: The partner is recognized.
B>C check order :: The service reads the expected terms.
B# hold :: Currency differs. No posting occurs.
lab: Contract desk
Order S1 = 50 BDT
A trusted 50 BDT
B trusted 50 USD
C unknown 50 BDT
D trusted 80 BDT
? Which row fails currency alone? | B | Check the unit attached to 50. | USD differs from BDT.
? Which row fails sender verification? | C | Check the first field. | Correct amounts cannot authenticate an unknown sender.
> A | A · Matching event | allow
> B | B · Currency mismatch | block
> C | C · Unknown sender | block
> D | D · Amount mismatch | block
+ Check sender | C
+ Check amount and currency | B,D
+ Refuse all BDT events | A,C,D
