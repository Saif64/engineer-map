== secbinary | 7 | Flutter and the client boundary
what: Release builds run on devices outside the service operator’s control. Treat bundled assets and configuration as potentially readable.
know: Obfuscation changes identifiers and makes inspection less convenient. It cannot give a client exclusive custody of a shared server credential.
part: Review the design
Classify every bundled value by what someone could do with it. Public service addresses are expected. A secret that authorizes privileged actions belongs behind a server boundary. Limit the app to short-lived grants for the current user.
part: A worked example
A partner requires a privileged signing operation. The phone submits a proposed purchase. A backend checks the user, amount and permissions before asking a managed service to sign the approved operation.
ai: Changing a filename or splitting a constant across files leaves the underlying authority on the phone.
do: Draw the Flutter widget, repository, API and signing service. Put a trust boundary around the last two.
q: Can a disabled Flutter button enforce a transfer limit?
a: The service must enforce the limit independently on every transfer.
got: You can explain which parts of a payment must survive a modified client.
ref: Flutter obfuscation limits | https://docs.flutter.dev/deployment/obfuscate
ref: OWASP mobile verification standard | https://mas.owasp.org/MASVS/
seq: A Widget smartphone; B API server; C Signer key
A>B proposal :: The app submits an intent.
B# policy :: The service evaluates permission and limits.
B>C approve :: The signer receives only an authorized operation.
lab: Release inventory
A service address
B public help text
C privileged partner secret
D theme colors
? Which item requires server custody? | C | Look for a value that grants privileged authority. | The partner secret can authorize work beyond a single user.
? How many listed values remain suitable for this bundle? | 3 | Exclude the privileged item. | Address, help text and colors are public in this model.

== secstorage | 7 | Local storage and leakage
what: A secure primary store does not protect every copy. Follow sensitive values into preferences, logs, backups, notifications, clipboard and crash reports.
know: Android Keystore protects key material and can restrict its use. Apple Keychain stores small sensitive items under access policies.
part: Track every copy
Minimize collection and lifetime. Use maintained platform integrations, choose appropriate accessibility and backup settings, and remove local data when the account changes. Verify logout separately at the service.
part: A worked example
A token is stored using platform protections but a crash reporter captures an entire request. The authorization header becomes a second copy with different readers and retention. Prefer a small allow list of diagnostic fields.
ai: Redacting a visible screen leaves background telemetry unaffected.
do: List every destination in the worksheet. Define who needs the value and when to delete it.
q: Does hardware-backed key storage stop all misuse by a running app?
a: A permitted process may still request authorized key operations. Protect the operation as well as the bytes.
got: You can prevent a second copy from defeating the first protection.
ref: OWASP mobile verification standard | https://mas.owasp.org/MASVS/
ref: Android Keystore | https://developer.android.com/privacy-and-security/keystore
ref: Apple Keychain Services | https://developer.apple.com/documentation/security/keychain-services
seq: A App smartphone; B Key_store key; C Reporter bug
A>B protect :: The app stores a credential securely.
A!C raw header :: A diagnostic path creates another copy.
A>C error code :: An allowed error category replaces sensitive data.
lab: Telemetry audit
Allowed: event ID and error code
A event ID
B account phone
C error code
D bearer credential
? Which row contains reusable authority? | D | A bearer value grants access. | The credential must never enter diagnostics.
? How many fields violate the allow list? | 2 | Count fields outside the two approved names. | B exposes private data and D exposes authority.

== seclinks | 7 | Deep links and navigation
what: A deep link opens an app destination from outside the app. Treat the destination and every parameter as a proposed navigation request.
know: Verified App Links and Universal Links associate a website with an app. Route handling and authorization remain separate.
part: Separate opening from acting
Parse the URI into scheme, host and route. Require approved components and a known route shape. Bind the view to the signed-in account and fetch authoritative details. Require explicit confirmation for sensitive effects.
part: A worked example
A receipt link arrives before sign-in. Save only the minimal route reference. Once authenticated, request the receipt through the normal service policy. If access fails, display no stale receipt.
ai: A link that names an action must never directly approve a payment.
do: Write cases for a locked phone, a changed account and an unknown route.
q: Does a verified association prove the user wants to pay?
a: Association concerns routing. Payment needs a separate verified expression of intent.
got: You can trace a cold-start link without skipping authorization.
ref: Android link handling | https://developer.android.com/privacy-and-security/risks/unsafe-use-of-deeplinks
ref: OWASP mobile verification standard | https://mas.owasp.org/MASVS/
seq: A Link link; B App smartphone; C API server
A>B receipt :: The app receives an external route.
B# sign in :: The app waits for the current identity.
B>C authorize :: The service checks access under that identity.
lab: Router fixtures
Allow HTTPS · wallet.test · receipt
A HTTPS wallet.test receipt
B HTTPS other.test receipt
C HTTPS wallet.test approve
? Which row is eligible for navigation? | A | Match all three parsed fields. | A may proceed to the normal access checks.
? Which approved-host row requests a forbidden action? | C | Compare the final route. | The approval action is outside the route policy.

== secbridge | 7 | WebView and native bridges
what: A WebView embeds a browser inside an app. A bridge exposes selected native capabilities to web content.
know: A page may include frames, remote resources and redirects. The top-level address alone may say little about the specific caller.
part: Reduce exposed power
Prefer a separate system browser for untrusted pages. Disable unneeded scripting and bridges. If a bridge is essential, confine content, verify the caller using platform-supported origin controls and expose only a narrow typed operation.
part: A worked example
An app needs support articles and a theme setting. Public help can open without a bridge. A controlled internal page can receive a theme value without access to account data or arbitrary device actions.
ai: A navigation callback alone cannot authenticate every frame or message.
do: Draw a capability table for public help and internal settings. Remove every operation without a stated need.
q: What should happen when the caller origin is unknown?
a: Refuse the privileged operation and keep a safe fallback available.
got: You can explain how web content could inherit native authority.
ref: Android WebView bridges | https://developer.android.com/privacy-and-security/risks/insecure-webview-native-bridges
ref: OWASP mobile verification standard | https://mas.owasp.org/MASVS/
seq: A Frame globe; B Bridge link; C Native smartphone
A>B message :: A frame asks for a native action.
B# identify :: The bridge cannot verify its source.
B!C refuse :: No privileged operation takes place.
lab: Bridge manifest
Only trusted settings may get theme
A settings theme
B public   theme
C settings account
? Which case has the required source and operation? | A | Check both columns. | The settings page needs only theme.
? Which row comes from a trusted page but asks too much? | C | Find the extra capability. | Account access exceeds the contract.

== secdevice | 7 | Biometrics and attestation
what: A biometric prompt can protect a local operation. Device or app attestation supplies evidence about the calling environment. Neither alone proves approval of a specific transfer.
know: Keep the person, device, action and server decision distinct.
part: Bind sensitive decisions
Use supported platform controls to guard key use where appropriate. Verify relevant evidence on the backend, bind it to a fresh request and check user authority, transaction details and replay state. Plan a safe recovery path for unsupported devices.
part: A worked example
A device passes an integrity check, but the approved amount differs from the current request. Hold the transaction and ask for fresh confirmation. A passing device signal cannot resolve a mismatch.
ai: Treating every unavailable signal as fraud can exclude legitimate users. Follow a reviewed fallback policy.
do: Write a mobile review covering storage, platform interaction and authentication. Record expected server decisions.
q: Why can a valid fingerprint coexist with a fraudulent payment?
a: A real user may be deceived or the action may differ from what was shown.
got: You can identify what each device signal actually establishes.
ref: OWASP mobile verification standard | https://mas.owasp.org/MASVS/
ref: Android Keystore | https://developer.android.com/privacy-and-security/keystore
ref: OWASP Transaction Authorization | https://cheatsheetseries.owasp.org/cheatsheets/Transaction_Authorization_Cheat_Sheet.html
seq: A Device fingerprint; B API server; C Ledger database
A>B device proof :: A device signal passes.
B# compare :: The authorized amount differs.
B!C hold :: The service requires a new decision.
lab: Approval check
Require active user and exact terms
Device evidence passes in all rows
A active   match
B inactive match
C active   changed
? Which row can proceed under this policy? | A | Check the user and terms together. | Only A meets both requirements.
? Which active-user row needs reconfirmation? | C | Look for revised terms. | Approval must cover current details.
> A | A · Valid approval | allow
> B | B · Ended session | block
> C | C · Changed amount | block
+ Require active session | B
+ Compare approved terms | C
+ Disable all mobile payments | A,B,C
