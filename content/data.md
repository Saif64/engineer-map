== model | 2 | Data modelling
what: Code is easy to change. Data isn't, so the data model deserves your best thinking.
Start from **facts**: a customer exists, an order was placed, an item was in it. Store each fact **once** and point to it (**normalisation**). Then let the database refuse nonsense with **constraints**: not null, unique, foreign key, check.
Copying data to make reads faster (**denormalising**) is a fair trade, if you know who keeps the copies in step.
know: You've modelled local tables in Room or SQLite. The difference is time and company: this data outlives five app versions, and other services write to it too.
ai: It makes every column nullable and leaves out constraints, "to be flexible". Every missing constraint is a bug you've agreed to find later, in production data.
do: Model a small library or shop on paper: things, facts and rules. For each rule, ask if the database can enforce it. Then try to insert rubbish and see how much gets through.
q: Should an order line store the product's price, or just point at the product?
a: Store it. The price at the time of sale is its own fact and must not change when the product's price does. Storing each fact once means knowing which facts are really different.
got: You can look at a table and name the nonsense it still allows.
ref: PostgreSQL: constraints | https://www.postgresql.org/docs/current/ddl-constraints.html
ref: Use The Index, Luke (free book on SQL for developers) | https://use-the-index-luke.com/
arch: C Customer user 0,0; O Order file-text 1,0; L Order_line list-ordered 1,1; P Product box 0,1
O>C placed by :: An order points at a customer. The customer's name is stored once, over there.
L>O belongs to :: Each line belongs to one order. A foreign key makes an orphan line impossible.
L>P of product :: It points at the product too.
L>L qty > 0, price at sale :: The price is copied on purpose. It's a different fact: what they paid that day.
P>P price changes :: Raising the price today doesn't rewrite last year's orders.

== index | 2 | Indexes
what: Without an index, the database reads the whole table to find your row. An **index** is a sorted copy of a few columns with pointers back to the rows, like the index of a book.
Order matters. An index on `(user_id, created_at)` finds one user's rows, already sorted by date. It's of little help if you only search by `created_at`, just as a phone book sorted by surname is no help with first names.
Indexes aren't free. Every write must update each of them, and they take space.
know: A list that scrolls well with 100 test rows and crawls with a real user's 50,000 is often a missing index, not a slow phone.
ai: It either forgets the index, or adds one for every column. The first is slow to read. The second is slow to write, and the database may ignore most of them.
do: Fill a table with a million rows. Run one query with `EXPLAIN ANALYZE`, add an index and run it again. Then wrap the column in a function, such as `lower(email)`, and explain why the index stopped helping.
q: Your index is on `(country, city)`. Which can use it well: search by country, by city, or by both?
a: By country, and by both. City alone can't use it well, because the index is sorted by country first and the cities are scattered across it.
got: You can read a slow query and suggest one index, with its column order and its cost.
ref: Use The Index, Luke | https://use-the-index-luke.com/
ref: PostgreSQL: multicolumn indexes | https://www.postgresql.org/docs/current/indexes-multicolumn.html
sim: index

== plans | 0 | Query plans and N+1
what: SQL says what you want, not how to get it. The database's **planner** picks the how, using statistics about your data. `EXPLAIN` shows you its choice.
Two problems cover most slow pages. A **full scan** where an index should be. And **N+1**: one query for a list, then one more for every item in it. Each is fast, and there are 101 of them.
know: N+1 is an app calling `/users/1`, `/users/2`, `/users/3` in a loop. Same mistake, closer to the data.
ai: It loves loops with a query inside, especially through an ORM, where the query is invisible: `order.customer.name` looks like plain field access.
do: Turn on query logging in any project and load one page. Count the queries. Get the number to stay the same whether the list has 10 items or 100.
q: A query was fast for a year and turned slow overnight, with no code change. What might have happened?
a: The planner changed its mind. The data grew or its statistics went stale, and it now picks a different plan. Compare `EXPLAIN` with what you expect, and refresh the statistics.
got: You check the number of queries and the plan before you blame the database.
ref: PostgreSQL: using EXPLAIN | https://www.postgresql.org/docs/current/using-explain.html
ref: Visualise a Postgres plan | https://explain.dalibo.com/
spot: This page is slow for big customers. Tap the line that hides the problem.
function orderPage(customerId):
  orders = db.query("SELECT * FROM orders WHERE customer_id = ?", customerId)
  for order in orders:
!    order.items = db.query("SELECT * FROM items WHERE order_id = ?", order.id)
  return render(orders)
=> One extra query per order. With 500 orders that's 501 round trips to the database. Fetch all the items in one query with `WHERE order_id IN (...)`, or use a join.

== tx | 2 | Transactions
what: A **transaction** groups several changes into one: all of them happen, or none do. Moving money means subtract here and add there. A crash between the two must not destroy money.
The promise is called **ACID**. **Atomic:** all or nothing. **Consistent:** your rules still hold. **Isolated:** others don't see half-done work. **Durable:** once it says "committed", it survives a power cut.
Durability comes from a **write-ahead log**: the change is written to a journal on disk before it's confirmed.
know: It's a batch write in a local database. On the server, thousands run at once, and that's where isolation starts to matter.
ai: It calls a partner's API or sends an email inside the transaction. The database can roll back. An email can't. Meanwhile the locks are held for as long as the partner takes.
do: Write a transfer as two updates with no transaction and kill the process between them. Look at the damage. Add the transaction and try again.
q: Your code commits, and then the server crashes before replying. What's true in the database, and what does the user believe?
a: The transfer happened: durable means durable. The user sees an error and may try again. A transaction protects your data, not the conversation. For that you need [[idem|idempotency]].
got: You can say exactly what is and isn't covered by a transaction in code you're reading.
ref: PostgreSQL: transactions tutorial | https://www.postgresql.org/docs/current/tutorial-transactions.html
ref: PostgreSQL: write-ahead logging | https://www.postgresql.org/docs/current/wal-intro.html
seq: S Server server; J Journal_(WAL) file-text; D Tables database
S>D BEGIN :: From here on, everything is provisional.
S>D A: 100 → 50 :: The first half. Nobody else can see it yet.
S#! crash here? :: Without a transaction, 50 has just disappeared. With one, the database undoes the first half when it recovers.
S>D B: 0 → 50 :: The second half.
S>J COMMIT :: The changes are written to the journal on disk.
J>S committed :: Only now is it a promise. Pull the plug and the journal replays it.
D# A = 50, B = 50 :: The total is still 100. That's the rule we were protecting.

== iso | 2 | Isolation levels
what: Perfect isolation would run transactions one at a time. That's slow, so databases offer weaker **isolation levels**, and most use a weaker one by default. PostgreSQL's default is **read committed**.
Weaker levels allow specific surprises:
- **Lost update:** two people edit the same thing and one edit vanishes.
- **Non-repeatable read:** you read twice and get two answers.
- **Write skew:** two transactions check one rule, change different rows, and break the rule together.
**Serializable** prevents them all. The price is that some transactions fail and must be retried.
know: Two phones edit the same note offline. Whoever syncs last wins, and the other edit silently dies. That's a lost update.
ai: It says "it's in a transaction, so it's safe". Being in a transaction doesn't stop a lost update at the default level. This is one of the most valuable things to know in a review.
do: Open two database terminals side by side. Reproduce a lost update at the default level, step by step. Fix it with `SELECT ... FOR UPDATE`, then with serializable plus a retry.
q: The rule is "one doctor must always be on call". Two doctors press "go off call" at the same moment. Each transaction checks that two are on call. What happens?
a: Both see two, and both leave. Nobody is on call. They changed different rows, so row locks on their own rows didn't help. That's write skew. Use serializable, or lock something that both must touch.
got: You can name the surprise that a given isolation level allows, and choose between a lock and a retry.
ref: PostgreSQL: transaction isolation | https://www.postgresql.org/docs/current/transaction-iso.html
ref: Jepsen: consistency models map | https://jepsen.io/consistency
seq: A Doctor_A user; D On-call_table database; B Doctor_B user
A>D how many on call? :: Transaction A begins and reads.
D>A 2 :: Two people. Safe to leave.
B>D how many on call? :: Transaction B begins at almost the same time.
D>B 2 :: It also sees two. A hasn't committed.
A>D A goes off call :: A changes only its own row.
B>D B goes off call :: B changes only its own row. No clash on any row, so nothing blocks.
D#! 0 on call :: Both commit. Each one was right alone, and together they broke the rule. This is write skew.

== ledger | 2 | Money and ledgers
what: Never store money as a floating-point number: `0.1 + 0.2` isn't exactly `0.3`. Use whole numbers of the smallest unit (cents) and keep the currency beside it.
Don't just overwrite a balance. Keep a **ledger**: a list of entries that only grows. In **double entry**, every movement is two entries that sum to zero. Money leaves one place and arrives in another.
The balance is then the sum of the entries. You can explain it, check it and rebuild it. To fix a mistake you add a correcting entry. You never erase.
know: It's event sourcing with real stakes. The screen shows a balance, and behind it is the list of everything that ever happened.
ai: It writes `balance = balance + amount` on a `double` column and calls it a wallet. It'll look right in the demo, and nobody will be able to explain a missing cent a year later.
do: Build a ledger with accounts and entries. Write a check that all entries sum to zero, then run random transfers against it in parallel. Every balance must be explainable from the entries.
q: A customer says 50 is missing. With only a balance column, what can you tell them? With a ledger?
a: With a balance, nothing. You know the number is 120, not why. With a ledger you can list each entry, find the one they mean and trace where it went.
got: You can explain why accountants stopped using erasers centuries ago, and what that means for your tables.
ref: Accounting for developers | https://www.moderntreasury.com/journal/accounting-for-developers-part-i
ref: Floating-point numbers, in plain language | https://0.30000000000000004.com/
arch: A Alice user 0,0; L Ledger file-text 1,0; B Bob user 0,1; F Fees box 1,1
A>L −50.00 :: Alice sends 50. An entry takes it from her account.
L>B +49.00 :: An entry gives 49 to Bob.
L>F +1.00 :: An entry gives 1 to the fee account. Fees are accounts too.
L>L sum = 0 :: −50 + 49 + 1 = 0. If a transfer doesn't sum to zero, refuse it.
B>L refund: −49.00 :: A mistake? Add opposite entries. History stays as it was.
L>A +49.00 :: Anyone can replay the list and get the same balances.

== dbchoice | 6 | Choosing a database
what: Start with a relational database. It's flexible, well understood, and handles more load than most products ever see. Leave it for a **reason you can state**.
- **Key-value** (Redis, DynamoDB): one key, one answer, very fast.
- **Document** (MongoDB): whole objects, read and written together.
- **Wide-column** (Cassandra): huge write volume, with queries known in advance.
- **Search** (Elasticsearch): text and filters. A copy, never the source of truth.
- **Vector:** "things similar to this".
The real question is not the data's shape. It's **how you'll read it** and **what must be correct together**.
know: You've chosen between preferences, SQLite and files on a phone. Same reasoning: how it's read, how big it gets, and what happens if it's half-written.
ai: It says "NoSQL because it scales". Ask it which query is too slow today, and at how many rows. It has no answer, because nobody measured.
do: Take three features (a cart, an activity feed, product search). For each, write its five most frequent queries first. Only then pick a store and defend it.
q: When is it right to keep the same data in two stores?
a: When the reads are truly different, such as orders in SQL and text search in a search engine. Name one as the truth, feed the other from it, and be able to rebuild the copy.
got: You can turn "which database?" into five questions about reads, writes and correctness.
ref: Designing Data-Intensive Applications (the book to own) | https://dataintensive.net/
ref: SQLite: appropriate uses | https://www.sqlite.org/whentouse.html
decide: Which store fits?
@1 Must several things change together, correctly?
Yes, like money, stock or bookings -> =**Relational.** Transactions and constraints are the whole point.
No -> 2
@2 Do you know every query in advance?
No, it will keep changing -> =**Relational.** Any question can be asked later. That's worth more than it sounds.
Yes -> 3
@3 What does the main read look like?
One key, one value, very often -> =**Key-value.** Decide what happens to the data if it restarts.
A whole object at once -> =**Document,** or a JSON column in your relational database.
Free text with filters -> =**Search engine,** fed from your main database.
"Things like this one" -> =**Vector search,** often as an extension of the database you already have.
Enormous numbers of writes, by time -> =**Wide-column or time-series.** Design the tables from the queries.

== migrate | 0 | Changing a live schema
what: You can't stop the world to rename a column. During a deploy, old and new code run **at the same time** against one database. Both must work at every moment.
The pattern is **expand, then contract**: add the new thing, write to both, copy the old data over, switch reads, and only then remove the old thing. Many small, boring steps, each one reversible.
Watch for locks too. Some changes lock a big table and stop every query behind them.
know: Room migrations run once per phone, with that phone's app stopped. Here thousands of users are inside the building while you move the walls.
ai: It writes one migration that renames the column, and one commit that updates the code. Between the two, every request fails.
do: Rename a column on a table under constant load, with zero failed requests. Write each step down first, together with how you'd undo it.
q: Which step in expand and contract can't be undone, and when should you do it?
a: Dropping the old column. Do it last, after every old copy of the code is gone and the new path has run long enough to trust. Waiting costs a little disk space.
got: You can turn any schema change into steps where stopping halfway is safe.
ref: Parallel change (Martin Fowler's site) | https://martinfowler.com/bliki/ParallelChange.html
ref: PostgreSQL: ALTER TABLE and its locks | https://www.postgresql.org/docs/current/sql-altertable.html
seq: O Old_code server; D Table database; N New_code server
D# add full_name, allow empty :: Expand. The old code doesn't notice.
N>D write name + full_name :: The new code writes both columns.
O>D write name :: Old copies are still running and still fine.
D# copy old rows in batches :: Fill the gaps slowly, so the table never locks for long.
N>D read full_name :: Switch the reads. You can still go back.
O# last old copy gone :: Wait until nobody uses the old column.
D# drop name :: Contract. The only step you can't undo, so it comes last.

== engines | 0 | How databases store data
what: Two families explain most behaviour.
A **B-tree** engine (PostgreSQL, MySQL) updates pages in place. Reads are steady and quick. Random writes cost more.
An **LSM tree** engine (Cassandra, RocksDB) collects writes in memory, saves them as sorted files and merges those later in the background. Writes are very fast. A read may have to check several files.
Both write to an append-only journal first, because appending is the cheapest safe thing a disk can do.
know: SQLite on the phone is a B-tree with an optional write-ahead log. Turning on WAL mode lets reads go on during a write. Same idea, same reason.
ai: It recommends a write-optimised store without mentioning what you give up: slower reads, background merging, and deletes that don't free space at once.
do: Write a toy key-value store: append each write to a file and keep a map from key to position. Kill it mid-write and make it recover. You'll have rebuilt the core of a real engine.
q: Why is deleting data in an LSM store strange?
a: Files aren't edited in place, so a delete is a new record that says "gone" (a tombstone). The old data stays until a merge. Many deletes can make reads slower for a while.
got: You can guess how a database will behave from its family alone.
ref: Designing Data-Intensive Applications | https://dataintensive.net/
ref: PostgreSQL: write-ahead logging | https://www.postgresql.org/docs/current/wal-intro.html
arch: W Write pencil 0,0; J Journal file-text 1,0; M Memory_table zap 0,1; F Sorted_files layers 1,1; R Read search 0,2
W>J append :: First a note in the journal, so a crash loses nothing.
W>M insert, sorted :: Then into a sorted table in memory. That's all, so writes are fast.
M>F full? save to disk :: When memory fills up, it's written out as one sorted file. Files never change after that.
R>M is it here? :: A read checks the newest place first.
R>F newest file, then older ones :: Then the files, one by one. This is the price of fast writes.
F>F merge :: In the background, files are merged and old values thrown away.
