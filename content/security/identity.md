== secauth | 4 | Passwords and passkeys
what: Authentication establishes which identity is present. Authorization decides what that identity may do.
know: A password can be copied. A passkey uses a credential bound to a relying party, the service requesting authentication.
part: Protect the verifier
For passwords use a maintained password-hashing library with a unique salt and an appropriate cost, plus rate controls. Salts are public. With a passkey, the service verifies a signed challenge using the registered public key. A conforming client enforces the site binding.
part: A worked example
Entering a password and another memorized PIN repeats one factor. A device-bound credential with required local user verification combines possession with a local check.
ai: Two screens do not necessarily give two independent factors.
do: List the proof each sign-in method supplies and the consequences of losing the device.
q: Why keep a separate recovery policy?
a: A strong normal path can be undermined by an easier recovery path.
got: You can explain what the server keeps for each method.
ref: NIST authentication guidance | https://pages.nist.gov/800-63-4/sp800-63b.html
ref: OWASP Password Storage | https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
seq: A Device smartphone; B Service server; C Store database
B>A challenge :: The service issues a fresh challenge.
A>B proof :: The authenticator responds for the intended service.
B>C verify :: The service uses the registered public key.
lab: Factor inventory
A password + memorized PIN
B device credential + fingerprint
C password + security answer
? Which row combines possession and a biometric? | B | Identify the physical authenticator. | The device holds the credential and verifies the user.
? How many rows rely solely on knowledge? | 2 | Look for memorized answers. | A and C use only things someone knows.

== secrecovery | 4 | Recovery and social engineering
what: Social engineering manipulates a person into crossing a security boundary. Recovery changes who can access an account.
know: A caller can know an address or transaction detail without owning the account.
part: Restore trust carefully
Follow a documented recovery path. Require an approved independent proof, notify an existing trusted channel and review active sessions. Route exceptions to a separate authorized reviewer. Collect only necessary information.
part: A worked example
A caller wants the phone changed and a notice sent to the new number. That notice cannot independently confirm ownership. A previously enrolled method provides a stronger basis.
ai: Urgency and seniority are poor substitutes for identity proof.
do: Write a support response that acknowledges urgency and directs the person to an approved recovery process.
q: Does notifying the old address prove recovery was legitimate?
a: A notice can surface misuse. It does not itself authenticate the request.
got: You can distinguish proof from a mere notification.
ref: OWASP Multifactor Authentication | https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html
ref: OWASP Authentication | https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
seq: A Caller user; B Support users; C Owner smartphone
A>B change :: The caller requests a new account contact.
B>C confirm :: Support uses the previously enrolled method.
C!B disputed :: Pause and escalate through the authorized channel.
lab: Recovery queue
Proof required: enrolled method
A newly supplied number
B enrolled device proof
C familiar account detail
? Which case supplies accepted proof? | B | Look for a previously enrolled method. | B uses a credential already linked to the account.
? How many cases lack this proof? | 2 | Exclude the enrolled device. | A and C must follow the exception process.

== secsessions | 4 | Sessions and revocation
what: A session connects multiple requests to one login. Possession of a bearer token can be enough to exercise its granted rights.
know: An access token authorizes requests for a bounded time. A refresh credential can obtain new access under policy.
part: Follow the lifetime
Enforce expiry and applicable revocation at the service. Clear local state on logout and invalidate the server session where supported. A self-contained token may remain accepted until expiry unless the verifier also consults revocation state.
part: A worked example
A token expires at minute 30. Revocation arrives at minute 12. A verifier checking only expiry could still accept it for 18 minutes. A current server session check can close that gap.
ai: Deleting the phone’s local copy does not change the server decision.
do: Draw an expiry line and mark the last acceptable minute for each verifier.
q: Why avoid logging bearer values?
a: Anyone with access to the logs could inherit the credential’s authority.
got: You can define what logout actually guarantees.
ref: OWASP Session Management | https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
ref: OWASP Authentication | https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
seq: A Phone smartphone; B API server; C Registry database
A>B request :: The token has time left.
B>C active? :: The service checks the session record.
C!B revoked :: Expiry alone would have missed the change.
lab: Session clock
Issue 0 · revoke 8 · expire 20
A minute 5
B minute 11
C minute 24
? Which row separates the two verifier policies? | B | Find a time after revocation but before expiry. | B remains timely but has been revoked.
? How many minutes separate revoke and expiry? | 12 | Subtract the two timestamps. | The exposure window in this model is 12 minutes.

== secoauth | 4 | OAuth and OpenID Connect
what: OAuth delegates access. OpenID Connect adds authentication information for the client.
know: A scope describes a permission. The audience identifies the intended recipient. An ID token is intended for the client, while an access token is presented to an API.
part: Keep recipients separate
Use a maintained authorization library. For a phone use the system browser and authorization code flow with PKCE, which binds code redemption to the initiating client instance. Validate the response and use exact registered return addresses. The API separately checks the issuer, audience, lifetime and permissions.
part: A worked example
A valid profile token does not grant transfer permission. Even an unexpired access token for the wrong service must be refused.
ai: A readable token payload provides no assurance it was verified.
do: Write an acceptance matrix with token type, service and scope. Include one allowed control.
q: Can the API accept an ID token because it mentions the same user?
a: No. The intended audience and purpose differ from the access grant.
got: You can explain why login and delegated access need different checks.
ref: OAuth security specification | https://www.rfc-editor.org/rfc/rfc9700.html
ref: OWASP REST Security | https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html
seq: A Phone smartphone; B Identity key; C API server
A>B authorize :: The browser presents a request for limited rights.
B>A grant :: The app completes the approved code flow.
A>C access token :: The resource server evaluates the grant.
lab: Token routing
Require access · bills · read
A ID     phone read
B access bills read
C access shop  read
Other checks passed
? Which row can the bills service accept? | B | Match type, audience and scope. | Only B meets every condition.
? Which access row has the wrong audience? | C | Look for a different service. | The shop grant is intended elsewhere.

== seckeys | 4 | Secrets and key ownership
what: Encryption restricts who can read data. Integrity protection detects unauthorized changes. Digital signatures bind data to a signing key under a verification policy.
know: A hash summarizes bytes. By itself it cannot identify who supplied the summary.
part: Separate the authority
Use established authenticated encryption through supported libraries and managed keys. Keep the authority to decrypt separate from the ability to download storage. Assign each operation to a workload identity and audit key use.
part: A worked example
A backup worker copies encrypted receipts. A recovery service can ask a managed key service to decrypt them under approval. The backup worker has no reason to decrypt.
ai: A secret bundled beside the data inherits the same exposure.
do: Draw each identity’s required key operations. Remove one excessive grant while keeping restore possible.
q: Why test restoration before retiring a key?
a: Older copies may still depend on that key. Losing access can make legitimate recovery impossible.
got: You can defend a key-use policy with a working recovery path.
ref: OWASP Cryptographic Storage | https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html
ref: OWASP Secrets Management | https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html
seq: A Backup hard-drive; B Keys key; C Recovery shield
A>B decrypt? :: A copy worker requests unnecessary authority.
B!A denied :: The copy role can still move ciphertext.
C>B restore :: The authorized recovery role can use the key.
lab: Key policy
Copy role needs encrypted read
Recovery role needs decrypt
Analyst needs counts only
? Which role requires decryption? | Recovery | Identify who restores plaintext. | The recovery service has a legitimate decrypt purpose.
? Which role needs only aggregate data? | Analyst | Look for counts. | The analyst does not need raw records.
> A | Copy encrypted backup | allow
> B | Copy role decrypts | block
> C | Recovery decrypts | allow
> D | Analyst reads raw records | block
+ Restrict decrypt to recovery | B
+ Remove all key use | B,C
+ Give analyst aggregate view only | D
