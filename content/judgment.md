== trade | 6 | Trade-offs and decision records
what: There's no best architecture, only one that fits a situation. An engineer's answer sounds like: "I'd choose A because of X. It costs us Y. If Z changes, I'd switch to B."
Write that down in an **architecture decision record**: half a page with the context, the options, the decision and its consequences. Six months later it answers "why on earth is it like this?"
Weigh how hard a choice is to **reverse**. Reversible ones: decide fast. One-way doors: slow down.
know: You've chosen a state management library and lived with it for years. You know which reasons turned out to matter. Write those down next time.
ai: It gives a confident list of pros and cons with no weights. The weights come from your team, your users and your budget. Without them, any list can support any answer.
do: Write three decision records: one for a choice you made in the past, one for a choice you disagree with (argue for it fairly), and one for this map's project.
q: Two seniors disagree about a database, and both have good arguments. How do you move forward?
a: Find the hidden assumption they don't share, such as expected size, team skills or deadline. Agree on that, or test the riskiest point with a small experiment. Then write down what would make you change your mind.
got: You can argue well for the option you rejected.
ref: Documenting architecture decisions (Michael Nygard) | https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions
ref: ADR templates and examples | https://adr.github.io/
decide: How much care does this decision deserve?
@1 If it's wrong, how do you undo it?
An hour of work -> =**Just decide.** Discussing it costs more than being wrong.
A few weeks of work -> 2
Hardly at all: data, public API, security -> 3
@2 Can a small experiment show the answer?
Yes -> =**Run the experiment,** with a deadline and a question written down first.
No -> =**Write a short record,** let two people attack it, then decide.
@3 Must you decide now?
No -> =**Wait, and keep the option open.** You'll never know less than you do today.
Yes -> =**Slow down.** Write the options, the costs and the way out. Ask someone who has lived with it.

== frame | 0 | Framing the problem
what: AI is very good at answering. The value moves to **asking the right question**. A request usually arrives as a solution: "add a retry button". Your job is to find the problem beneath it: "payments fail on weak networks".
Ask what's happening now, who's hurt, how often, and how we'll know it's fixed. Then ask what happens if we do nothing. Sometimes that's the best plan.
A clear problem with numbers makes the solution small.
know: "Make the button bigger" is a symptom. You've already seen that the real problem was three screens earlier.
ai: It builds exactly what you asked for, quickly and politely, even if it's the wrong thing. It seldom says "are you sure you need this?"
do: Take the next five requests you get. Before starting, write one sentence for each: "We believe X is a problem for Y, because of Z". See how many survive.
q: Someone wants a real-time dashboard. What do you ask?
a: What will you decide when a number changes, and how fast do you need to decide it? If the answer is "in Monday's meeting", a daily email solves it at a hundredth of the cost.
got: People leave a talk with you with a smaller, clearer problem than they brought.
ref: The XY problem | https://xyproblem.info/
ref: Choose boring technology (Dan McKinley) | https://mcfunley.com/choose-boring-technology
seq: M Manager user; E Engineer user; D Data database
M>E add a retry button :: A request that is already a solution.
E>M what happens without it? :: Don't build yet. Ask about the problem.
M>E payments fail, users complain :: Closer. Still no size.
E>D which ones, how often? :: Go and look, rather than guess.
D>E 4% fail, nearly all on weak networks :: Now there's a number and a cause.
E>M retry automatically with a key :: A button would have moved the work to the user, and some would have paid twice.
E# goal: under 0.5% :: And everyone can tell when it's done.

== read | 0 | Reading a system you didn't build
what: Much of the job is understanding code that others, or a model, wrote. Reading is a skill with a method.
Start from the outside: what does it do, for whom? Run it. Then **follow one request** from the edge to the database and back. Ignore everything else.
Look at the data model early: tables lie less than comments. Use the history: `git log` and `git blame` tell you why. Write a small map as you go, and check it by predicting what a change will do.
know: Think of your first week in a large app codebase. You found your feet by following one screen, not by reading files from A to Z.
ai: It's an excellent guide here: ask it to trace a flow or explain a file. But check its story against the running system. It'll explain code that never runs with the same confidence.
do: Choose an open-source backend you use. In two hours, draw its main parts, follow one request and predict where a small change belongs. Then find a real commit that did it and compare.
q: You must change a function with no tests, and nobody knows it. What comes first?
a: Pin down what it does today with a few tests that record its current behaviour, odd parts included. Then change it. Now you can tell an intended change from an accident.
got: You can explain a strange codebase's main flow to its own team after a day.
ref: The architecture of open source applications (free book) | https://aosabook.org/en/
ref: The missing semester: the tools around the code (MIT) | https://missing.csail.mit.edu/
arch: R Run_it play 0,0; F Follow_one_request search 1,0; D Read_the_data_model database 1,1; H Ask_the_history git-branch 0,1; M Draw_a_map pencil 0,2; P Predict_a_change activity 1,2
R>F what does it do? :: Use it like a user before you read a line.
F>D where does it end up? :: One request, start to finish. Skip the rest.
D>H why is it like this? :: Tables show what the system believes. History shows why.
H>M write it down :: A rough drawing, with question marks where you're unsure.
M>P test yourself :: "If I change this, that will break." Then try it.
P>M wrong? fix the map :: A wrong guess is the most useful moment. That's where your picture and the system differ.

== coupling | 0 | Coupling, cohesion and simplicity
what: Two things are **coupled** when changing one forces a change in the other. **Cohesion** means that what changes together lives together. Most architecture advice is these two ideas in different clothes.
Good boundaries **hide decisions**. If only one module knows which payment provider you use, switching is one change, not forty.
Simple isn't the same as easy or short. A bit of repetition is often cheaper than the wrong shared abstraction.
know: A shared widget with fifteen flags, because each screen needed something slightly different: that's the wrong abstraction. Backends grow them too, with worse consequences.
ai: It adds layers, interfaces and factories because its examples had them. And it repeats the same logic in five files, since it didn't see the other four. You need an eye for both.
do: Take a module you know and list the last ten changes. How many files did each touch? Files that always change together want to live together.
q: Two functions look the same today. Should you merge them?
a: Only if they'd change for the same reason. If they look alike by chance, merging ties two unrelated things together, and the first new requirement adds a flag.
got: You can predict how many files a change will touch, and say what to move so it's fewer next time.
ref: Simple made easy (Rich Hickey, talk) | https://www.youtube.com/watch?v=SxdOUGdseq4
ref: The wrong abstraction (Sandi Metz) | https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction
arch: O Orders box 0,0; R Refunds box 0,1; S Subscriptions box 0,2; W Payments_wall shield 1,1; P Provider_A landmark 2,0; N Provider_B landmark 2,2
O!P direct call :: Every part talks to the provider directly.
R!P direct call :: Each one knows its error codes, its odd date format and its timeouts.
S!P direct call :: Changing provider now means changing everything. That's coupling.
+W build one wall :: Now put a single module in between.
O>W pay() :: Everyone asks for a payment, in our own words.
R>W refund() :: Nobody here knows who the provider is.
S>W pay() :: The decision is hidden in one place.
W>N translate :: Switching provider is now one change behind the wall.

== write | 0 | Writing and explaining
what: A design that nobody understands doesn't get built. As code gets cheap, **clear writing** becomes a main tool: for people, and for AI that works from your words.
Start with the point. Then the reason, then the detail. One idea per paragraph. Short words. A drawing with five boxes beats one with thirty.
Write for the reader who has two minutes and may disagree. Say what you don't know. It makes the rest more believable.
know: You've explained to a designer why an animation is expensive, without the word "rasterise". That's the skill.
ai: It writes smooth text that says little. If you can delete a paragraph and lose nothing, it was probably generated. Use it to criticise your draft, not to think for you.
do: Explain one topic from this map in 150 words to someone outside tech. Note where they stop you. Rewrite that part. Do this once a week, and publish some of it.
q: You have one minute with a director about a serious risk. What do you say?
a: What could happen, how likely it is, what it would cost, what you want and by when. Leave the technology out unless they ask.
got: Someone else can present your design correctly after reading it once.
ref: Google's technical writing courses (free) | https://developers.google.com/tech-writing
ref: Design docs at Google (Malte Ubl) | https://www.industrialempathy.com/posts/design-docs-at-google/
spot: A message to a director. Tap the line that should have come first.
Hi, quick update on the payments service.
We have been looking into the retry logic in the gateway client.
The library uses a fixed delay with no jitter, and the pool is small.
!If the bank is slow on payday, some customers will be charged twice.
We could look at several options, such as keys or a queue.
Let me know what you think!
=> The risk is buried in line four. Lead with it, then ask for something concrete: "On payday some customers could be charged twice. Fixing it takes a week. Can I start on Monday?"

== domain | 0 | Pick a domain and own the outcome
what: Generic code is getting cheap. Knowing **why** the code must be a certain way isn't. That comes from a field: payments, health, logistics, energy, security.
In a field you know its rules, its fraud, its laws, its odd exceptions and its people. A model has read about it. You've been there when it went wrong, and you can be **held responsible**.
Aim for a T: broad enough to talk to everyone, deep in one or two things. Mobile plus backend plus security is a rare mix.
know: You already have a deep leg: mobile. Few backend and security people really understand the device in the user's hand. Build out from it instead of starting over.
ai: It knows the textbook of every field and the reality of none. It doesn't know what your regulator said last month, or why the 2019 migration failed.
do: Choose one field. Read one incident report, one regulation and one book about it. Then list ten rules that a good engineer from outside would get wrong.
q: What makes someone hard to replace, if AI writes most of the code?
a: They decide what's worth building, notice what's missing, take responsibility when it fails, and are trusted by people who can't check the details themselves. Nobody can promise you a safe job. These are the parts that get more valuable as code gets cheaper.
got: People come to you with questions about the field, not only about code.
ref: Teach yourself programming in ten years (Peter Norvig) | https://norvig.com/21-days.html
ref: Collection of public post-mortems | https://github.com/danluu/post-mortems
arch: C Code cpu 0,0; M Mobile_depth smartphone 1,0; S Systems network 2,0; D Domain_knowledge landmark 0,1; X Security shield 2,1; Y You user 1,1; R Responsibility key 1,2
C>Y getting cheap :: Typing code is no longer rare. Reading and judging it is.
M>Y your deep leg :: You know the device, the network and the user. Keep that.
S>Y backend and design :: Add how the other half works, and you can own a feature from end to end.
X>Y breaking and defending :: Few people combine this with mobile.
D>Y why it must be so :: A field gives your decisions weight.
Y>R I'll own it :: Everything meets here. Someone has to say "this is safe to ship" and mean it.
