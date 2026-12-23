== mstate | 2 | State: one owner for each fact
what: Most app bugs are two places that disagree about one fact. The header says 3 unread messages, and the list shows 2.
For each fact, choose **one owner**. Everyone else reads from it or **computes** from it. A copy is a promise to update two places forever.
Ask three questions about any state: who owns it, who may change it, and how long does it live?
know: You've used several state libraries. They differ in how they carry changes around. This question comes before the library, and it's the same for all of them.
ai: It stores a list, the count of the list and "is the list empty" as three fields. Two of them can be computed, and will be wrong one day.
do: Take one screen of your app. Write every piece of state on a card, with its owner. Mark the ones that can be computed from others and delete them from the code.
q: A form shows the total of three amounts. Where does the total live?
a: Nowhere. It's computed from the three amounts whenever it's needed. If computing is slow, keep the result, but let it depend on its inputs, so it can't be out of date.
got: You can take any screen and list its real state. It's almost always shorter than the code says.
ref: Android: guide to app architecture | https://developer.android.com/topic/architecture?hl=en
ref: Flutter: ephemeral and app state | https://docs.flutter.dev/data-and-backend/state-mgmt/ephemeral-vs-app
spot: This screen will show a wrong number one day. Which line is the mistake?
class CartState {
  final List<Item> items;
!  int itemCount;
  final String? voucher;
  bool get isEmpty => items.isEmpty;
}
=> `itemCount` is a second owner for a fact the list already knows. Someone will add an item and forget the count. Compute it, the way `isEmpty` is computed.

== mflow | 2 | Data down, events up
what: Let state travel in **one direction**. The screen is drawn from the state. A touch becomes an **event**. One place turns the event into a new state. Then the screen is drawn again.
What you gain: for each state there's one picture, and for each change there's one cause. You can log it, replay it and test it without a screen.
The opposite is a screen where buttons change labels directly. After the tenth button, nobody knows how it got into this condition.
know: BLoC, Redux, MVI, Elm and "state goes down, events go up" in Compose are all this one circle with different names.
ai: It lets a widget call the network and change three other widgets. It works, and it leaves no single place where the rule lives.
do: Draw the circle for your send-money form: every state, every event, every arrow. Find one event that's possible in a state where it makes no sense. That's a bug you've already shipped.
q: Showing a one-time message, such as "Sent", fits badly into this model. Why, and what do you do?
a: State describes what is, and a message is something that happens once. If you keep it in the state, it shows again after a rotation. Make it state that gets used up: the screen shows it, then sends an event saying "shown".
got: You can add a feature by naming its states and events before you open the editor.
ref: Android: UI layer and one-way data flow | https://developer.android.com/topic/architecture/ui-layer?hl=en
ref: The Elm architecture | https://guide.elm-lang.org/architecture/
arch: U User user 0,0; S Screen smartphone 1,0; L Logic cpu 1,1; D Data database 1,2; T State file-text 0,1
U>S taps "Send" :: The screen decides nothing. It only reports.
S>L event: send(50) :: An event is a fact about what the user did, not an order to a label.
L>T state: sending :: One place decides what this event means now.
T>S draw it :: The button is off and a spinner turns. Nobody told the button directly.
L>D save the payment :: The slow part happens elsewhere.
D>L saved :: The answer comes back as one more event.
L>T state: sent :: The same single road, every time.
U!T change a label directly :: The forbidden shortcut. Now the picture and the state disagree.

== merr | 2 | Every screen has five states
what: A design shows the perfect screen. A real screen has at least five: **loading, empty, error, content** and **content that's old**. The last one is the most common on a phone and the most forgotten.
Make impossible states **impossible to write**. Three booleans for loading, error and data allow eight combinations, and most of them are nonsense. One type with five cases allows five.
An error message answers three questions: what happened, is my money or my work safe, and what can I do now?
know: Sealed classes exist for this. The compiler tells you when you forgot a case.
ai: It writes the perfect case and a red "Something went wrong". Ask for the other four states in the first sentence.
do: Take five screens of an app you like and force each state, with airplane mode and an empty account. Count how many of the 25 were really designed.
q: The list shows yesterday's data and the refresh fails. What should people see?
a: Yesterday's data, a quiet note that it's from yesterday, and a way to try again. Replacing useful content with an error screen takes away something they had.
got: You ask for the missing states in the design meeting, before anyone writes code.
ref: Android: the UI layer and its state | https://developer.android.com/topic/architecture/ui-layer?hl=en
ref: Making impossible states impossible (Richard Feldman, talk) | https://www.youtube.com/watch?v=IcgmSRJHu_8
decide: What should the screen show now?
@1 Do you have any data to show, even old data?
Yes -> 2
No -> 3
@2 Did the last refresh work?
Yes -> =Content. If a refresh is running, a small sign is enough. Don't cover the content.
No -> =Content, with a note about its age and a way to try again. Never replace it with an error screen.
@3 Is the first load still running?
Yes -> =Loading: placeholders in the shape of the content, so nothing jumps later.
No -> 4
@4 Did it fail, or is there really nothing?
It failed -> =Error: what happened, whether their work is safe, and one button that helps.
There's nothing -> =Empty: say what will be here one day, and offer the first step.

== mlayers | 2 | Layers and boundaries
what: A boundary is a promise about who may know whom. The classic split has three layers: the **screen** shows, the **domain** decides, the **data** layer fetches and stores.
The rule that matters: **knowledge points inward**. The screen knows the domain. The domain knows nothing about screens, HTTP or databases.
More layers aren't better. A layer that only passes calls along is a toll booth with no road behind it.
know: You've worked in packages called `domain` and `data`. The test for them is simple: could you replace the server without touching the screen?
ai: It creates a use case, a repository, an interface and a mapper for a call that reads one setting. It copies the pattern, not the reason.
do: Pick a feature and draw an arrow for every import between its files. Any arrow from the inside to the outside is a finding. Fix one.
q: The server renames a field. How many files should change?
a: One: the place that translates the server's answer into your own model. If the server's names appear in your screens, every rename is a tour of the app.
got: You can defend each layer in your app with an example of a change it made cheap, or remove it.
ref: Android: recommended app architecture | https://developer.android.com/topic/architecture/recommendations?hl=en
ref: Flutter: architecture guide | https://docs.flutter.dev/app-architecture/guide
arch: S Screen smartphone 0,0; V Screen_logic layers 1,0; D Domain_rules cpu 1,1; R Repository box 1,2; N Server_API globe 0,2; B Local_database hard-drive 2,2
S>V "the user tapped Send" :: The screen knows its logic, and nothing further.
V>D may this payment happen? :: The rule lives in the middle, where a test can reach it without a phone.
D>D limit, balance, recipient :: Pure decisions. No HTTP, no widgets, no database.
D>R save this payment :: The domain says what it needs. It doesn't know how it's done.
R>B write it locally :: The repository chooses where things live.
R>N send it later :: And translates between your words and the server's words.
D!S show an error dialog :: An arrow pointing outward. Now the rule can't run without a screen.

== mnav | 0 | Navigation, back and deep links
what: Navigation is state: a stack of places. The screen on top is what people see. **Back** takes one off.
It gets hard at three points: the app can start **in the middle** (from a link or a notification), the system can **remove and restore** it, and "back" may mean different things for different people.
Make each place reachable from an **address** alone, with ids and not whole objects. Then links, restoring and testing are the same thing.
know: Passing a full object to the next screen is comfortable, until a notification needs to open that screen and has only an id.
ai: It adds a deep link that opens the right screen with an empty stack below. One "back" and the app closes.
do: List every screen of your app and write an address for each. Open five of them cold from the command line. Press back in each and see where you land.
q: A notification opens a payment. The user presses back. Where should they land?
a: Usually on the place that contains it, such as the payment list, and then home. Build that stack when you handle the link. If they were already inside the app, some teams return them to where they were. Decide it once and write it down.
got: Any screen in your app can be opened cold from an address, with a sensible way back.
ref: Android: principles of navigation | https://developer.android.com/guide/navigation/principles?hl=en
ref: Flutter: deep linking | https://docs.flutter.dev/ui/navigation/deep-linking
seq: N Notification mail; A App smartphone; L Login lock; P Payment file-text
N>A open /payments/81 :: The app isn't running. It starts because of this link.
A# read and check the address :: It came from outside. Is 81 a number? Does this place exist?
A>L nobody is logged in :: Keep the wanted address and ask for login first.
L>A done :: Now go back to what they wanted.
A# build: Home, Payments, 81 :: The stack below is made by hand, so "back" makes sense.
A>P show payment 81 :: Loaded by its id. The server checks whether it's really theirs.
P>A back :: They land on the list of payments, not on the home screen of the phone.

== mmod | 0 | Modules and build time
what: Splitting an app into modules buys three things: **faster builds** (only changed parts are compiled), **real boundaries** (the compiler says no) and **teams that don't trip over each other**.
Split by **feature**, not by kind. "Payments" changes together. "All the view models" never does.
Keep the graph **flat**. When a small shared module changes, everything above it is built again, so a module called "common" becomes the slowest one in the house.
know: Separate packages inside one repository are this idea. If feature A imports feature B and B needs A, the split is in the wrong place.
ai: It suggests 25 modules for an app with two developers. Every boundary costs work, and here nobody needs it yet.
do: Draw your module graph. Change one line in the most shared module and time the build. Then change one line in a feature and compare.
q: Feature A needs to open a screen from feature B without importing it. How?
a: Through an address or a small interface in a shared module, and the app at the top connects both. A knows "open payment 81", not the class that does it.
got: You can say which change should be fast to build, and show that it is.
ref: Android: guide to modularization | https://developer.android.com/topic/modularization?hl=en
ref: Software architecture guide (Martin Fowler) | https://martinfowler.com/architecture/
arch: A App smartphone 1,0; P Payments landmark 0,1; H History clipboard-list 1,1; L Login key 2,1; U Shared_UI layers 0,2; D Shared_data database 2,2
A>P puts features together :: Only the top knows all of them.
A>H and another :: Features don't know each other.
A>L and another :: So three teams can work without waiting for each other.
P>U buttons and colours :: Small and stable things are shared.
H>D stored payments :: Shared data has one owner.
P!H open the list directly :: A feature importing a feature. Soon they build, break and ship only together.
A>H "open /history" for Payments :: The same wish, sent through the top as an address.

== mdi | 0 | Handing things in
what: A class that creates its own network client can't be tested without a network. A class that **receives** one can be given a fake. That's all of **dependency injection**.
The rest is bookkeeping: who creates what, and how long it lives. Per app (database), per login (the user's session), per screen (its logic).
Lifetimes are where the bugs are. Something that lives longer than the login keeps the **last user's data** for the next one.
know: Constructor parameters are dependency injection. A container or a service locator is only a helper on top.
ai: It reaches for a global lookup inside every class. It's short, and it hides what a class really needs until the test fails.
do: Find a class in your app that creates its own clock, network or storage. Hand them in instead. Then write the test that wasn't possible before.
q: User A logs out and user B logs in on the same phone. B sees A's name for a second. What happened?
a: Something that holds the user lives as long as the app, not as long as the login. Tie everything about a user to a session object and throw the whole session away at logout.
got: You can name the lifetime of every shared object in your app, and what ends it.
ref: Android: dependency injection explained | https://developer.android.com/training/dependency-injection?hl=en
ref: Inversion of control containers (Martin Fowler) | https://martinfowler.com/articles/injection.html
spot: Why can't this class be tested? Find the line.
class LimitChecker {
  final PaymentStore store;
  LimitChecker(this.store);
  bool allowed(int amount) {
!    final today = DateTime.now();
    return store.sumOf(today) + amount <= 5000;
  }
}
=> The clock is created inside. You can't test midnight, a month's end or another time zone. Hand in a clock the way the store is handed in.

== mforms | 0 | Forms people can finish
what: Forms are where money is made and where people give up. Every field is a question, so first ask fewer.
- The right **keyboard** for each field, and let the phone **fill in** what it knows.
- Check a field when people **leave it**, not at the first letter.
- Say what's wrong and how to fix it, **next to the field**.
- Keep what they typed, whatever happens.
The server checks everything again. The form is for comfort.
know: You've typed a card number on a phone where the keyboard covers the button. Somebody shipped that after testing it on an emulator with a real keyboard.
ai: It checks names with a pattern that refuses "O’Connor", "Nguyễn" and people with one name.
do: Fill in your own longest form with one thumb, in sunlight, while walking. Write down every moment of annoyance. Fix the top three.
q: Should you clear the form when sending fails?
a: Never. Keep every field, say what failed, and let them send it again with one tap. Retyping is the moment people leave.
got: Someone who has never seen your form finishes it without a question.
ref: web.dev: learn forms | https://web.dev/learn/forms
ref: Ten guidelines for errors in forms (NN/g) | https://www.nngroup.com/articles/errors-forms-design-guidelines/
bars: One example form: how many of 100 people are still there | people
Open the form | 100 | everyone starts with good will
After the 4th field | 88 | short and easy questions first
After "create a password" | 64 | rules shown only after a mistake
After an error that cleared the form | 41 | nobody types it twice
Finished | 37 | the design lost more people than the price did

== mplat | 0 | Native, cross-platform or web?
what: There's no best answer, only a price list.
- **Native twice:** the best fit with each system, new features on day one, and two teams that drift apart.
- **Shared screens** (Flutter and others): one team and one look. You wait for bridges to new system features and carry an engine with you.
- **Shared logic, native screens** (Kotlin Multiplatform and others): the rules once, the screens twice.
- **Web in an app:** change it any time, weakest feel.
Ask what will hurt in **three years**: hiring, upgrades, or missing features?
know: You know one side of this well. That makes you useful in the discussion, and biased in it.
ai: Asked which is best, it gives a balanced table. It doesn't know your team, your users' phones or your next two years. Those decide.
do: Write a one-page recommendation for a made-up bank with six developers, and one for a camera app. They should come out differently. If they don't, you're advertising.
q: "Cross-platform saves half the cost." What do you ask?
a: Half of which cost? Screens are shared. Testing on two systems, store releases, permissions, push and system upgrades still come twice. The saving is real, but it's smaller than half.
got: You can argue for a choice you wouldn't make yourself, fairly.
ref: Kotlin Multiplatform: what it shares | https://kotlinlang.org/docs/multiplatform/kmp-overview.html
ref: Flutter: architectural overview | https://docs.flutter.dev/resources/architectural-overview
decide: Which way would you lean?
@1 Is the app mostly about one system's newest features, such as camera, widgets or watch?
Yes -> =Native. You'd spend your time building bridges otherwise.
No -> 2
@2 Do you have two strong native teams already?
Yes -> =Stay native, and share the rules if they drift apart. A rewrite must bring more than one language.
No -> 3
@3 Does the content change daily, and is a simple feel enough?
Yes -> =Web, perhaps inside a thin app. Check the store rules about apps that are only a website.
No -> =Shared screens. One team, one look, one place to fix a bug. Keep one person who knows each system well.

== mdesignsys | 0 | Design systems
what: A design system is a shared language: **tokens** (named colours, sizes, spaces), **components** (button, field, dialog) and **rules** for using them.
Name tokens after their **job**, not their look. `surface-warning` survives dark mode and a new brand. `yellow-200` doesn't.
A component is finished when it has all its states: normal, pressed, focused, disabled, loading and error, with long text and large text.
know: Your theme file is the start of one. A colour written directly into a widget is a hole in it.
ai: It invents a new shade and a new radius for every screen, unless you give it the tokens and say "only these".
do: Collect every colour and text size in your app with a search. Count them. Group them into at most a dozen named jobs.
q: Two teams need a button that's slightly different from the shared one. What do you do?
a: Ask why. If there's a real new job, add a variant with a name for that job, for everyone. If it's taste, say no. A component with 30 options isn't shared any more.
got: A new screen in your app can be built without choosing a single colour.
ref: Material Design: tokens | https://m3.material.io/foundations/design-tokens/overview
ref: W3C community group: design tokens | https://www.designtokens.org/
arch: R Raw_values pencil 0,0; T Tokens key 1,0; C Components box 2,0; S Screens smartphone 2,1; D Dark_mode layers 0,1; B New_brand star 1,1
R>T blue-600 becomes "action" :: A value gets a job.
T>C the button uses "action" :: The component never names a colour.
C>S screens use the button :: And the screen never names one either.
D>T "action" is lighter at night :: Dark mode changes the meaning of the tokens, in one place.
B>T "action" is green now :: A new brand is a new table of values, not a new app.
R!S #1a73e8 in a screen :: One shortcut, and this screen keeps the old blue forever.

== mlegacy | 0 | Changing an old app safely
what: Most work is on code that somebody left. The rewrite is tempting and usually fails: the old app keeps moving while you copy it, and half its rules are written down nowhere.
The patient way is the **strangler fig**: put a boundary around one piece, build the new piece behind it, move traffic over in small steps, delete the old piece. Repeat.
Before you change code you don't understand, **pin down what it does today** with a test, even if today's behaviour is odd.
know: You've met code that everyone is afraid to touch. The fear is information: nobody knows what it does, and there's no test to tell you.
ai: It rewrites a strange-looking `if` into something clean. That `if` was a fix for one bank's servers in 2021.
do: Take the ugliest file you know. Write tests for what it does now, without changing it. Then change one thing and see what the tests say.
q: How do you know the old part can be deleted?
a: Measure it. Count its uses in production, on all app versions still alive. When the count has been zero for a while, delete it. On phones that takes longer than on servers, because old versions stay.
got: You've replaced a piece of a living app, and no user noticed.
ref: Strangler fig application (Martin Fowler) | https://martinfowler.com/bliki/StranglerFigApplication.html
ref: Is high quality software worth the cost? (Martin Fowler) | https://martinfowler.com/articles/is-quality-worth-cost.html
arch: U App_screens smartphone 1,0; B Boundary git-branch 1,1; O Old_part box 0,2; N New_part star 2,2; M Numbers activity 2,1
U>B screens ask the boundary :: Step one changes no behaviour. It only gives you a place to stand.
B>O everything goes to the old part :: Still the same app. Ship it.
+N build the new part :: Behind the boundary, with nobody using it yet.
B>N 1% goes to the new part :: A flag decides, so you can go back in seconds.
N>M compare the results :: Same answers? Same speed? Differences are rules nobody wrote down.
B>N 100% :: Only after the numbers agree.
B!O delete it :: The best part. If you never delete, you now have two old systems.
