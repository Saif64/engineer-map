== secdns | 2 | IP addresses and DNS
what: A phone knows a service by name. Internet Protocol (IP) delivers packets to addresses. The Domain Name System (DNS) helps translate between them.
know: A resolver answers from its cache or asks other servers. An A record gives an IPv4 address. An AAAA record gives an IPv6 address. Multiple answers may be legitimate.
part: Why an old route still works
A record’s time to live (TTL) tells a cache how long it may reuse an answer under normal operation. A change at the source does not instantly refresh every cache. A wrong destination can reflect stale data or interference. Verify the service identity separately when establishing a protected connection.
part: A worked example
An answer cached at second 20 with TTL 90 reaches expiry at second 110. At second 80 there are 30 seconds left. Two phones may therefore reach different deployments during a move.
ai: A changed address alone cannot establish DNS tampering.
do: Draw the cache and source. Calculate both expiry times and explain how you would distinguish stale data from an identity error.
q: Does knowing the right IP prove the service identity?
a: No. An address can host many services. The client must verify the intended server name and certificate.
got: You can explain different answers without prematurely declaring an incident.
ref: DNS specification | https://www.rfc-editor.org/rfc/rfc1034.html
ref: OWASP Transport Layer Security | https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html
seq: A Phone smartphone; B Resolver globe; C Source server
A>B name? :: The phone needs an address.
B>C lookup :: The cache has no usable entry.
C>B address + TTL :: The resolver may reuse this answer.
B>A cached reply :: A later query can receive the saved answer.
lab: Compare resolver clocks
Times in seconds
R1 saved=15 TTL=60
R2 saved=45 TTL=60
Source changed at 50
Now=90
? Which cache can still reuse the previous answer? | R2 | Add the TTL to the save time. | R1 expired at 75. R2 expires at 105.
? How many seconds remain on that answer? | 15 | Subtract the current time from expiry. | 105 minus 90 leaves 15 seconds.

== secports | 2 | TCP, UDP and firewalls
what: A network address gets a packet to a host. A port identifies a communication endpoint there. A firewall decides which flows may cross a boundary.
know: TCP establishes a connection and delivers an ordered byte stream. UDP sends individual datagrams. Applications can build additional reliability above UDP.
part: Read a flow record
Start with direction, source, destination, transport and port. In a normal TCP handshake a client sends SYN, the server returns SYN-ACK and the client acknowledges. A stateful firewall can associate replies with that connection. An allowed packet still needs an application decision.
part: A worked example
The mock gateway permits staff TCP to reports on port 443. A UDP entry with the same number is a different flow. Port 443 is a convention and cannot prove encryption.
ai: A missing reply could mean loss, filtering or a stopped service. Keep those hypotheses separate.
do: Write the permitted flow as a complete sentence. Add a negative case that changes only the transport.
q: Does an established TCP connection prove a login?
a: No. Establishment precedes any application authentication in this model.
got: You can separate network permission from user permission.
ref: TCP specification | https://www.rfc-editor.org/rfc/rfc9293.html
ref: NIST Firewall policy | https://csrc.nist.gov/pubs/sp/800/41/r1/final
seq: A Client monitor; B Firewall shield; C Reports server
A>B SYN :: The first packet reaches policy.
B>C allow :: Destination and transport match.
C>A SYN-ACK :: The reply follows the permitted flow.
A>C ACK :: TCP is established. Login is still pending.
lab: Read the flow log
Allow staff → reports TCP 443 only
A staff reports TCP 443
B staff reports UDP 443
C guest reports TCP 443
? Which flow matches every condition? | A | Compare all four columns. | A alone matches origin, service, transport and port.
? Which row differs from A only by transport? | B | Check TCP versus UDP. | The port number is shared but the protocols differ.

== sechttp | 2 | HTTP requests and caches
what: HTTP gives a request a method, destination, headers and sometimes a body. A response carries a status, headers and possibly a representation of data.
know: GET asks to retrieve information. POST asks a resource to process submitted data. A 200 indicates success, 202 means accepted for processing, 401 asks for authentication and 403 signals refusal.
part: How a cache changes the reader
A cache keeps a response to reuse later. A personalized response accidentally shared across users violates confidentiality. For sensitive receipts use an explicit storage policy. Under HTTP, `private` restricts shared caching while `no-store` instructs caches not to store the exchange. Existing copies need separate handling.
part: A worked example
A 202 and a reference J8 tell you to follow the job. A later 200 for the job status might still say pending. Read the business state inside the representation before announcing completion.
ai: Cache directives do not erase screenshots, analytics or earlier copies.
do: Record the method, status and business result for the sample. Give a storage rule for the private document.
q: Does a 200 for a status page prove a payment completed?
a: It proves retrieval succeeded. The authoritative payment state must also say completed.
got: You can read a response at both protocol and business levels.
ref: HTTP specification | https://www.rfc-editor.org/rfc/rfc9110.html
ref: HTTP caching specification | https://www.rfc-editor.org/rfc/rfc9111.html
seq: A Phone smartphone; B API server; C Queue list-ordered
A>B POST :: A report is requested.
B>C J8 :: The service schedules work.
B>A 202 :: Acceptance is the only promise.
A>B GET J8 :: The phone checks the actual state.
lab: Follow the report
A POST report   202 job=J8
B GET J8        200 pending
C GET J8        200 ready
D GET receipt   200 sensitive
? Which row first confirms the report is ready? | C | Read the last field. | B retrieves a pending state. C confirms readiness.
? Which directive asks all HTTP caches to avoid storage for D? | no-store | Use the stronger directive from the lesson. | Private browser caches are also covered by no-store.

== sectls | 2 | TLS and server identity
what: Transport Layer Security (TLS) protects data in transit. HTTPS uses it to prevent casual reading or undetected changes between verified endpoints.
know: A certificate binds names to a public key. A client checks an acceptable trust chain, the intended name, validity and other platform requirements. The peer demonstrates control of its private key during the handshake.
part: When a check fails
Stop before sending sensitive data. Compare the configured service name, device time and expected certificate deployment using approved records. Keep platform verification enabled. A TLS-terminating gateway sees plaintext and needs its own protected connection to the next service.
part: A worked example
A certificate for shop.test can be within its validity period and come from a trusted issuer while still failing for pay.test. No amount of trust in the issuer changes the intended name.
ai: A green connection indicator says nothing about the business honesty of the service.
do: Write acceptance and rejection cases for the sample on day 12. Include a safe user-facing error.
q: Does TLS prevent an authorized endpoint from logging a secret?
a: No. Both endpoints can see the application data. Apply separate logging controls.
got: You can identify the failed verification independently of the port.
ref: OWASP Transport Layer Security | https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html
ref: HTTP specification | https://www.rfc-editor.org/rfc/rfc9110.html
seq: A Phone smartphone; B Gateway network; C API server
A>B pay.test :: The phone expects a particular service.
B>A certificate :: The phone checks identity and validity.
A>B encrypted data :: Only after successful verification can the request proceed.
B>C new connection :: The gateway establishes its own protected hop.
lab: Certificate desk
Expected pay.test · day 12
All other checks pass
A pay.test   valid days 1–20
B shop.test  valid days 1–20
C pay.test   valid days 1–10
? Which row fails only the name check? | B | Compare the intended name. | The issuer cannot authorize a different name here.
? Which row expired before this review? | C | Compare the final day to 12. | Day 10 is already past.

== seczones | 2 | Wireless and segmentation
what: Wireless encryption protects a link. Segmentation limits where a device can communicate after joining. A guest phone should never inherit staff access just because it can reach the same building.
know: A subnet groups addresses by a shared prefix. A route selects a next hop. A policy between zones decides which connections may cross. A network name alone enforces none of those decisions.
part: Design for a compromised device
Separate guests, managed devices and sensitive services. Enumerate necessary flows before denying everything else. Wireless client isolation can reduce direct peer contact, while an inter-zone firewall governs routed traffic. Identity checks still belong at the service.
part: A worked example
A guest needs the public help site and a name resolver. The staff dashboard uses a separate authenticated gateway. A rule denying all guest traffic protects the dashboard but also destroys the intended customer service.
ai: Putting devices on separate network names without enforced policy may leave routed paths open.
do: Draw the zones and replay the controls. Write one business reason for each permitted flow and an expected denial for the forbidden flows.
q: Why keep login checks on a staff-only service?
a: A managed device can be lost or compromised. Network membership alone does not establish which user or action is allowed.
got: You can contain a guest while preserving necessary service.
ref: NIST Wireless LAN security | https://csrc.nist.gov/pubs/sp/800/153/final
ref: NIST Firewall policy | https://csrc.nist.gov/pubs/sp/800/41/r1/final
seq: A Guest smartphone; B Gateway shield; C Staff monitor
A>B public help :: Guest access to help is intentional.
B>A help page :: The service remains usable.
A>B staff request :: A different zone is required.
B!C refused :: No guest flow reaches the staff dashboard.
lab: Guest access review
Observed guest flows
A public help   allowed
B staff portal  allowed
C peer phone    allowed
D resolver      allowed
Goal: public help and resolver only
? How many flows violate policy? | 2 | Count destinations outside the goal. | B and C are excess reachability.
? Which letter identifies a peer-to-peer flow? | C | Find a second device in the guest zone. | Peer isolation targets C.
> A | Public help | allow
> B | Staff portal | block
> C | Guest peer | block
> D | Name resolver | allow
+ Separate staff zone | B
+ Disable guest access | A,B,C,D
+ Isolate guest devices | C
