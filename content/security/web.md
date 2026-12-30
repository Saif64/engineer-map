== secsql | 5 | Injection and safe queries
what: Injection happens when data is interpreted as instructions. A search box should supply a value to a query whose structure the developer controls.
know: Follow the value from its source through every transformation to the interpreter that consumes it.
part: Separate structure from values
For SQL, prepare a fixed query with placeholders and bind values separately through the database library. For structural choices such as column names, map a small set of choices to developer-owned constants. For operating system tasks prefer a dedicated API over building shell text.
part: A worked example
A contact search binds a name like O’Neill. The database treats the entire name as one value. A separate sort selector maps “recent” to a fixed timestamp column.
ai: Rejecting punctuation breaks legitimate names and misses the underlying boundary.
do: Specify the query shape and two regression cases, including a real-world name with punctuation.
q: Does binding a value establish record ownership?
a: No. The query must also enforce which records belong to the authenticated caller.
got: You can identify where structure and data must be separated.
ref: OWASP SQL Injection Prevention | https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html
ref: OWASP application verification standard | https://asvs.owasp.org/
seq: A Form monitor; B Service server; C Database database
A>B name :: A user supplies a search term.
B>C template :: The service fixes the query structure.
B>C bound value :: The driver supplies the name as data.
lab: Query review
A name → bound parameter
B name → query text
C sort → fixed column map
? Which row mixes name and structure? | B | Find the data becoming query text. | The name crosses into the instruction string.
? Which row safely handles a structural choice? | C | Column names need a controlled mapping. | The map limits columns to known choices.

== secxss | 5 | Cross-site scripting
what: A browser interprets HTML, scripts and addresses in different contexts. Cross-site scripting occurs when untrusted content can run as site code.
know: Stored content can reach a different user later. Reflected content returns in a response. Client-side rendering can also introduce unsafe interpretation.
part: Choose the right output boundary
For plain text use the framework’s escaped text binding or a text-only DOM property. Rich markup requires a maintained sanitizer with a narrow policy. Validate allowed URL schemes separately. A restrictive Content Security Policy adds protection.
part: A worked example
A payment note is stored as ordinary text. The customer app renders it as text, but a support console interprets it as markup. Correct the support renderer and test both displays with harmless formatting characters.
ai: A safe input screen cannot guarantee every later renderer is safe.
do: Inventory all readers of one note and choose a rendering rule for each.
q: Would HTML escaping alone make a destination URL trustworthy?
a: No. A URL requires its own scheme and destination policy.
got: You can name the exact renderer that needs correction.
ref: OWASP Cross Site Scripting Prevention | https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html
ref: OWASP application verification standard | https://asvs.owasp.org/
seq: A Note file-text; B Store database; C Support monitor
A>B save :: The note persists as text.
B>C display :: A second system receives the value.
C# text only :: Rendering as text keeps the value inert.
lab: Rendering inventory
All notes must be plain text
P phone     text binding
W dashboard raw markup
R receipt   text binding
? Which reader breaks the contract? | W | Find the markup interpreter. | The dashboard interprets a plain note as markup.
? How many readers already meet the contract? | 2 | Count text bindings. | P and R use text rendering.

== seccsrf | 5 | CSRF, cookies and CORS
what: Cross-site request forgery exploits a browser’s ability to attach existing credentials to an unwanted request.
know: An origin combines scheme, host and port. CORS governs what cross-origin interactions a browser allows, especially response access.
part: Verify intent at the service
For cookie-authenticated state changes use the framework’s CSRF defenses, such as validated anti-forgery tokens. Check trusted origins when appropriate, use suitable SameSite cookies and keep reads free of side effects. A browser may send some requests even if the initiating page cannot read the response.
part: A worked example
A settings change has a valid session cookie but fails its anti-forgery check. The service refuses to update the record and logs a reason without copying the token.
ai: Blocking response reads alone cannot guarantee a write never occurred.
do: Define expected results for a missing token, an expired session and a valid request.
q: Is a valid CSRF token enough for an admin action?
a: The caller must also have the required role and permission.
got: You can separate browser response policy from server authorization.
ref: OWASP Cross-Site Request Forgery Prevention | https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html
ref: OWASP Session Management | https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
seq: A Browser monitor; B Service server; C Store database
A>B cookie :: The session identifies the account.
B# check intent :: The anti-forgery proof is missing.
B!C no write :: State stays unchanged.
lab: Settings audit
Require session AND CSRF proof
A yes yes
B yes no
C no  yes
? Which row should change state? | A | Both checks must pass. | Only A satisfies both requirements.
? Which row proves a cookie alone is insufficient? | B | Look for a missing second proof. | B has a session but lacks intent evidence.

== secssrf | 5 | Server-side request forgery
what: A server-side preview feature makes network requests on behalf of users. Server-side request forgery occurs when an untrusted choice makes the service contact an unintended destination.
know: The service may have network access beyond the requesting user.
part: Limit the fetcher
Prefer approved resource identifiers mapped to fixed services. When fetching is necessary, constrain the protocol and destination, enforce actual network egress policy, bound response sizes and avoid forwarding caller credentials. Reject redirects or validate each new destination before contact.
part: A worked example
An approved image source returns a redirect to an unapproved host. The preview worker stops and substitutes a placeholder. A destination policy also prevents accidental contact if application checks regress.
ai: Checking only the first destination misses later hops.
do: Draw the allowed route and name two independent controls on the worker.
q: Why separate the preview worker from payment services?
a: Narrow connectivity and credentials limit the effect of mistakes in the preview feature.
got: You can explain how a server becomes a confused deputy.
ref: OWASP Server Side Request Forgery Prevention | https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html
ref: NIST Firewall policy | https://csrc.nist.gov/pubs/sp/800/41/r1/final
seq: A App smartphone; B Preview server; C Images image
A>B image ID :: The app supplies a resource identifier.
B>C approved fetch :: The worker selects a known service.
C>B redirect :: The proposed destination needs a new decision.
B# stop :: The worker declines the unapproved hop.
lab: Preview routes
Allowed destinations = media only
A media → media
B media → unknown
C unknown → media
? Which route stays approved throughout? | A | Evaluate every destination. | Both hops stay within policy.
? Which route begins safely but leaves policy? | B | Compare first and second destinations. | The redirect changes the decision.

== secuploads | 5 | Uploads and unsafe decoding
what: An uploaded file is untrusted data. The server controls its storage name, interpretation, size limits and eventual readers.
know: Deserialization rebuilds structured objects from bytes. Use a constrained data format and schema instead of loading executable object graphs from untrusted input.
part: Build a quarantine boundary
Check authorization, size and allowed formats. Inspect actual content with maintained parsers under resource limits. Generate storage names, keep files outside executable locations and enforce ownership on download. Keep unreviewed files inaccessible.
part: A worked example
A receipt image has an allowed extension but its decoder rejects it. Keep it out of the public view. A valid receipt still needs an owner check when requested later.
ai: The supplied filename and content type are claims made by the sender.
do: Write an upload decision table and include a legitimate file that must remain usable.
q: Why bound decoded size as well as uploaded size?
a: Small compressed files can consume large amounts of memory when expanded.
got: You can defend inspection and retrieval separately.
ref: OWASP File Upload | https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html
ref: NIST Secure software development | https://csrc.nist.gov/pubs/sp/800/218/final
seq: A Phone smartphone; B Quarantine shield; C Store database
A>B receipt :: A file arrives with a claimed type.
B# inspect :: The worker verifies actual contents and limits.
B>C release :: Only approved files reach private storage.
lab: Receipt intake
Limit 5 MB · require valid decode
A 3 MB valid
B 8 MB valid
C 2 MB rejected
? Which sample meets both conditions? | A | Match size and decoder result. | A is within budget and valid.
? Which file passes size but fails decoding? | C | Find a small rejected file. | The byte count alone cannot establish format.
> A | A · Valid receipt | allow
> B | B · Oversize | block
> C | C · Invalid format | block
+ Enforce size budget | B
+ Require successful decoding | C
+ Reject all uploads | A,B,C
