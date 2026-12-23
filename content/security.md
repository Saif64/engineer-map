== lab | 4 | Your legal hacking lab
what: You learn hacking with your hands, on targets that were **built to be attacked**. The skill isn't secret tools. It's curiosity plus a method: look, understand the rules the developer assumed, then break one assumption at a time.
You need one main tool: an **intercepting proxy** (Burp Suite or OWASP ZAP). It sits between client and server and lets you change any request.
**The rule:** only attack systems you own, labs made for it, or programs that invite you in writing and only within their scope. Anything else is a crime in most countries, even if you mean well.
know: You already debug apps with a proxy like Charles or Proxyman. Burp is the same idea with a crowbar attached.
ai: It explains an attack very well and can even find some bugs. It gets lost when the flaw is in the business logic, because it doesn't know what should be impossible.
do: Install Burp Community. Finish the first three PortSwigger labs on access control. Then start crAPI or Juice Shop on your own machine and change one request that the app never meant you to change.
q: You find a hole in a real site by accident. What do you do?
a: Stop at once, and don't look further or download anything. Check whether they have a security contact or a disclosure policy (often `/.well-known/security.txt`). Report clearly what you saw and how. Don't publish it and don't ask for money.
got: You can take a normal request, name three assumptions behind it and test each one in a lab.
ref: PortSwigger Web Security Academy (free, start here) | https://portswigger.net/web-security
ref: OWASP crAPI: a deliberately broken API | https://github.com/OWASP/crAPI
ref: OWASP Juice Shop | https://owasp.org/www-project-juice-shop/
ref: Hack The Box Academy | https://academy.hackthebox.com/
seq: Y Your_app smartphone; X Your_proxy search; L Lab_server server
Y>X GET /orders/1001 :: Your app sends a normal request, and the proxy catches it before it leaves.
X# read it slowly :: What does the server take from me? An id, a price, a role? Each one is an assumption.
X>L GET /orders/1002 :: Change one thing. Only one, so you know what caused the result.
L>X 200 OK, someone else's order :: The server never checked whose order it is. That's a finding.
X# note: request, result, impact :: Hackers who get paid write good notes.
X>L GET /orders/1002, fixed :: Then learn the fix, and try to break that as well. This is where engineers win.

== threat | 4 | Threat modelling
what: Before you build a defence, decide what you're defending. Four questions:
- What are we building?
- What can go wrong?
- What will we do about it?
- Did we do a good job?
For the second one, walk along each arrow of the diagram with **STRIDE**: pretending to be someone (**S**poofing), changing data (**T**ampering), denying an action (**R**epudiation), leaking (**I**nformation disclosure), blocking the service (**D**enial of service), and gaining rights (**E**levation of privilege).
The best places to look are **trust boundaries**: where data crosses from "theirs" to "ours".
know: The phone is on the other side of the boundary. Whatever your app checks, hides or computes, the server must treat as a claim, not a fact.
ai: It produces a long general list. It can't rank it, since it doesn't know what would really hurt you. Ranking is the useful part.
do: Draw your transfer service with its trust boundaries. Spend one hour with STRIDE. Pick the three worst threats and write one line of defence for each.
q: Your app hides the "admin" button from normal users. Which threat is still open?
a: Elevation of privilege. Hiding a button protects nothing: anyone can send the request directly. The server must check the role each time.
got: You can look at a new design and find its weakest arrow within ten minutes.
ref: Threat modeling cheat sheet (OWASP) | https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html
ref: The threat modeling manifesto | https://www.threatmodelingmanifesto.org/
arch: U User_or_attacker user 0,0; A App smartphone 1,0; S API server 1,1; D Database database 1,2; P Partner globe 0,1; L Logs file-text 0,2
U>A taps :: The person may not be who they say they are. **Spoofing.**
A!S request :: The first trust boundary, and the most important one. Everything here can be forged: ids, prices, roles. **Tampering.**
S>D query :: If input becomes part of the query, the attacker is talking to your database. **Elevation of privilege.**
D!S too many fields :: The API returns the whole row and the app hides some of it. The attacker reads all of it. **Information disclosure.**
P!S webhook "paid" :: Who says this came from the partner? Check the signature. **Spoofing** again.
U!S 100,000 requests :: One expensive endpoint without a limit is enough. **Denial of service.**
S>L who did what :: Without a trustworthy record, anyone can say "that wasn't me". **Repudiation.**

== crypto | 4 | Crypto building blocks
what: You'll almost never write cryptography. You must know which tool does which job.
- **Hash:** a fingerprint. One way, no key. Any change gives a completely different result.
- **MAC (HMAC):** a fingerprint with a shared secret. Proves who made it and that it wasn't changed.
- **Symmetric encryption (AES-GCM):** one key locks and unlocks. Fast.
- **Asymmetric:** a key pair. The public key locks or checks, the private key opens or signs.
- **Signature:** proof that anyone can check and only one could make.
**Encoding isn't encryption.** Base64 hides nothing.
know: Android Keystore and the iOS Keychain or Secure Enclave hold keys. You've used them. The idea is that the key can be used without ever being seen.
ai: It mixes up the tools: a plain hash for passwords, AES in ECB mode, a fixed IV, a key in the source code. All of them run without any error.
do: Work through the first set of Cryptopals. Breaking bad crypto yourself teaches you more than reading about good crypto.
q: You must prove that a webhook really came from your partner. Which tool do you use, and why not a plain hash?
a: An HMAC over the message with a shared secret, or a signature. Anyone can compute a plain hash, the attacker too. Include a timestamp as well, so an old message can't be sent again.
got: For any security sentence you can name the property it needs (secret, unchanged, proven origin) and the tool that gives it.
ref: Cryptopals: learn by breaking | https://cryptopals.com/
ref: Crypto 101 (free book) | https://www.crypto101.io/
ref: Cryptographic storage cheat sheet (OWASP) | https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html
sim: hash
decide: Which tool do I need?
@1 What do you want to achieve?
Store passwords -> =**A slow password hash:** Argon2id, scrypt or bcrypt. Never a fast hash such as SHA-256.
Keep data secret and read it later -> 2
Prove who made something -> 3
Notice accidental damage -> =**A plain hash** such as SHA-256. It doesn't stop an attacker, who can just compute a new one.
@2 Do both sides already share a key?
Yes -> =**Symmetric authenticated encryption:** AES-GCM or ChaCha20-Poly1305, with a new nonce each time.
No -> =**Use TLS,** which agrees on a key for you. Don't design your own exchange.
@3 Who must be able to check it?
Only partners who share a secret with me -> =**HMAC.** Fast and simple.
Anyone -> =**A digital signature** such as Ed25519. The private key never leaves home.

== tokens | 4 | Passwords, sessions and tokens
what: **Authentication** is proving who you are. Passwords are stored as a **slow, salted hash**, so a stolen database doesn't hand them over.
After login the server gives you something to show each time. A **session id** is a random ticket, and the server looks it up. It's easy to cancel. A **JWT** is a signed note: "this is user 7, valid until 14:00". No lookup, and therefore hard to take back.
So keep access tokens **short-lived** and renew them with a **refresh token** that can be cancelled.
know: You've stored tokens in secure storage and written the interceptor that refreshes on 401. Now you decide what's in them, how long they live and what happens when a phone is stolen.
ai: It puts personal data in a JWT (anyone can read it: it's signed, not encrypted), gives it 30 days and has no way to log someone out.
do: Take a JWT from a lab and decode it by hand. Change the user id and see it fail. Then do PortSwigger's JWT labs, where the checks are broken.
q: A phone with a valid 24-hour JWT gets stolen. The user presses "log out everywhere". What happens?
a: With a plain JWT, nothing for up to 24 hours, because no server looks it up. You need short lifetimes plus a refresh token you can cancel, or a list of cancelled tokens. That's a lookup again.
got: You can choose between sessions and tokens for a given product and explain how logging out works.
ref: Password storage cheat sheet (OWASP) | https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
ref: JWT attacks, with labs (PortSwigger) | https://portswigger.net/web-security/jwt
ref: Session management cheat sheet (OWASP) | https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
seq: P Phone smartphone; A Login_server key; S API server
P>A name + password :: Over TLS. The server compares slow hashes, never the passwords themselves.
A>P access (10 min) + refresh (30 days) :: Two tokens with two jobs.
P>S GET /me + access :: The API checks the signature and the expiry. No database lookup.
S>P 200 OK :: Fast, because the token speaks for itself.
P>S GET /me + access :: Eleven minutes later.
S>P 401 expired :: The short life is the safety net.
P>A refresh :: This one is looked up, so it can be refused.
A>P new access + new refresh :: The old refresh token stops working (rotation).
P!A old refresh again :: If an old one appears, someone has a copy. Cancel the whole family and ask for a new login.

== oauth | 4 | OAuth and "Sign in with…"
what: **OAuth 2** lets an app act for you at another service without knowing your password. **OpenID Connect** adds "and this is who you are" on top.
The main flow: the app sends you to the login page in a **real browser**. You log in there. The service sends back a short-lived **code**. The app trades it for tokens.
On a phone another app might catch that code. **PKCE** fixes it: the app invents a secret, sends its hash at the start and shows the secret itself at the end. A stolen code is worthless without it.
know: You've added "Sign in with Google" from an SDK. Under it is precisely this dance. Never do it in a WebView: your app could read the password, and users learn to type it anywhere.
ai: Trained on years of old posts, it may offer the **implicit flow** or put a client secret inside the app. Current guidance rejects both. Nothing in an app stays secret.
do: Walk through the flow by hand in the OAuth playground, watching each redirect. Then do PortSwigger's OAuth labs and find out what a missing `state` allows.
q: Why can't a mobile app keep a client secret?
a: Everyone has a copy of your app and can take it apart. A secret that ships to a million phones isn't a secret. PKCE uses a fresh one for each login instead.
got: You can draw the flow with PKCE from memory and say which attack each parameter stops.
ref: OAuth 2.0 simplified | https://www.oauth.com/
ref: OAuth 2.0 playground | https://www.oauth.com/playground/
ref: Security best practice for OAuth 2.0, RFC 9700 | https://www.rfc-editor.org/rfc/rfc9700.html
seq: A Your_app smartphone; B Browser globe; I Login_service key; X Evil_app venetian-mask
A# make a secret, keep it :: PKCE: a fresh random secret for this login only.
A>B open login + hash of secret :: Only the hash travels, in a real browser that your app can't read.
B>I user logs in :: The password goes to the login service and nobody else.
I>B code, for a moment :: A short-lived code comes back through the redirect.
B>A code :: Normally your app gets it.
B!X code :: But another app might have registered the same link and caught it.
X!I trade the code :: The evil app tries to use it.
I!X where is the secret? :: It can't answer. The code is worthless.
A>I code + secret :: Your app shows the secret. The service hashes it and compares.
I>A tokens :: Done. Nobody saw the password, and the stolen code was useless.

== access | 4 | Access control
what: Authentication asks "who are you?" **Authorisation** asks "may you do this, to this thing?" Forgetting the second question is the top risk in OWASP's API list.
The classic is **IDOR**, also called **BOLA**: you change `/orders/1001` to `/orders/1002` and see someone else's order. You are logged in. Nobody asked whether it's yours.
Check it on the server, for **every** request, as close to the data as possible: `WHERE id = ? AND owner_id = ?`. Deny by default.
know: Apps hide what you may not see. An attacker doesn't use your app. Every id in every request is a thing to try.
ai: The most common hole in generated backends. It adds login checks everywhere and leaves out ownership checks, because your prompt never said whose data it is.
do: In crAPI, find another user's vehicle. In your own API, write one test per endpoint in which user B asks for user A's thing and must be refused.
q: You switch from numbers to long random ids. Is the problem solved?
a: No. It gets harder to guess, but ids leak through links, logs, screenshots and other endpoints. Random ids are a nice extra. The ownership check is the fix.
got: You ask "whose is it, and who checked?" at each endpoint without thinking.
ref: OWASP API1: broken object level authorization | https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/
ref: Access control, with labs (PortSwigger) | https://portswigger.net/web-security/access-control
sim: idor
spot: Everyone who calls this is logged in. Tap the line with the hole.
@requireLogin
function getInvoice(request):
  user = request.user
!  invoice = db.query("SELECT * FROM invoices WHERE id = ?", request.params.id)
  if invoice is null:
    return 404
  return 200, invoice
=> `user` is loaded and never used. Any logged-in person can read any invoice by changing the id. Add `AND owner_id = ?` with `user.id`, and answer 404 for other people's invoices so you don't reveal that they exist.

== inject | 4 | Injection
what: **Injection** happens when data gets treated as code. You build a command by gluing text together, and the attacker's text closes your sentence and starts a new one.
It's one idea with many names: **SQL injection** in databases, **command injection** in shells, **XSS** in web pages, **prompt injection** in language models.
The fix is always the same in spirit: keep code and data **apart**. For SQL that means **parameterised queries**: the command is sent first with gaps, and the values are sent separately and can never become commands.
know: Building a deep link or a `rawQuery` in SQLite by joining strings has the same flaw. So does passing text into JavaScript in a WebView.
ai: Usually it uses parameters properly. It slips where parameters can't go, such as a column name in `ORDER BY`, and glues that in. Check those lines first.
do: Play with the playground above until you get in. Then do PortSwigger's SQL injection labs up to "UNION attacks", and fix a vulnerable query of your own.
q: Why isn't it enough to remove quote characters from input?
a: Some injections need no quotes, for example where a number is expected. Encodings can sneak them in, and real names such as O'Brien break. Filtering guesses at what's bad. Parameters remove the possibility.
got: You can spot the glue between code and data in any language, even one you don't know.
ref: SQL injection, with labs (PortSwigger) | https://portswigger.net/web-security/sql-injection
ref: Injection prevention cheat sheet (OWASP) | https://cheatsheetseries.owasp.org/cheatsheets/Injection_Prevention_Cheat_Sheet.html
sim: sqli

== xss | 4 | XSS, CSRF and the browser's rules
what: A browser keeps sites apart: a script from one site can't read another site's pages. This is the **same-origin policy**.
**XSS** gets around it by making your site deliver the attacker's script. A comment containing `<script>` is shown to others and runs with their login. The fix: treat output as text, plus a **content security policy** as a second wall.
**CSRF** needs no script on your site. Another page makes the victim's browser send a request to you, and the browser adds the cookies by itself. The fix: `SameSite` cookies and CSRF tokens.
know: Mobile apps send tokens by hand, so CSRF hardly touches them. A WebView with a JavaScript bridge, however, turns an XSS on the site into access to the app.
ai: It turns off the framework's protection to "render HTML properly" and answers a CORS error by allowing every origin. Both make the demo work.
do: Do the first PortSwigger labs on stored XSS and on CSRF. Then add a content security policy to a page of yours and see what it blocks.
q: Does CORS protect your API from attackers?
a: No. CORS relaxes the browser's rule about which sites may **read** answers. A script outside a browser ignores it completely. Your API's protection is authentication and authorisation.
got: You can explain to a colleague who's attacking whom in XSS and in CSRF, without mixing them up.
ref: Cross-site scripting, with labs | https://portswigger.net/web-security/cross-site-scripting
ref: CSRF, with labs | https://portswigger.net/web-security/csrf
ref: Same-origin policy on MDN | https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy
seq: X Attacker venetian-mask; S Your_site server; V Victim's_browser globe
X!S comment with a script in it :: **XSS.** The attacker leaves text on your site that is really code.
V>S show me the comments :: A normal visitor opens the page.
S!V page + the script :: Your own site delivers it, so the browser trusts it.
V!X session, private data :: The script runs as the victim and sends their data away.
X!V a page with a hidden form :: **CSRF** is different. The victim visits the attacker's page.
V!S POST /change-email + cookies :: The browser sends the form to you and adds your cookies. It looks real.
S# SameSite or no token? refuse :: With SameSite cookies the browser leaves them out. With a CSRF token the attacker is missing a value they can't read.

== ssrf | 0 | SSRF and trusting the inside
what: In **server-side request forgery**, the attacker gets **your server** to make a request for them. A feature like "import a picture from a URL" gets pointed at an internal address, and the server can reach things the attacker can't.
In the cloud, a favourite target is the metadata address `169.254.169.254`, which can hand out credentials.
Defend in layers: allow only known hosts, block internal addresses **after** resolving the name, don't follow redirects blindly, and give the server few rights. Above all, "it comes from inside" must not mean "it's allowed".
know: Link previews in a chat are the classic. If the server fetches the preview, users decide which addresses your server visits.
ai: It writes `fetch(userUrl)` without a second thought. If you ask, it adds a check on the text of the URL, which a redirect or a clever DNS name walks around.
do: Do PortSwigger's SSRF labs. Then write a safe "fetch this image" function, and try to beat it with redirects, odd IP formats and a domain that points to `127.0.0.1`.
q: You block URLs containing "localhost" and "127.0.0.1". Name two ways past that.
a: A domain you own that resolves to 127.0.0.1. A harmless URL that redirects inside. Also other spellings of the address, such as IPv6 or a plain decimal number. Check the final address, not the text.
got: You see every place where a user's input decides where your server connects.
ref: SSRF, with labs (PortSwigger) | https://portswigger.net/web-security/ssrf
ref: SSRF prevention cheat sheet (OWASP) | https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html
seq: X Attacker venetian-mask; S Your_server server; W Public_web globe; M Internal_service lock
X>S preview https://news.example :: The feature as you meant it.
S>W GET :: Your server fetches the page.
X!S preview http://169.254.169.254/… :: Now an address that only exists inside the cloud.
S!M GET :: Your server can reach it. The attacker couldn't.
M!S credentials :: The internal service trusts anyone who can knock.
S!X here's your preview :: And your server passes it on.
S# resolve, check the address, then fetch :: The fix looks at where the request will really go. And the internal service should ask for proof too.

== abuse | 4 | Business logic and race attacks
what: The most valuable bugs aren't in the scanner's list. Every request is valid. The **combination** isn't.
Order −1 items and get money back. Use a coupon twice at the same moment. Skip step 2 of 3. Reset someone's password with a code meant for you. Fire 30 withdrawals in parallel (see [[race|race conditions]]).
To find them, write down the rules the developer **assumed** and never enforced: "nobody would…", "the app always…", "this comes after that".
know: You know where apps hold the rules: amount limits, the order of screens, disabled buttons. An attacker starts exactly there, below the app.
ai: This is where people still win. A model knows patterns from old bugs. It doesn't know that in **your** business a refund mustn't be larger than the purchase.
do: Do PortSwigger's labs on business logic and on race conditions. Then attack your own transfer service: negative amounts, sending to yourself, changing currency, 50 at once.
q: A shop gives 10 off for the first order. List three ways to abuse it.
a: Create many accounts. Place several first orders at the same moment. Order, use the discount, then cancel part of it and keep the lower price. Each request on its own looks normal.
got: For any feature you can write five "what if someone…" lines that the specification doesn't answer.
ref: Business logic flaws, with labs | https://portswigger.net/web-security/logic-flaws
ref: Race conditions, with labs | https://portswigger.net/web-security/race-conditions
spot: A refund endpoint, properly logged in and properly owned. Tap the line that trusts too much.
function refund(user, orderId, amount):
  order = db.query("... WHERE id = ? AND owner_id = ?", orderId, user.id)
  if order is null: return 404
  if order.status != "paid": return 409
!  payments.refund(order.paymentId, amount)
  return 200
=> `amount` comes straight from the caller. Nobody checks it against what was paid or already refunded, and nothing stops ten calls at once. The server should work out the amount, record it and enforce "total refunded ≤ paid" in the database.

== mobile | 4 | Mobile app security
what: Your way into hacking, because you know how apps are built. Assume the attacker **owns the phone**: they can unpack the app, read its files, change its code while it runs and watch its traffic.
So nothing in the app is secret, and no check in the app is final. Pinning, obfuscation and root detection **slow people down**. They don't stop anyone.
What does hold: rules on the server, tokens in hardware-backed storage, short lifetimes, and as little sensitive data on the device as possible. The mobile map has a whole branch on this, starting with [[mobile-engineer/mmodel|who attacks an app]].
know: Kotlin and Java unpack into readable code with a tool like jadx. Flutter compiles to machine code, which is harder to read, but strings, URLs and traffic are still there to find.
ai: It puts an API key into the app and "hides" it with Base64 or string splitting. It takes about a minute to find.
do: Take an app **you built**. Unpack it with jadx, look for strings, and watch its traffic through a proxy. Then use Frida to change what one function returns. Write a one-page report against the OWASP MASVS.
q: Your app checks for root and refuses to start. An attacker gets past it in ten minutes. Was it useless?
a: Not entirely. It stops casual abuse and raises the cost, and it's a signal you can send to the server. It's useless only if you **rely** on it. The question is what the server still allows when the check is gone.
got: You can assess an app you built, and explain each finding with its real impact.
ref: OWASP MASVS and MASTG: the standard and how to test it | https://mas.owasp.org/
ref: Frida: change apps while they run | https://frida.re/docs/home/
ref: Android security tips | https://developer.android.com/privacy-and-security/security-tips?hl=en
arch: X Attacker_with_the_phone venetian-mask 0,0; A App_file box 1,0; R Running_app smartphone 1,1; T Traffic network 0,1; S Your_server server 1,2; K Secure_hardware key 0,2
X!A unpack it :: Tools turn the app file back into something readable. Keys, addresses and hidden screens fall out.
X!R change it while it runs :: Frida replaces a function. "Is this phone rooted?" now always answers no.
X!T watch and edit the traffic :: With control of the phone, they can switch off pinning and read every request.
T!S a changed request :: This is where it counts. All that was only to get here.
S>S check everything again :: Owner, amount, limits, order of steps. The server is the only place you control.
R>K keep tokens in hardware :: The key can be used but not copied out. This is one of the few things on the device that really helps.

== supply | 0 | Secrets and the supply chain
what: Most of your program was written by strangers: libraries, base images, build tools. Each one runs with **your** rights. Attackers publish packages with nearly the right name, take over abandoned ones, or steal a maintainer's account.
Pin exact versions, use a lock file, update on purpose, and add as few dependencies as you can.
**Secrets** (keys, passwords) don't belong in code, images or chat. Keep them in a secret manager, give each service its own, and be able to change them fast. A secret that was ever committed is public: **rotate it**, don't just delete it.
know: Your pubspec or Gradle file is a list of people you trust. A build plugin can read everything on your machine, signing keys included.
ai: It sometimes invents a package name that doesn't exist. Attackers register those names and wait. Check each new dependency before installing it.
do: List all dependencies of one project, including the indirect ones. Pick five and find out who maintains them. Then run a secret scanner over its full git history.
q: Someone pushed an API key and removed it in the next commit five minutes later. Are you fine?
a: No. It's in the history, and bots scan public pushes within minutes. Replace the key now, check whether it was used, then clean up the history.
got: You can answer "what would an attacker get from our build server?" and don't like the answer.
ref: OWASP Top 10: software supply chain failures | https://owasp.org/Top10/2025/A03_2025-Software_Supply_Chain_Failures/
ref: Secrets management cheat sheet (OWASP) | https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html
ref: SLSA: securing the supply chain | https://slsa.dev/
seq: X Attacker venetian-mask; R Package_registry box; B Your_build server-cog; P Production server
X!R publish a package with a near-miss name :: One letter off, or a name that an AI likes to invent.
B>R install latest :: Your build asks for a name and trusts what comes back.
R!B package + install script :: The script runs at once, with the build's rights.
B!X tokens and signing keys :: Everything the build can read is gone.
B!P signed, official release :: The attacker's code now ships with your signature.
B# lock file, no install scripts, few secrets :: The defence is dull: exact versions with checksums, fewer dependencies, and builds that hold as little as possible.

== killchain | 0 | How a real breach unfolds
what: A break-in is rarely one brilliant trick. It's a **chain** of ordinary weaknesses: a phishing mail, a reused password, a server nobody patched, an account with too many rights, logs nobody read.
Attackers get in, look around, gain more rights, move sideways and only then take what they want. That takes hours or months.
This is good news: you only need to break **one link**. It's why **defence in depth** and **least privilege** beat any single perfect wall.
know: One leaked token shouldn't open the whole account. You already think that way about a stolen phone. Now do it for a stolen server.
ai: Attackers use it as well: better phishing, faster searching, working exploits. Basic hygiene becomes more important, not less.
do: Read one real incident report in full. Draw its chain and mark each place where one cheap measure would have ended it. Then do the same thought exercise for your own system.
q: An attacker has taken over one web server. What decides how bad it gets?
a: What that server may do. Which database rights does it have, which secrets can it read, which machines can it reach, and would anybody notice? You make those decisions long before the attack.
got: You can tell the story of a breach as a chain and point to the cheapest link to cut.
ref: MITRE ATT&CK: how attackers behave | https://attack.mitre.org/
ref: Collection of public post-mortems | https://github.com/danluu/post-mortems
arch: X Attacker venetian-mask 0,0; M Staff_mailbox user 1,0; V Laptop monitor 1,1; S Old_test_server server 0,1; A Admin_account key 0,2; D Customer_data database 1,2
X!M a believable email :: Link 1. Someone types their password. **Cut it:** passkeys or hardware keys.
M!V log in as them :: Link 2. The same password works elsewhere. **Cut it:** unique passwords and a second factor.
V!S an unpatched server :: Link 3. Reachable from any laptop, forgotten for two years. **Cut it:** remove it, or patch and isolate it.
S!A a saved admin password :: Link 4. In a script, in plain text. **Cut it:** a secret manager and least privilege.
A!D copy everything :: Link 5. One account may read all of it. **Cut it:** separate rights and limits on bulk reads.
D!X 40 GB, over a weekend :: Link 6. Nobody noticed. **Cut it:** an alert on unusual amounts of outgoing data.

== detect | 0 | Detecting and responding
what: Plan for the day when prevention fails. Three things matter: can you **see** it, can you **stop** it, and can you **recover**?
Record security events: logins, failed logins, changes of rights, access to sensitive data. Send them somewhere an attacker on the server can't delete them. Alert on a few meaningful patterns, not on everything.
When it happens: contain first, keep the evidence, find the way in, fix it, and tell the people affected honestly. Many laws give you a deadline for that.
know: You've got crash reporting for bugs. This is crash reporting for attackers, and they try to stay out of it.
ai: It logs a great deal, including passwords, tokens and full card numbers. A log is a second database, usually with weaker protection.
do: Attack your own lab service, then open its logs. Can you reconstruct what you did? Add what's missing and try again. Then write a one-page plan: who does what in the first hour.
q: You find an attacker on a server. Why not simply switch it off?
a: You lose what's in memory, and you warn them while they may have other ways in. Isolate it from the network, make a copy, look at how far they got, and then close all the doors together.
got: You can say how you'd notice three attacks on your own system, and how long it would take.
ref: Logging cheat sheet (OWASP) | https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
ref: Incident response recommendations, NIST SP 800-61r3 | https://csrc.nist.gov/pubs/sp/800/61/r3/final
seq: X Attacker venetian-mask; S Service server; L Separate_log_store file-text; O On_call user
X!S 400 logins, 400 accounts :: One try per account, so a simple limit per account sees nothing.
S>L failed login ×400 :: Each event goes to a place the attacker can't reach.
L>O unusual pattern :: An alert on the **total**, not on each account.
O>S require a second factor :: Contain first: make it expensive for them right away.
O>L what else did they touch? :: The logs answer that, if you recorded the right things.
O# close, inform, learn :: Fix the way in, tell those affected, and add the check that would have caught it sooner.
