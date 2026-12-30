== mstate | 2 | State: one owner for each fact
what: Most app bugs are two places that disagree about one fact. The header says 3 unread messages, and the list shows 2.
For each fact, choose **one owner**. Everyone else reads from it or **computes** from it. A copy is a promise to update two places forever.
Ask three questions about any state: who owns it, who may change it, and how long does it live?
know: You've used several state libraries. They differ in how they carry changes around. This question comes before the library, and it's the same for all of them.
part: What counts as state
State is everything that can change while the app runs and that the screen depends on. A good test: if someone wiped the screen, what would you need to draw exactly the same one again?
For the home screen of a wallet app that's the balance, the list of payments, the selected tab, and perhaps the word someone typed into the search field. The colour of a button isn't state, because it never changes. "There are no payments yet" isn't state either. You can see it from the list.
That last case is the interesting one. It's true, and you still shouldn't store it.
part: How two copies drift apart
Say the header stores its own number of unread messages. On the day you write it, the number is right. It stays right only if **every** piece of code that changes the list also changes the number.
At first there's one such piece: the user opens a message. Then a colleague adds "mark all as read". Then a push message adds a new one, a refresh replaces the whole list, and a double tap marks the same message twice. Each of them has to remember the number. The compiler doesn't check it, and nothing crashes when one forgets.
That's what makes these bugs expensive. The report says "sometimes the number is wrong", with no error and no line to look at.
film: The header that kept its own number
H box 2,4 44x40 Header
b chip 6,20 36x18 3 unread
s icon:server 12,58 24x36 Server
L box 54,4 44x92 Message list
x fill 58,18 36x15 Ana: new
y fill 58,37 36x15 Ben: new
z fill 58,56 36x15 Cam: new
~n fill 58,75 36x15 Dan: new
> b hot :: Three unread messages. The header keeps the number 3 in a field of its own.
> x hot "Ana: read"; b "2 unread" :: You open Ana's message. This code remembers both places: the list and the number.
> x dim; b plain; s hot; n show hot :: A new message arrives. This code only adds to the list. Nobody told its author about the number.
> s plain; n plain; b bad; L bad :: The list has three unread messages. The header says 2. Nothing crashed, so nobody notices for weeks.
> L plain; H "Header counts"; b good "3 unread" :: Now the header stores nothing. It counts the list each time it's drawn.
> y dim "Ben: read"; b "2 unread" :: Any code may change the list now. The header can't be wrong, because there's nothing left to forget.
part: One owner, and everyone else asks
The cure is a rule: each fact has **one owner**. The owner stores the value and is the only one that may change it. Everyone else gets a view to read, and a function to ask for a change. Android's guide calls this the **single source of truth**.
In Dart it can look like this:
``` Dart
class Inbox extends ChangeNotifier {
  final List<Message> _all = [];
  List<Message> get all => List.unmodifiable(_all);
  int get unread => _all.where((m) => !m.read).length;

  void markRead(String id) {
    _all.firstWhere((m) => m.id == id).read = true;
    notifyListeners();
  }
}
```
- `_all` is private. It's the fact, and it exists once.
- `all` hands out a list that refuses changes, so nobody can add to it behind the owner's back.
- `unread` is a **derived value**. It looks like a field from outside, but it's computed from the fact on every read.
- `notifyListeners()` tells the readers to look again. State libraries differ mostly in this step.
Kotlin does the same with a private `MutableStateFlow` that's shown to others as a `StateFlow`. SwiftUI does it with a private `@State` in the owner, and a plain `let` in the views that only read.
Is computing too slow, for example for 20,000 payments? Then keep the result, but tie it to its inputs, so that a new input throws the old result away. In Compose that's `remember(payments) { total(payments) }`. It's still a derived value, and now the tool guards it.
quiz: Where do you store the number of unread messages?
- In the header, which shows it :: Then every piece of code that changes the list has to remember the header as well.
* Nowhere. You count them in the list. :: The list is the fact. A number computed from it can't disagree with it.
- In the list and in the header, to be safe :: Two copies drift apart as soon as one piece of code forgets one of them.
part: Where should the owner live?
Put the fact in the **lowest place that's above everyone who needs it**. Apple and Android both give this rule for their own toolkits.
If it sits too low, a neighbour can't reach it and makes a copy. If it sits too high, code that has nothing to do with it can change it, and it lives longer than it should.
- **The selected tab** belongs to the widget that shows the tabs. Flutter calls this **ephemeral state**, and a simple `setState` is enough.
- **The amount in the send form** belongs to the logic of that screen, because the field, the button and the fee line all need it.
- **The balance** belongs to a repository, a class that looks after one kind of data for the whole app, because several screens show it.
film: Moving a fact up to its owner
S box 18,4 64x40 Send screen
F box 2,54 44x42 Amount field
B box 54,54 44x42 Send button
~u chip 30,20 40x18 amount 80
a chip 4,72 40x18 amount 50
~c chip 56,72 40x18 copy: 50
> a hot :: The amount lives inside the field, because that's where people type it.
> a plain; c show hot :: The button needs it too, to know whether it may be pressed. It can't look into its neighbour, so somebody passes it a copy.
> a hot "amount 80"; c bad :: The user changes 50 to 80. The button still works with 50.
> a hide; c hide; u show hot :: So move the fact up, to the closest place that's above both. There's one amount again.
> u plain; a show good "shows 80"; c show good "checks 80" :: The field and the button are handed the value. Neither of them stores it.
> a hot "typed 90"; u hot "amount 90"; c "checks 90" :: Typing asks the owner for a change. The owner changes, and everyone below sees the same number.
quiz: Several screens show the balance. Where does it belong in your app?
- In the home screen :: The other screens can't reach it there, so they make copies.
- In each screen that shows it :: Then several places can disagree about one fact.
* In a repository above all of them :: That's the lowest place above everyone who needs it.
part: How long does it live?
The third question is the lifetime, and each owner answers it by where it is. A value in a widget goes away with the widget. A value in the screen's logic goes away with the screen. A value in a repository lives until the process ends, and only a value on disk survives that. More on this in [[mdeath|process death and saved state]].
Two typical bugs are lifetimes that don't fit. A half-typed form that's gone after a phone call lived too short. A user's name that's still there after logout lived too long.
There's one more owner outside your app: the **server**. It owns the balance. What your app has is a copy, and that's fine if you treat it as one. Remember when you got it, and never do sums on it as if it were the truth. [[mcache|Show old, fetch new]] continues there.
part: A worked example
The first version of a wallet's home screen has seven fields: `payments`, `paymentCount`, `isEmpty`, `filter`, `filteredPayments`, `totalSpent` and `isLoading`. Ask of each: can I compute it from the others?
1. `paymentCount` is `payments.length`. Delete it.
2. `isEmpty` is `payments.isEmpty`. Delete it.
3. `filteredPayments` follows from `payments` and `filter`. Make it a getter.
4. `totalSpent` is a sum over `payments`. Make it a getter too.
5. `payments`, `filter` and `isLoading` can't be computed from anything else. They stay.
Three facts are left out of seven. A new payment used to need five updates: the list, the count, the empty flag, the filtered list and the total. Now it needs one.
Then give the three an owner. `payments` goes to the repository, because the history screen shows them too. `filter` and `isLoading` belong to this screen and may disappear with it.
part: Common mistakes
- **Copying a parameter into a field.** In Flutter, `initState` runs once. If it copies `widget.balance` into a field, a new balance from the parent never arrives. Read `widget.balance` directly in `build`.
- **Handing out the real list.** If a getter returns `_all` itself, any screen can add to it, and no reader is told. Return an unmodifiable view.
- **Putting everything into one global store.** Then the selected tab lives as long as the login, and every screen can change it. Start low, and move a fact up when a second reader appears.
- **Fixing the copy instead of removing it.** The number is wrong, so somebody adds one more line that updates it. The next path will forget it again.
ai: It stores a list, the count of the list and "is the list empty" as three fields. Two of them can be computed, and will be wrong one day.
do: Make this bug, then make it impossible. You need only a browser with dartpad.dev.
1. Run this program:
``` Dart
class Inbox {
  final read = [false, false, false];
  int unread = 3;
  void open(int i) {
    read[i] = true;
    unread--;
  }
}
```
``` Dart, below it
void main() {
  final inbox = Inbox();
  inbox.open(0);
  inbox.open(0); // the same message again
  print('list: ${inbox.read.where((r) => !r).length}');
  print('badge: ${inbox.unread}');
}
```
You'll see `list: 2` and `badge: 1`. Opening a message twice was enough.
2. Delete the line `unread--;` and replace the field with a getter: `int get unread => read.where((r) => !r).length;`. Run it again. Both lines say 2, and they'll agree after any change you add.
3. Now look for candidates in your own app. This lists fields that are often copies:
``` In your project folder
grep -rnE "(int|bool) \w*([cC]ount|[tT]otal|[eE]mpty)" lib
```
4. For each hit, ask whether you can compute it from another field. If you can, turn it into a getter and delete every line that updated it.
q: A form shows the total of three amounts. Where does the total live? And what do you do if computing it gets slow?
a: It lives nowhere. The three amounts are the facts, and the total is computed from them whenever it's needed. If you stored it, each code path that changes an amount would have to remember the total as well.
If computing is slow, you may keep the result, but tie it to its inputs. When an amount changes, the old result is thrown away by itself, so it can't be out of date.
got: You can take any screen, name its real facts, and say for each one who owns it and when it goes away. The list is almost always shorter than the code says.
ref: Android: guide to app architecture | https://developer.android.com/topic/architecture?hl=en
ref: Flutter: ephemeral and app state | https://docs.flutter.dev/data-and-backend/state-mgmt/ephemeral-vs-app
ref: Apple: managing user interface state | https://developer.apple.com/documentation/swiftui/managing-user-interface-state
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
part: How a screen gets confused
The obvious way to build a screen is to let each button do its work directly. The Send button switches itself off, shows a spinner, hides the old error and calls the server. When the answer comes, another piece of code hides the spinner and shows a green label.
With one button that's fine. Then come a Cancel button, a timeout and a refresh. Each of them switches some parts on and off, and each has to know what the others did before. One forgotten line, and the spinner turns forever, or the button stays off after an error.
The real trouble is this: what you see is now the sum of **everything that ever happened** on this screen, in that order. You can't look at one place and say what the screen should show. And to repeat a bug, you'd have to repeat the whole history.
part: The circle
The cure is to cut those direct connections. There's one road, and it goes in a circle. It has four stations.
1. **State** is a description of the screen at this moment, such as "editing, amount 50". It's plain data.
2. The **screen** is drawn from the state. The same state always gives the same picture.
3. An **event** says what happened: "Send was tapped". It's a report, not an order. The screen doesn't know what will follow.
4. The **logic** takes the current state and the event, and answers with the next state. Then the screen is drawn again.
Android's guide calls this **unidirectional data flow**: state flows down, events flow up.
The word "current" in point 4 matters. The same event can mean different things in different states. Watch what happens to a double tap.
film: One road for every tap
S box 2,4 36x92 Screen
b chip 5,40 30x18 Send
L icon:cpu 68,4 28x36 Logic
T box 50,52 48x44 State
t chip 53,70 42x18 editing 50
~e chip 39,12 28x18 send 50
> t hot :: The form is filled in. The state says "editing", so the screen draws an active Send button.
> t plain; b hot; e show hot :: The user taps Send. The screen decides nothing. It reports an event.
> e hide; b plain; L hot; t hot "sending 50" :: The logic looks at the state and the event. Its answer is a new state.
> L plain; t plain; b dim "wait" :: The screen is drawn again from the new state. The button is off now, and nobody told it directly.
> e show bad "send 50" :: The finger was faster than the drawing. A second tap is already on its way.
> e "ignored"; L hot :: In the state "sending", this event makes no sense. The logic keeps the state as it is. One payment, not two.
> e hot "server: yes"; t good "sent"; b plain "done" :: The server's answer is an event too. It takes the same road as a finger.
quiz: Someone taps Send. What should the screen itself do?
* Report "Send was tapped" :: An event is a report, not an order. The logic decides what follows.
- Turn the button off and show a spinner :: Then buttons change the screen directly, and soon nobody knows how it got that way.
- Change the state to "sending" :: The screen only reads the state. The logic makes the next one.
part: Why the state is replaced and never edited
In step 4 the logic doesn't change the old state. It makes a **new object** and leaves the old one alone. An object that never changes after its creation is called **immutable**.
That's cheap: a few small fields per change. You get three things for it.
- Nobody can change the screen from the side. A widget that holds the state can only read it.
- There's no half-finished picture. The screen sees the old state or the new one, never a mixture.
- You can compare and keep states. "What changed?" becomes a simple comparison, and a list of the last ten events in a crash report tells you how the user got there.
The framework then works out which parts of the screen have to be painted again. In Flutter, the lesson [[ftree|three trees]] shows how.
part: Slow work takes the same road
The network answers late. If that answer changes the screen directly, you have your first shortcut back.
So the logic sets the state to "sending", starts the call, and waits for nobody. When the answer arrives, it goes in as an event, like a tap. The logic looks at the current state again. If the user has left the form in the meantime, the event makes no sense any more and is dropped. [[mstale|Late answers, wrong screen]] is about exactly that moment.
Not everything needs the whole circle. Whether a card is folded open concerns only the card. Android's guide lets the screen handle such things itself. The circle is for facts with a rule behind them.
part: Things that happen once
State describes what **is**. A short message such as "Sent" is something that **happens**, and then it's over. If you simply put it into the state, it stays there after it has gone from the screen.
Then something draws the screen again. On native Android, turning the phone builds the screen anew, while the logic and its state survive. In Flutter, a turn doesn't do that by default. There, any other change of the state is enough: the new state still carries the old message, and your listener shows it again.
The way out is to make the message state that gets **used up**. The screen shows it, then reports "shown", and the logic removes it.
film: The message that came back
S box 2,4 46x92 Screen
~m chip 5,66 40x18 Sent
T box 52,4 46x46 State
t chip 55,22 40x20 message: Sent
r icon:refresh-cw 60,58 28x36 Turn
~e chip 53,64 44x18 event: shown
> r hide; t hot; m show hot :: The payment worked. The logic writes the message into the state, and the screen shows it.
> t plain; m hide :: After a few seconds the message disappears from the screen. The state still says it should be there.
> r show hot; S "New screen" :: The user turns the phone. Android builds the screen again from the same state.
> r plain; t bad; m show bad :: The message is back. Now the user believes that they've paid twice.
> r hide; t plain; m hot; S "Screen" :: Again, with one more step. The state has a message, and the screen shows it.
> e show hot; m plain; t dim "no message" :: The screen reports that the message was shown. The logic takes it out of the state.
> e hide; m hide; r show hot; S "New screen" :: The phone may turn as often as it likes. There's no message in the state, so none comes back.
quiz: You put the message "Sent" into the state and leave it there. What happens?
- It's never shown. :: It is shown. The trouble comes afterwards.
- It disappears by itself. :: It may leave the screen, but it stays in the state.
* It's shown again later. :: Every new drawing still carries it. So the screen reports "shown", and the logic removes it.
part: A worked example
Here's the whole logic of a small send form. First, everything that can **be**:
``` Dart
sealed class SendState {}
class Editing extends SendState {
  Editing(this.amount, [this.problem]);
  final int amount;
  final String? problem;
}
class Sending extends SendState {
  Sending(this.amount);
  final int amount;
}
class Sent extends SendState {}
```
Then everything that can **happen**:
``` Dart
sealed class SendEvent {}
class Typed extends SendEvent {
  Typed(this.amount);
  final int amount;
}
class SendTapped extends SendEvent {}
class Accepted extends SendEvent {}
class Refused extends SendEvent {}
```
And the one place where the rules live:
``` Dart
SendState next(SendState now, SendEvent e) =>
    switch ((now, e)) {
  (Editing(), Typed t) => Editing(t.amount),
  (Editing s, SendTapped()) when s.amount > 0 =>
    Sending(s.amount),
  (Sending(), Accepted()) => Sent(),
  (Sending s, Refused()) =>
    Editing(s.amount, 'Not sent. Try again.'),
  _ => now, // makes no sense in this state
};
```
Three states and four events make twelve pairs. Four of them mean something. The last line catches the other eight, and the double tap is one of those. In the version with direct changes, you'd have to find these eight by accident.
Look at `Refused` too. The amount goes back into the form, so the user doesn't type it again. That's a decision you can now read in one line.
part: Common mistakes
- **Events that give orders.** `ShowSpinner` or `DisableButton` moves the decision back into the screen. Name what happened: `SendTapped`.
- **A shortcut for a small case.** One widget changes another "just this once". From then on the picture and the state disagree. If something on screen has no cause in the state, look here.
- **Changing the old state object.** If you add to a list inside it, the old and the new state are the same object. Kotlin's `StateFlow` ignores a value that's equal to the last one, so the screen doesn't move. Make a new list.
- **Work inside the drawing code.** Drawing can happen many times a second. A network call in `build` or in a composable starts again each time.
ai: It lets a widget call the network and change three other widgets. It works, and it leaves no single place where the rule lives.
do: Run the form without a screen. You need only a browser with dartpad.dev.
1. Paste the three blocks from the worked example, one below the other.
2. Add this and press Run:
``` Dart
void main() {
  SendState now = Editing(0);
  final events = [
    Typed(50), SendTapped(), SendTapped(),
    Refused(), SendTapped(), Accepted(),
  ];
  for (final e in events) {
    now = next(now, e);
    print('${e.runtimeType} -> ${now.runtimeType}');
  }
}
```
You'll see six lines. The third is `SendTapped -> Sending`, the same state as before. The double tap changed nothing. The last one is `Accepted -> Sent`.
3. Put `Accepted()` first in the list and run it again. The first line now says `Accepted -> Editing`. An answer that nobody asked for is ignored.
4. Remove the line with `_ => now`. The program doesn't compile any more. The compiler lists a pair that you haven't decided. That's what the word `sealed` buys you.
5. Now take one form of your own app. Write its states on the left and its events on top, and fill in every pair. The empty ones are the bugs to look for.
q: Showing a one-time message, such as "Sent", fits badly into this model. Why, and what do you do?
a: State describes what is, and a message is something that happens once. If you leave it in the state, it's shown again whenever the screen is built again from that state, for example after turning an Android phone.
Make it state that gets used up. The screen shows it, then sends an event that says "shown", and the logic removes it. The message can't get lost, and it can't appear twice.
got: You can add a feature by naming its states and events before you open the editor. And you can say what a double tap does without trying it.
ref: Android: UI layer and one-way data flow | https://developer.android.com/topic/architecture/ui-layer?hl=en
ref: Android: UI events, and messages that are shown once | https://developer.android.com/topic/architecture/ui-layer/events?hl=en
ref: Flutter: architecture concepts | https://docs.flutter.dev/app-architecture/concepts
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
part: The picture in the design
A designer sends you a screen for the payment list. Five payments, short names, round amounts. You build it, it looks right, and it goes to the store.
Then real people open it. Somebody installed the app a minute ago and has no payments. Somebody sits in a tunnel. Somebody's phone still has yesterday's list, and the new one is on its way. None of these pictures was in the design, but each person sees **something**. If nobody decided what, the code decided by accident.
Every screen that loads data can be in one of five states:
- **Loading:** nothing to show yet, and the first load is running.
- **Empty:** the load worked, and there's nothing there.
- **Error:** the load failed, and there's nothing to show.
- **Content:** the data, fresh.
- **Old content:** data from before. The refresh is still running, or it failed.
Empty and error look alike in code, because the list has no entries in both. For the user they're opposites. "You have no payments" after a failed load is a wrong statement about their money.
quiz: The app starts, and the first load is still running. What does the payment list say?
- "You have no payments" :: That's a claim about their money, and nobody has looked yet.
* That it's loading :: Before the first answer, that's the honest state.
- That something went wrong :: Nothing has failed so far.
part: Three switches, eight combinations
The usual way to store this is three fields: `isLoading`, `error` and `data`. Each can be on or off, so there are 2 × 2 × 2 = 8 combinations. The screen has a sensible picture for only some of them. What should it draw if all three are on?
Nobody writes that combination on purpose. It appears when one piece of code forgets one field.
film: The spinner that never stopped
l fill 4,12 42x18 loading: yes
e fill 4,40 42x18 error: no
d fill 4,68 42x18 data: no
S box 54,4 42x92 Screen
p icon:hourglass 60,18 30x34 waiting
~x fill 58,56 34x14 failed
~q fill 58,76 34x14 12 payments
> l hot :: Three yes/no fields describe the screen. The first load is running, so the screen shows a waiting sign.
> l plain "loading: no"; d good "data: yes"; p hide; q show good :: The payments arrive. The code changes two fields, and the screen shows the list.
> l hot "loading: yes"; p show; d plain; q plain :: The user pulls down to refresh. Loading is on again.
> e bad "error: yes"; x show bad :: The refresh fails. This piece of code sets the error and forgets to switch off loading.
> l bad; d bad; S bad :: Now the screen is waiting, has failed and shows a list, all at once. It'll turn until the user closes the app.
> l hide; d hide; x hide; p hide; e good "old content"; S plain; q good :: With one field that holds one of five values, "waiting and failed" can't be written down any more.
part: One type with five cases
So use one value that's always exactly one of the five. Dart and Kotlin have **sealed classes** for it, and Swift has an `enum` whose cases can carry data. In Dart:
``` Dart
sealed class ListState {}
class Loading extends ListState {}
class Empty extends ListState {}
class Failed extends ListState {
  Failed(this.reason);
  final String reason;
}
```
And the two that have something to show:
``` Dart
class Content extends ListState {
  Content(this.items);
  final List<String> items;
}
class OldContent extends ListState {
  OldContent(this.items, this.since);
  final List<String> items;
  final String since;
}
```
Two things are better now. Each case carries **only what makes sense there**: `Failed` has a reason and no list, and `Loading` has nothing. And because the class is `sealed`, the compiler knows that there are no others. When the screen chooses a picture with `switch`, a forgotten case is a compile error, long before a user meets it.
This idea has a name: make impossible states **impossible to write**.
part: Never take away what they had
Old content is the state that phones meet all day, because the network comes and goes. It's also the one that's forgotten most. Typical code says "on error, show the error screen", and a list that was fine a second ago is gone.
The rule: **an error replaces nothing that's useful**. It adds a note about the age and a way to try again. A running refresh doesn't cover the list either.
With a balance, the age matters more. Show the time beside the number. The server still checks every payment against the real balance, so an old number on the phone can confuse people, but it can't spend money that isn't there. How to store and refresh the data is the subject of [[mcache|show old, fetch new]].
film: Two apps in the same tunnel
A box 2,4 46x92 App A
B box 52,4 46x92 App B
a fill 7,36 36x14 Ana 50
b fill 7,54 36x14 Ben 20
c fill 7,72 36x14 Cam 35
f fill 57,36 36x14 Ana 50
g fill 57,54 36x14 Ben 20
h fill 57,72 36x14 Cam 35
n text 55,19 40x13 updating
~m text 5,19 40x13 updating
~x icon:circle-x 7,38 36x46 something went wrong
> m show; n show :: Both apps kept yesterday's list. Both show it at once and ask the server for a newer one.
> m hide; a hide; b hide; c hide; x show bad; n "as of 18:40" :: The refresh fails in the tunnel. App A replaces the list with an error. App B keeps it and says how old it is.
> A bad :: The user only wanted to check what they sent to Ana. In app A that's impossible now, although the phone knew the answer.
> A plain; f hot; B good :: In app B it's right there. The small line tells them that newer payments may be missing.
> n good "up to date"; f plain; x hide; m show "up to date"; a show; b show; c show :: Back in the network, both are the same. The difference was the tunnel, and people spend a lot of time in tunnels.
quiz: Yesterday's list is on the screen, and the refresh fails. What do you show?
- An error screen :: It takes away something useful that they already had.
- An empty list, because the old one may be wrong :: "Empty" would be a wrong statement. There are payments.
* The old list, its age and a way to try again :: An error adds a note. It replaces nothing that's useful.
part: What a good error says
An error message has to answer three questions: What happened? Is my money or my work safe? What can I do now?
- **Bad:** "Something went wrong (500)."
- **Good:** "We couldn't send the payment. No money left your account. Try again."
- **Honest:** "We don't know yet whether the payment went through. Please don't send it again. We're checking, and the result will appear in your list."
The third one is for a lost answer. The request may have arrived, so "it failed" would be a guess. [[mretry|Retrying without paying twice]] explains that case.
To write such texts, the screen needs to know the **kind** of error. A handful is enough: no connection, a problem on the server, something the user must change, or a login that has ended. The code that talks to the server translates its technical errors into these. A status code never belongs on a screen, except in small print for the support team.
part: A worked example
The payment list of a wallet, over one day. The screen has a single function that picks the picture:
``` Dart
String draw(ListState s) => switch (s) {
  Loading() => 'grey rows in the shape of the list',
  Empty() => 'No payments yet. Send your first one.',
  Failed f => '${f.reason} [Try again]',
  Content c => '${c.items.length} payments',
  OldContent c =>
    '${c.items.length} payments, as of ${c.since}',
};
```
1. **First start, good network.** There's nothing on the phone, so the state is `Loading`. Then the server sends 12 payments: `Content`.
2. **Next morning, in the tunnel.** The app finds the 12 payments in its database and starts with `OldContent`. The refresh fails, and the state stays the same. Only the small "updating" sign goes away.
3. **A new user, good network.** `Loading`, then an empty answer from the server: `Empty`, with an invitation to do something.
4. **A new user in the tunnel.** `Loading`, then `Failed("No connection.")`. This is the only one of the four people who sees an error screen.
part: Common mistakes
- **"No payments" for a blink.** The list starts as `[]`, so the screen says "empty" until the data arrives. Start with `Loading`. Empty is an answer from the server, not a starting value.
- **Loading without an end.** A request without a timeout can leave the grey rows there for minutes. Every load must end in one of the other four states.
- **"No connection" for everything.** If the login has ended, trying again won't help, and the user walks around looking for a signal. Tell the kinds apart.
- **Only testing on office Wi-Fi.** The two bad states never appear there. Make them happen on purpose, as below.
ai: It writes the perfect case and a red "Something went wrong". Ask for the other four states in the first sentence.
do: First let the compiler find a missing state, then hunt for real ones. For steps 1 and 2 you need only a browser with dartpad.dev.
1. Paste the three Dart blocks from this lesson, one below the other. Add this, and run it:
``` Dart
void main() {
  print(draw(Loading()));
  print(draw(OldContent(['Ana 50', 'Ben 20'], '18:40')));
  print(draw(Failed('No connection.')));
}
```
The second line reads `2 payments, as of 18:40`.
2. Delete the two lines for `OldContent` in `draw` and run it again. It doesn't compile: the `switch` isn't "exhaustively matched", because `OldContent()` is missing. That's the check three booleans can't give you.
3. Now open an app on an Android emulator, look at a list, close the app, switch on airplane mode and open it again. You're looking at old content, or at an error that took it away.
4. Switch airplane mode off and make the network slow. You'll see loading for once:
``` In a terminal
adb emu network speed gsm
adb emu network delay gprs
```
Afterwards, set both back with `full` and `none`.
5. Do this for five screens and note which of the five states someone really designed. That's a score out of 25.
q: The list shows yesterday's data and the refresh fails. What should people see? And why isn't "empty" a good starting value for a list?
a: Yesterday's data, a quiet note that it's from yesterday, and a way to try again. An error screen would take away something useful that they already had.
"Empty" is a claim: we looked, and there's nothing. Before the first answer you haven't looked yet, so the honest state is "loading". Otherwise every start tells people for a moment that their payments are gone.
got: You ask for the missing states in the design meeting, before anyone writes code. And your code can't hold two of them at once.
ref: Android: the UI layer and its state | https://developer.android.com/topic/architecture/ui-layer?hl=en
ref: Dart: sealed classes | https://dart.dev/language/class-modifiers#sealed
ref: Apple: when content can't be shown | https://developer.apple.com/documentation/swiftui/contentunavailableview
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
part: One rename, fourteen files
The server team changes a field from `amt` to `value`. You search your app and find `json['amt']` in fourteen files: in lists, in dialogs, in the code that prints a receipt. You fix them, miss one, and it crashes for a customer.
Nothing in those fourteen files was wrong. The mistake is that so many of them **knew** how the server spells things.
Code changes for different reasons. A designer moves a button. The business raises a limit. The server renames a field. You replace the database. If one file has to do with all four, every change can break the other three. So people draw lines: code that changes for the same reason goes together, and the rest isn't allowed to look inside. Such a line is a **boundary**, and the parts between the lines are called **layers**.
part: Three jobs
In an app, the lines nearly always fall in the same places.
- **The screen layer** shows data and takes touches. It contains the widgets, and beside them the logic for this one screen, such as "is the button on?". Many people call that logic a view model.
- **The domain layer** holds the rules of the business. "At most 5,000 a day" is a rule, and it would be the same in a web page or at a counter. It's plain code: no widgets, no network, no database.
- **The data layer** fetches and stores. It has one **repository** for each kind of data, for example for payments. The repository knows which part comes from the server and which from the phone, and nobody else needs to know that.
A touch travels from the screen through the rules to the data, and the answer travels back. That's the order of the **calls**. The interesting question is a different one: who is allowed to **know** whom?
part: Knowledge points inward
The rule: the outer parts know the inner ones, and never the other way round. The domain is the innermost. It doesn't know that screens exist, or which database you use.
But the domain has to save a payment. How can it do that without knowing the database? By writing down what it **needs**, in its own words:
``` Dart
// domain: a wish, not a database
abstract interface class PaymentStore {
  Future<void> save(Payment p);
}

// data: fulfils the wish
class SqlPaymentStore implements PaymentStore {
  @override
  Future<void> save(Payment p) async {
    // here, and only here, is the SQL
  }
}
```
The interface belongs to the domain. The class that does the work sits in the data layer and refers to the interface. So the call goes outward, and the knowledge points inward. That trick is called **dependency inversion**.
You'll also meet a simpler form. In Android's own guide, the domain layer uses the repositories of the data layer directly, and the guide says that its "domain layer" means something else than in other architectures. For many apps that's enough. Two things hold in both forms: nothing knows the screen, and only the data layer knows the server.
film: The rule that didn't know the database
S box 2,4 29x92 Screen
D box 35,4 30x92 Domain
A box 69,4 29x92 Data
s fill 4,20 25x18 send form
r fill 37,20 26x18 limit rule
p chip 4,42 25x18 pay 50
~i fill 37,68 26x20 needs: save()
d fill 71,68 25x20 database
> s hot; p hot :: The user wants to send 50. The screen passes it on and decides nothing.
> s plain; p 37,42; r hot :: The rule checks it against the limit. It's allowed, so the payment has to be saved.
> r bad "limit + SQL"; p plain; d hot :: The short way: the rule opens the database itself. From now on, every test of the limit needs a database too.
> r plain "limit rule"; d plain; i show hot :: Better: the domain writes down what it needs. "Somebody who can save a payment."
> i plain; d good "save() with SQL" :: The data layer provides exactly that. It knows the domain's words and the database's words.
> p 71,42 hot; i good :: When the app runs, the payment still travels outward. The rule just doesn't know where it ends up.
> A "Test"; d plain "list in memory"; r good :: In a test, a simple list takes the place of the database. The rule can't tell the difference.
quiz: A business rule has to save a payment. How does it do that without knowing the database?
- It asks the screen to save it. :: The screen shows data and takes touches. The domain shouldn't even know that it exists.
* It describes what it needs, and the data layer does it. :: The interface belongs to the domain. The call goes outward, and the knowledge points inward.
- It can't, so the rule moves into the data layer. :: Then the rule depends on how things are stored, and you can't test it on its own.
part: Translate at the border
Back to the fourteen files. The cure is to have two descriptions of a payment. One is the server's, with its names. The other is yours, with the names and types that your app wants. One function translates:
``` Dart
class Payment {
  Payment(this.id, this.cents, this.sentAt);
  final String id;
  final int cents;
  final DateTime sentAt;
}

Payment fromServer(Map<String, dynamic> json) => Payment(
  json['payment_id'] as String,
  json['amt'] as int,
  DateTime.parse(json['ts'] as String),
);
```
Behind this function, nobody has heard of `amt`. It's also the right place to be strict. If a field is missing or has the wrong type, you find out here and not three screens later.
film: The server renames a field
A box 2,4 46x92 No translation
B box 52,4 46x92 One translator
v fill 5,18 40x13 server: amt
w fill 55,18 40x13 server: amt
~t fill 55,34 40x13 amt = amount
a fill 5,50 40x13 list
b fill 5,65 40x13 details
c fill 5,80 40x13 receipt
d fill 55,50 40x13 list
e fill 55,65 40x13 details
f fill 55,80 40x13 receipt
> v hot; w hot :: Two apps get the same payment. The server calls the amount "amt".
> v plain; w plain; a hot "list: amt"; b hot "details: amt"; c hot "receipt: amt" :: On the left, each screen reads "amt" from the answer. Three places know the server's word.
> a plain; b plain; c plain; t show hot; d "list: amount"; e "details: amount"; f "receipt: amount" :: On the right, one function turns it into "amount". The screens know only that.
> t plain; v bad "server: value"; w bad "server: value" :: The server team renames the field.
> a bad; b bad; c bad; t bad :: On the left, everything breaks. On the right, only the translator does.
> v plain; w plain; a good "list: value"; b good "details: value"; t good "value = amount" :: On the right, one line is changed and it's done. On the left, somebody fixed two places and missed the receipt.
quiz: The server renames `amt` to `value`. How many places should you have to change?
* One: the function that translates its answer :: Behind that function, nobody has heard of the server's names.
- Every screen that shows an amount :: Then your screens know how the server spells things, and you'll miss one.
- None, the app finds the new name by itself :: Something has to read `value` from now on. That's the job of one function.
part: How many layers do you need?
Each line has a price: one more file, one more name, one more jump while reading. Android's guide asks for at least two layers, screen and data. It calls the domain layer optional. Flutter's guide recommends it only for apps with complex rules.
A layer earns its place when you can name a change that it made cheap. If a class only takes a call and passes it on, it's a toll booth. Add a domain layer when the same rule is needed on two screens, or when a screen's logic is getting too big to test.
part: A worked example
The send feature of the wallet has five files: `send_screen`, `send_view_model`, `daily_limit`, `payment_repository` and `payment_api`. Count how many files each change touches.
1. **The button moves to the bottom.** One: `send_screen`.
2. **The limit rises from 5,000 to 10,000.** One: `daily_limit`. Its test runs in milliseconds, without a phone.
3. **The server renames `amt`.** One: `payment_api`, where the translation is.
4. **Payments are now kept on the phone too.** One old file, `payment_repository`, and one new one for the database.
5. **A payment gets a note.** All of them, except the limit. The note is typed, checked, stored and sent.
Change 5 is the honest part. Layers make **new facts** a little more expensive, because each layer has to pass them on. They make changes **inside** one layer cheap. That's the deal, and it's a good one when changes of kind 1 to 4 are common.
part: Common mistakes
- **Toll booths.** A setting is read through a use case (a class for one action), an interface, a repository and a mapper (a class that only translates), and none of them does anything. Delete the ones that only pass on.
- **A screen thing in the rules.** A `Color` or a `BuildContext` in the domain ties the rule to a screen. Return a fact, such as `LimitReached`, and let the screen choose the colour.
- **The server's class everywhere.** It's quick, because a tool generated it. Then each oddity of the server appears in your widgets. Translate once.
- **Layers in folder names only.** The folder is called `domain`, and one file in it imports the network library. A folder can't stop that. A separate package can, as [[mmod|modules]] show.
ai: It creates a use case, a repository, an interface and a mapper for a call that reads one setting. It copies the pattern, not the reason.
do: Test your own lines. Open a terminal in one of your projects and replace the folder names with yours.
1. Look for outside things in the domain layer:
``` In a terminal
grep -rnE "package:(flutter|http|dio|sqflite)/" lib/domain
```
No output is the goal. Each line you see is an arrow that points outward. If you have no such folder, use the one where your rules live.
2. Look for the server's words outside the data layer. This lists every file that reads raw answers:
``` In a terminal
grep -rlE "json\[|jsonDecode" lib
```
All of them should be in the data folder. A screen in this list will break with the next rename.
3. Choose one field name of your server, for example `amt`, and count the places that know it:
``` In a terminal
grep -rn "'amt'" lib | wc -l
```
The best answer is 1, or 2 if you also send it.
4. Take the worst finding and fix it: move the reading into one function, like `fromServer` above. Then run step 3 again and compare.
q: The server renames a field. How many files should change? And how can a rule save a payment without knowing the database?
a: One: the place that translates the server's answer into your own model. If the server's names appear in your screens, each rename is a tour of the app, and you'll miss a place.
The rule describes what it needs as an interface in its own layer, such as "somebody who can save a payment". The data layer provides a class that does it. So the rule runs in a test with a simple list, and you can change the database without touching the rule.
got: You can defend each layer in your app with an example of a change it made cheap, or remove it.
ref: Android: recommended app architecture | https://developer.android.com/topic/architecture/recommendations?hl=en
ref: Android: the domain layer | https://developer.android.com/topic/architecture/domain-layer?hl=en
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
part: Where am I, and what's below me?
Someone taps Payments, then payment 81. The app now has three screens: Home at the bottom, the list above it, and the payment on top. Only the top one is visible. This pile is called the **back stack**. Going to a new place puts one on top. "Back" takes the top one off.
So navigation is **state**, like a balance or a filter. The newer toolkits show it openly. SwiftUI's `NavigationStack` can be given a list of places, the path. In Android's Navigation 3, the back stack is a list that your app owns. Change the list and the screen follows.
The two systems treat "back" differently. On **Android** it's a gesture of the system. It works on every screen, and at the bottom of the stack it leaves the app. On **iOS** there's no system-wide back. Each app draws a button at the top left, and a swipe from the left edge does the same inside the app.
part: Starting in the middle
As long as people start at Home and tap their way down, the stack builds itself. A notification doesn't start at Home. Neither does a link in an email. Both throw the user right into the middle of your app, often while it isn't running at all. This is called a **deep link**.
The easy solution opens the right screen and stops there. It looks perfect until the user goes back.
Android's guide asks for a stack that the user **could have built by hand**: the first screen of the app at the bottom, then what lies on the way. Newer Android versions make this visible: while you swipe back, the system can already show a preview of what's below.
film: One "back" and the app is gone
P box 31,4 38x92 Stack
n icon:bell 2,30 26x36 Message
b icon:undo-2 72,30 26x36 Back
~a fill 33,78 34x14 Home
~d fill 33,60 34x14 Payments
~c fill 33,78 34x14 Payment 81
> n hot :: The app isn't running. A notification says that payment 81 has arrived, and the user taps it.
> n plain; c show hot :: The app opens the right screen, and only that one. The stack has a single entry.
> b hot; c hide; P bad "App closed" :: The user goes back to look at the other payments. The only entry comes off, and the app is gone.
> b plain; n hot; P plain "Stack"; a show hot :: Second try. The app starts at the bottom and puts Home there first.
> n plain; a plain; d show; c show hot 33,42 :: Then the list, then the payment on top. It happens at once, and the user sees only the payment.
> b hot; c hide; d hot :: Now "back" leads to the list of payments. That's the place that contains this payment.
> d hide; a hot :: And one more leads Home. Only from here does "back" leave the app.
part: Every place has an address
To open a place from outside, you have to be able to name it. So give each one an **address**, like a web page: `/payments/81`. The rule is that the address is **enough**. It contains the place and an id, and the screen loads the rest itself.
It's tempting to hand the whole payment object to the next screen, because you have it anyway. But a notification has no object to hand over, only an id. An object also ages while the screen is open.
In Flutter's go_router, you put the route of a payment inside the route of the list. Then `context.go('/payments/81')` replaces the whole stack with both of them. `context.push` only puts one more on top.
An address comes from outside your app, so treat it as input from a stranger. Is 81 a number? Does the place exist? Is somebody logged in? If not, keep the wanted address, ask for the login, and continue there afterwards. And only the server can decide whether payment 81 belongs to this user. More in [[mlink|doors other apps can open]].
film: The object that got old
L box 2,4 30x92 List
D box 35,4 30x92 Details
S icon:server 70,6 28x36 Server
l fill 4,20 26x20 81: waiting
~d fill 37,20 26x20 shows: waiting
s fill 71,60 26x20 81: waiting
~o chip 3,60 28x18 payment 81
> l hot :: The list was loaded some time ago. Payment 81 is still waiting, on the phone and on the server.
> l plain; o show hot :: The user taps it. The app packs up the whole payment for the next screen.
> o 36,60; d show hot :: The details screen shows what it was given. It asks nobody.
> o plain; d plain; S hot; s good "81: paid" :: Meanwhile, the payment is finished on the server.
> S plain; d bad; o bad :: The details still say "waiting". And a notification couldn't open this screen at all, because it has no object to pack.
> o plain "id 81"; d good "shows: paid" :: So pass only the id. The screen loads the payment itself, and works from wherever it's opened.
part: A worked example
The wallet turns an address into a stack with one function:
``` Dart
List<String> stackFor(String address) {
  final path = Uri.parse(address).pathSegments;
  return switch (path) {
    ['payments'] => ['Home', 'Payments'],
    ['payments', final id] when int.tryParse(id) != null =>
      ['Home', 'Payments', 'Payment $id'],
    _ => ['Home'],
  };
}
```
- `pathSegments` cuts `/payments/81` into `payments` and `81`.
- The second case also checks that the id is a number. `/payments/abc` falls through.
- The last line catches everything unknown. An old link from last year's email leads to Home, not to a crash.
A notification with `/payments/81` arrives, the app is closed, and nobody is logged in. The app remembers the address and shows the login. After the login it calls `stackFor`, gets three screens and shows the last one. Payment 81 is loaded by its id. "Back" shows the list, and the next one shows Home.
part: Common mistakes
- **Adding on every link.** Three notifications later, the stack holds three payments, and the user goes back through all of them. A link should replace the stack.
- **"Back" into a finished form.** After sending, "back" shows the filled form again, and one tap pays twice. Replace the form with the result, so that it isn't in the stack any more.
- **Losing the address at the login.** People log in and land on Home, and the thing they tapped is forgotten. Test every link while logged out.
- **Testing links only while the app is open.** The hard case is the cold start. Close the app fully first.
ai: It adds a deep link that opens the right screen with an empty stack below. One "back" and the app closes.
do: Test the function first, then a real app.
1. Paste `stackFor` into dartpad.dev, add this and run it:
``` Dart
void main() {
  print(stackFor('https://wallet.example/payments/81'));
  print(stackFor('https://wallet.example/payments/abc'));
}
```
You'll see `[Home, Payments, Payment 81]` and then `[Home]`.
2. If your app already accepts links, open one from cold. For an Android emulator, with your own names:
``` In a terminal
adb shell am force-stop com.example.wallet
adb shell am start -W -a android.intent.action.VIEW \
  -d "https://wallet.example/payments/81" com.example.wallet
```
For an iOS simulator, close the app and then run:
``` In a terminal
xcrun simctl openurl booted \
  "https://wallet.example/payments/81"
```
3. Go back once. If you land on the phone's home screen, the stack was empty below.
4. No links in your app yet? Write an address for each of its screens. If you can't, because a screen needs a whole object, you've found the work to do first.
q: A notification opens a payment, and the app wasn't running. The user goes back. Where should they land, and how does the app make that happen?
a: On the place that contains it, the list of payments, and after that on Home. These screens were never opened, so the app has to put them into the stack itself when it handles the address. The stack should look like one that the user could have built by hand.
If someone was already inside the app, some teams bring them back to where they were. Decide it once and write it down, so that all links behave the same.
got: Any screen in your app can be opened cold from an address, with a sensible way back.
ref: Android: principles of navigation | https://developer.android.com/guide/navigation/principles?hl=en
ref: Flutter: deep linking | https://docs.flutter.dev/ui/navigation/deep-linking
ref: Apple: NavigationStack | https://developer.apple.com/documentation/swiftui/navigationstack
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
part: When the app is one big block
In a small app, all the code lies in one place. Then the app grows. Each build now looks at everything, although you changed one line. And because any file can import any other, it does. The login screen uses a helper from the payment list, and nobody can say what would break if you changed it.
A **module** is a part of the app that's built on its own. It has a list of what it needs, and it decides what others may see. You know the idea by other names: a package in Dart, a Gradle module on Android, a Swift package or a framework on iOS.
The second half of that sentence is what turns a folder into a boundary. In Kotlin and Swift, something marked `internal` can be used only inside its own module, and the compiler refuses the rest. Dart is softer: files under `lib/src` count as private, and with the recommended lint rules, the analyzer warns you when another package imports them.
part: What has to be built again?
The modules and their needs form a picture with arrows, the **module graph**. The app is at the top and needs the features. The features need shared modules at the bottom.
Now you change one line. The module with that line is built again. Then come the modules above it that can see it, because their code may no longer fit. Everything else is taken from the last build.
Gradle is clever about it. If you change only the **inside** of a function, the public side stays the same, and the modules above aren't compiled again. So a module that shows little protects its neighbours from waiting.
film: One changed line, two bills
a fill 34,4 32x16 App
p fill 2,30 30x16 Payments
h fill 35,30 30x16 History
l fill 68,30 30x16 Login
c fill 34,56 32x16 Common
n text 2,80 18x14 build
~b fill 21,80 21x14 8 s
> p hot :: The app sits on top of three features, and all of them use Common. You change one line in Payments.
> p good "built"; a hot; b show 25x14 "12 s" :: Payments is built again: 8 seconds. Then the app that contains it: 4 more. The rest is taken from the last build.
> a plain; p plain "Payments"; b hide; c hot :: Next, you change a public function in Common. It's one line again.
> c good "built"; p hot; h hot; l hot; b show 21x14 "10 s" :: Common takes 10 seconds. Now everyone who can see it may be out of date.
> p good "built"; h good "built"; l good "built"; a hot; b bad 67x14 "32 s" :: So all three features are built again, although none of them was touched.
> a good "built"; b bad 76x14 "36 s" :: And the app on top. The same small change costs three times as much, because of where it was made.
part: Cut by feature
You can put all screens in one module, all view models in the next and all repositories in a third. Then every new field in a payment touches all three.
Or you cut by **feature**: payments, history, login. The things that change together are together, a team can own a feature, and most changes stay inside one module. Shared things go into small modules with one clear job each, such as buttons and colours, or the network client.
The dangerous one is called `common`. It starts with a date function, then it collects everything that fits nowhere else. Everyone needs it, so each change in it reaches everyone. Cut it into pieces by job, and a change in "dates" reaches only those who use dates.
part: When two features need each other
Payments wants to open the list of payments, which belongs to History. The direct way is an import, and it ties the two together. If History needs something from Payments later, you have a **circle**. Neither can be built first, and Gradle refuses it.
The way out goes through the top. The app module knows all features anyway.
film: Opening a screen without knowing it
A box 2,4 96x38 App
t fill 5,18 34x18 table of addresses
P box 2,50 46x46 Payments
H box 52,50 46x46 History
p chip 5,68 40x20 show the list
~h chip 55,68 40x20 import Payments
> p hot :: The user has paid. Payments now wants to show the list, and that screen belongs to the module History.
> p bad "import History" :: The direct way is an import. From now on, Payments can't be built, tested or shipped without History.
> h show bad; P bad; H bad :: Some weeks later, History needs a class from Payments. Now each needs the other to be built first. The build tool refuses.
> h hide; P plain; H plain; p hot "open /history" :: So Payments says only what it wants, as an address. It doesn't know who will answer.
> p 45,17 hot; t hot :: The app at the top knows every feature. It has a table that says which address belongs to whom.
> p 55,68 good; t plain; H good :: History opens its list. The two features work together and have never heard of each other.
part: A worked example
A wallet has five modules, with these build times as an example: Common 10 seconds, Payments 8, History 8, Login 6, App 4. Building everything takes 36 seconds, one after the other.
1. **A change in Payments:** 8 + 4 = 12 seconds.
2. **A public change in Common:** all 36 seconds. If the features are built **at the same time**, it's 10 + 8 + 4 = 22.
3. **Common is cut** into Dates (3 seconds) and Buttons (7). Only History uses Dates. A change there costs 3 + 8 + 4 = 15.
No code got faster. The team only changed who has to wait for whom.
For Flutter, there's a catch. A release build compiles your Dart packages together as one program, so more packages don't make it quicker. The gain is elsewhere: checks and tests can run only for the packages that changed and those that use them, and the boundaries are real. The seconds above are for native code.
part: Common mistakes
- **Too many, too early.** Two developers and 25 modules means 25 build files to keep in step. Android's guide warns of exactly this. Start with a few, and cut when a boundary hurts.
- **Everything public.** If a module shows all its classes, others will use them, and the wall is only decoration. Start with nothing public and open what's needed.
- **Passing on what you use.** In Gradle, `api` shows a module's own needs to everyone above it, and `implementation` hides them. With `api` everywhere, a small change travels up through the whole graph.
ai: It suggests 25 modules for an app with two developers. Every boundary costs work, and here nobody needs it yet.
do: Look at your own app as a graph. The first two steps work in any Flutter project with a folder for each feature. Replace the names with yours.
1. Find imports from one feature into another:
``` In a terminal
grep -rnE "import .*features/" lib/features/payments \
  | grep -v "import .*features/payments"
```
Each line is an arrow between two features. No output means that no import names another feature. Imports that start with `../` don't show up here, so look for those too.
2. See which packages of your code are used most:
``` In a terminal
grep -rhoE "package:[a-z0-9_]+/" lib \
  | sort | uniq -c | sort -rn
```
The one near the top that belongs to you is the place where changes are expensive.
3. Now measure. In the `android` folder of an app, run this twice without changing anything:
``` In a terminal
./gradlew assembleDebug
```
The last line counts the tasks, such as `210 actionable tasks: 4 executed, 206 up-to-date`. "Up-to-date" is work that was taken from the last build.
4. If your app has several Gradle modules, change a public function in the most shared one and run it again. Then do the same in a feature. The difference in executed tasks is the price of the shared module. In Xcode, use Product > Perform Action > Build With Timing Summary.
q: Payments needs to open a screen of History without importing it. How? And why is a module called "common" often the slowest one to change?
a: Through an address, or through a small interface in a shared module. The app at the top knows both features and connects them. Payments knows only "open /history", so there's no import and no circle.
Everyone uses "common", so a change in its public side may break everyone. All modules above it have to be built again, although the change was one line.
got: You can say which change should be fast to build, and show that it is.
ref: Android: guide to modularization | https://developer.android.com/topic/modularization?hl=en
ref: Android: modularization patterns | https://developer.android.com/topic/modularization/patterns?hl=en
ref: Dart: package layout | https://dart.dev/tools/pub/package-layout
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
part: A class that shops for itself
A wallet allows 5,000 a day. A class called `LimitChecker` adds up what was sent today and says yes or no. To find out what "today" is, it calls `DateTime.now()`. To find out what was sent, it opens the database.
It works. Now you want to test what happens at midnight. You'd have to wait for midnight, and you'd need a phone with a database full of payments.
The rule is simple. What makes it untestable is that the class **gets its own tools**. Anything that a class needs to do its work is called a **dependency**. As long as the class fetches them itself, you can't exchange them. You also can't see them from outside: the constructor looks as if the class needed nothing.
part: Hand it in
There are three ways to get a tool. The class creates it, or it grabs it from some global place, or somebody **gives** it to the class. The third one is dependency injection, and it's done with an ordinary parameter:
``` Dart
class LimitChecker {
  LimitChecker(this.spentOn, this.now);
  final int Function(DateTime day) spentOn;
  final DateTime Function() now;

  bool allowed(int amount) =>
      spentOn(now()) + amount <= 5000;
}
```
Now the class says openly what it needs: a way to ask for the sum of a day, and a clock. It doesn't care where they come from. In the app they're the database and the real clock. In a test, they're two small functions.
film: Midnight in a second
R box 31,4 38x92 LimitChecker
o fill 34,24 32x16 own clock
k icon:clock 2,30 27x36 real clock
f icon:clock 71,30 27x36 fake clock
r fill 34,70 32x18 may I send 200?
> o hot :: The class creates its own clock. In the app that's fine. Today 4,900 of the 5,000 are used.
> o bad; r bad "wait until 24:00?" :: You want to test the change at midnight. With the clock built in, you'd have to wait for it.
> o hide; k 36,22 hot; r plain "may I send 200?" :: So take the clock out of the class and hand it in. In the app, it's still the real one.
> k 2,30 plain; f 37,22 hot "23:59"; r bad "no" :: In a test, you hand in a fake one. It says 23:59, so 4,900 and 200 are too much for this day.
> f "00:01"; r good "yes" :: The fake clock jumps two minutes. A new day begins, and the same payment is allowed.
> R good; f plain "fake clock" :: The class was the same all the time. Only the thing in its hands was different.
part: Who puts it all together?
If no class creates its own tools, somebody else must. That's one place at the start of the app, where the real objects are created and connected: first the database, then the repository that needs it, then the logic that needs the repository.
You can write this place by hand, and for a small app that's enough. With a hundred classes it gets long, so there are tools. In Flutter's own guide, `provider` does it. On Android, Hilt reads the constructors, writes the connecting code, and checks at compile time that nothing is missing.
A **service locator** looks similar and is something else. It's a global box, and each class reaches into it whenever it wants. That's the second way from above. It's short to write, but the needs of a class are hidden again, and you find out that something is missing when the app runs.
part: How long does each thing live?
Whoever creates an object also decides when it ends. That's where the serious bugs are. A wallet has three lifetimes:
- **The app:** the database connection, the network client. They live until the process ends.
- **The login:** the user, the token, the payments of this user.
- **The screen:** the logic of one form.
Trouble starts when something lives longer than it should. It isn't only a waste of memory. It keeps old **answers**.
film: Hello Ana, said the phone to Ben
P box 2,4 60x92 App
d fill 5,19 54x13 database
n fill 5,36 54x13 user: nobody
~S box 5,53 54x40 Session
~a fill 9,70 46x14 user: Ana
V box 66,4 32x92 Screen
~s fill 68,42 28x18 Hello Ana
> n hot "user: Ana"; s show :: Ana logs in. An object that lives as long as the app remembers her name.
> n plain; s plain "login" :: Ana logs out. The token is deleted. Nobody remembers the object with her name.
> n bad; s bad "Hello Ana" :: Ben logs in on the same phone. The screen asks the object, and Ben sees Ana's name, perhaps her payments too.
> n hide; S show hot; a show; s plain :: Second try. Everything about one user lives inside one session object.
> S hide; a hide; s "login" :: At logout, the app throws away the whole session. There's no list of things to clear, so nothing can be forgotten.
> S show plain; a show good "user: Ben"; s good "Hello Ben" :: Ben gets a new session. Ana's data isn't reachable from it. Only the things without a user, like the database connection, lived on.
part: A worked example
Here's that session in code. Anything about a user is reachable only through it:
``` Dart
class Session {
  Session(this.userId, Database db)
      : payments = PaymentRepository(db, userId);
  final String userId;
  final PaymentRepository payments;
}

class App {
  App(this.db);
  final Database db; // lives as long as the app
  Session? session; // lives as long as the login
  void login(String id) => session = Session(id, db);
  void logout() => session = null;
}
```
1. The app starts and creates `App` with the database. `session` is empty, so there's no user data anywhere.
2. Ana logs in. A `Session` is created, and with it a repository that knows her id and asks only for her payments.
3. She logs out. One line lets go of everything that belonged to her.
4. A slow answer for Ana arrives now. It lands in her **old** repository, which nobody looks at any more. With one repository for the whole app, it would have appeared on Ben's screen.
Rows on the disk need the same care. Store the user's id with each row, or use a separate file for each user.
part: Common mistakes
- **Everything lives as long as the app.** Many tools make this easy to choose. For each shared object, ask what ends it. If the answer is "the login", put it into the session.
- **Clearing by hand at logout.** A function sets nine fields to null. The tenth one is added next month by somebody who doesn't know the function. Throw away the object instead.
- **An interface for everything.** A pure calculation needs no fake, so call it directly. Hand in what's slow, random or outside: time, network, storage, chance.
ai: It reaches for a global lookup inside every class. It's short, and it hides what a class really needs until the test fails.
do: Test midnight in your browser, then look for hidden tools in your app.
1. Paste `LimitChecker` into dartpad.dev, add this and run it:
``` Dart
void main() {
  int spent(DateTime t) => t.day == 14 ? 4900 : 0;
  final before = LimitChecker(
      spent, () => DateTime(2030, 1, 14, 23, 59));
  final after = LimitChecker(
      spent, () => DateTime(2030, 1, 15, 0, 1));
  print(before.allowed(200));
  print(after.allowed(200));
}
```
You'll see `false` and `true`. You've tested midnight without waiting for it.
2. Find classes in your app that get their own tools:
``` In a terminal
grep -rnE "DateTime\.now\(\)|Random\(|getInstance\(" lib
```
3. Take one hit inside a rule, make the tool a parameter, and write the test that wasn't possible before.
4. List your shared objects and write next to each one what ends it: the app, the login or the screen. An object that knows a user and ends with the app is a bug that's waiting for the second user.
q: User A logs out and user B logs in on the same phone. B sees A's name for a second. What happened, and what's the lasting fix?
a: Something that holds the user lives as long as the app, not as long as the login. At logout, nobody cleared it, and the new screen read it before the fresh data arrived.
Clearing that one field helps until somebody adds the next one. Tie everything about a user to a session object and throw the whole session away at logout. Then there's nothing left that could be forgotten.
got: You can name the lifetime of every shared object in your app, and what ends it.
ref: Android: dependency injection explained | https://developer.android.com/training/dependency-injection?hl=en
ref: Flutter: how the layers are connected | https://docs.flutter.dev/app-architecture/case-study/dependency-injection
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
part: Why forms lose people
A form is a conversation in which only one side asks questions. Each question costs the other side a little work: read it, understand it, find the answer, type it with a thumb. When the work feels bigger than the reward, people leave.
So the best improvement is a missing field. For each one, ask: what do we do with the answer today? If nobody can say, remove it. If you can work it out, don't ask. The city often follows from the postcode.
part: Let the phone do the typing
A phone can show different **keyboards**. An email field needs the `@` key. An amount needs digits and a decimal sign. You choose the keyboard by telling the system what kind of field it is.
**Autofill** means that the system offers a value it already knows: an address, a saved password, a code that just arrived by message. It can only do that if you name the **meaning** of the field. Android calls this an autofill hint, and iOS calls it a text content type. Flutter passes both on with one setting:
``` Dart
TextFormField(
  keyboardType: TextInputType.emailAddress,
  autofillHints: const [AutofillHints.email],
  textInputAction: TextInputAction.next,
  autovalidateMode: AutovalidateMode.onUnfocus,
)
```
The third setting puts a "next" key on the keyboard, so the thumb stays where it is. The last one decides when the field is checked, and that's the next question.
part: When to complain
**Validation** means checking whether an answer can be right.
If you check at every letter, you call an email address wrong while the person is still typing it. If you check only at the end, they get five errors at once, some of them far up the page. The good moment is when they **leave the field**: they believe they're done, and they still remember it.
There's one exception. Once a field shows an error, check it at every letter, so that the message disappears as soon as the answer is right. `onUnfocus` alone doesn't do that. It checks again only when they leave the field. Flutter has a second mode for this, `AutovalidateMode.onUserInteractionIfError`. Switch a field to it once it shows an error.
A message needs two things: what's wrong, and what to do. "Invalid input" has neither. "The card number has 15 digits, and this card needs 16" has both. Put it next to the field, in words. A red border alone says nothing to someone who can't see red.
film: The same mistake, two moments
A text 2,2 96x11 Checked at every letter
a chip 6,16 42x16 sa
~x chip 54,16 40x16 Invalid email
B text 2,45 96x11 Checked when they leave
b chip 6,60 42x16 sa
~y chip 54,60 40x18 The @ is missing
> a hot; b hot :: Two people start typing the same email address in two versions of a form.
> x show bad; a bad :: The first form complains after two letters. The person has done nothing wrong yet.
> b "sam.mail.com"; a "sam.mail.com" :: Both go on typing, and both forget the @ sign.
> b bad; y show bad :: The second person leaves the field. Now the form speaks, next to the field, and says what's missing.
> b good "sam@mail.com"; y good "Fixed" :: They correct it. The message goes away at once, because a field with an error is checked at every letter.
> a dim; x dim :: The first form was right in the end too. But by then its message was noise.
part: Sending, and what can go wrong
After the tap on "Send", three things must hold. The button shows that something is happening and can't be tapped twice. The text stays in the fields until the server has said yes. An error from the server appears next to the field it belongs to.
Anyone can send a request to your server without your app, so the server has to check everything again.
part: A worked example
A wallet has a "send money" form with six fields: name, phone number, bank, amount, currency and a note. Go through them one by one.
- **Name and phone number** become one field with a contact picker. The app looks up the name and shows it for checking.
- **Bank** goes away, because the server knows it from the phone number.
- **Currency** goes away, because the account has only one.
- **Amount** gets the decimal keyboard. The available balance stands under it.
- **Note** stays and is marked as optional.
Three fields are left. If the network fails after the tap, all three keep their content, and a line above the button says: "Not sent. Check your connection and try again."
part: Common mistakes
- **Treating every row of digits as a number.** Phone numbers and account numbers can start with a zero, and a number type drops it. Use text with a digit keyboard. A number is something you calculate with.
- **Blocking paste.** It breaks password managers and leads to shorter passwords. Allow it everywhere.
- **Using the grey hint as the label.** It disappears with the first letter, and then nobody knows what the field was. Keep a label that stays visible.
ai: It checks names with a pattern that refuses "O’Connor", "Nguyễn" and people with one name. Ask it which real answers its pattern would refuse, and test with those.
do: Find what your own form costs. You need your app on any phone or emulator.
1. On an emulator, turn off the computer's keyboard in the settings of the virtual device, so that the phone's own keyboard appears.
2. Fill in your longest form with one thumb. Write down each moment when the keyboard covers something you need.
3. Go to each field and look at the keyboard. An email field without an `@` key has the wrong type.
4. Type half an email address and wait. If an error appears already, the check comes too early.
5. Turn on flight mode and tap "Send". Everything you typed should still be there, with a message that says what to do.
q: Should you clear the form when sending fails? And why is a check in the app not enough?
a: Never clear it. Keep every field, say what failed, and let them send it again with one tap. Retyping is the moment people leave.
The check in the app is only comfort. A request can reach your server without your app, so the server must check it again.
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
part: Why the question exists
Android and iOS are two different systems. Each has its own language, its own tools and its own building blocks for screens. An app for both means writing the same thing twice, and then keeping both copies the same for years.
All the ways to avoid that share **something**. They differ in **how much** they share. To compare them, cut an app into four layers: the screens, the rules (what's allowed, how a fee is calculated), the data (network and storage), and the parts that touch the system (camera, push, payment).
part: The four ways
- **Native twice** shares nothing in the app. Kotlin on Android, Swift on iOS. Each app uses the system's own buttons and gets new features as soon as the system has them.
- **Shared logic** shares the rules and the data. Kotlin Multiplatform compiles the same Kotlin code for both systems, and each app still draws its own screens.
- **Shared screens** share almost everything. Flutter brings its own drawing engine and paints every pixel itself. React Native also shares the code, but uses the system's own building blocks for the screen.
- **Web in an app** shows web pages inside a thin native shell. You can change them without a new release.
The part that touches the system is never fully shared. Somebody has to write a **bridge**: a piece of code that passes a call from the shared side to the native side. Often a plugin has it already. If not, it's you.
part: Where the saving is, and where it isn't
"Write once" describes the typing. Typing is only a part of the work. A phone from another maker still behaves differently, each store still has its own review, and permissions still have two sets of rules.
film: One feature, counted in days
A text 2,1 46x11 Native twice
B text 52,1 46x11 Shared screens
~a fill 4,14 20x24 screens
~b fill 26,14 20x24 screens
~c fill 4,40 20x14 rules
~d fill 26,40 20x14 rules
~e fill 4,56 20x18 test
~f fill 26,56 20x18 test
~g fill 54,14 42x24 screens once
~h fill 54,40 42x14 rules once
~i fill 54,56 20x18 test
~j fill 76,56 20x18 test
~k fill 54,76 42x14 bridge
> a show hot; b show hot; g show good :: An invented example. The screens are written twice on the left and once on the right.
> a plain; b plain; c show hot; d show hot; h show good :: The same goes for the rules. So far, sharing saves half.
> c plain; d plain; e show hot; f show hot; i show hot; j show hot :: Testing doesn't shrink. Two systems are two systems, whoever wrote the code.
> e plain; f plain; i plain; j plain; k show bad :: This feature needs something new from the system. The shared app needs a bridge, and the native apps don't.
> k 42x20 "bridge, again" :: Next year the system changes, and the bridge needs work again. The saving is real, but it's less than half.
part: The costs that come late
In the first month, every choice looks good. These costs come later:
- **Two teams drift apart.** The Android app rounds a fee up and the iOS app rounds it down, and nobody decided that.
- **You depend on one more party.** When a system gets a new version, your framework has to follow, and then your plugins, and then you.
- **Knowledge gets thin.** A team that shares screens still needs someone who can read a native crash report.
- **Leaving is expensive.** Shared rules can be kept if you change your mind about the screens. Shared screens have to be written again.
part: A worked example
A made-up shop has four developers, all good at one shared toolkit. It wants a catalogue, a basket and payment on both systems. Go through what hurts:
1. System features: push and a payment sheet. Good plugins exist, so there's little bridge work.
2. People: four can't staff two native teams with cover for holidays.
3. Look: the shop wants its own style, not the system's.
Everything points to shared screens. Now change one fact: the app's main feature is a live camera filter. Then the hard part sits in the system layer, on both sides, and sharing the easy screens saves little. Same team, other answer. The deciding question was where the **hard** work is.
part: Common mistakes
- **Choosing by a demo.** A list and a button look good everywhere. Try your hardest screen first, on an old phone.
- **Rewriting to fix quality.** A messy app that's rewritten by the same people under the same pressure becomes a messy new app. Find the cause first.
- **Copying a big company.** Their problem may be a thousand developers. Yours may be six.
- **Forgetting the exit.** Keep the rules free of screen code, whichever way you choose. Then a change of toolkit costs you the screens and nothing more.
ai: Asked which is best, it gives a balanced table. It doesn't know your team, your users' phones or your next two years. Those decide.
do: Write two recommendations that disagree. All you need is paper. Case one is a made-up bank with six developers. Case two is a camera app with six developers.
1. Draw the four layers for each: screens, rules, data, system.
2. Mark the layer with the most difficult work in each case.
3. For each of the four ways, write what's shared and what's still done twice.
4. Write one sentence: "I'd choose this, and it will hurt when ...".
5. Compare the two pages. They should come out differently, because the difficult work is in different layers. If they're the same, you've described your favourite tool and not the case.
q: "Cross-platform saves half the cost." What do you ask, and which part never becomes one?
a: Half of which cost? Writing screens and rules happens once, so that part does shrink. Testing on two systems, store releases, permissions and system upgrades still come twice, because the systems are still two. And the bridge to the system is extra work that native apps don't have. The saving is real, but it's smaller than half.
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
part: How an app gets eleven blues
Nobody plans a messy app. Someone needs a blue for a link and takes it from a picture. Someone else needs a blue for a button and picks one that's almost the same. After two years, the app has eleven blues, four sizes of the same title, and three dialogs that each close in another way.
That's ugly, but the real problem is **change**. When the brand gets a new blue, or the app gets a dark mode, someone has to find every copy and guess what each was for. The blue of a link and the blue of a chart may have the same value and still need different answers.
part: Tokens: a name for a job
A **token** is a name for a design decision. Instead of the value, the code uses the name. The important part is what the name says.
`blue-600` describes a look. If the brand becomes green, the name lies. `action` describes a job: the colour of things you can tap. It stays true when the value changes.
Most systems use two steps. The first list holds the raw values: `blue-600` is this exact blue. The second list gives jobs to them: `action` is `blue-600`. Screens may use only the second list. Dark mode is then a second version of that list, with the same names and other values.
Colours come in pairs. A background needs a text colour that can be read on it, so `action` has a partner `on-action`. Check the **contrast**, the difference in brightness, once per pair. The common accessibility rule, WCAG, asks for at least 4.5 to 1 for normal text, and 3 to 1 for large text.
film: Dark mode reaches everything with a name
T box 2,4 34x56 Tokens
a chip 5,18 28x18 action = dark blue
s chip 5,38 28x18 surface = white
P box 44,4 54x92 One screen
b chip 48,20 46x16 Pay button
c chip 48,42 46x16 Card
d chip 48,64 46x18 Old link, #1a3f8b
> a hot; b hot :: The button doesn't know its colour. It asks for the token named action.
> a plain; b plain; s hot; c hot :: The card asks for surface. Today, that's white.
> a good "action = light blue"; s good "surface = black"; c plain :: The user turns on dark mode. Two values change, in one place. No screen is touched.
> b good; c good :: The button and the card are right at once, because they only knew the names.
> d bad "dark blue on black" :: One link had its colour written into the screen. Now it can hardly be read, and only a person will notice.
part: Components: all states, one time
A **component** is a finished piece that everyone uses: a button, a text field, a dialog. The drawing usually shows one state. The work is in the others: pressed, focused, disabled, loading, error, with a very long word, and with text at double size.
If each team builds its own button, each one forgets a different state. If there's one button, a fix for the screen reader reaches the whole app.
part: Rules, and how to say no
The third part is the rules: which button for which purpose, one main action per screen, when a dialog is allowed. Without them, people use good pieces in confusing ways.
Someone must own the system and answer requests. A request for something slightly different is information: maybe a job is missing. If it is, it gets a name, and everyone can use it.
part: A worked example
A wallet has a red text for "payment failed", and a red button for "delete card". Both use the same value, written into the screens. In Flutter, the jobs can live in one class that belongs to the theme:
``` Dart
class AppColors extends ThemeExtension<AppColors> {
  const AppColors({
    required this.textError,
    required this.actionDanger,
  });
  final Color textError;
  final Color actionDanger;
  // copyWith and lerp are required too
}
```
The two fields hold the same red today. `ThemeExtension` is Flutter's way to add your own values to a theme. A light theme and a dark theme each get their own `AppColors` object.
Then dark mode comes. Red text on black must be lighter to be readable, but the button has white text on it, so it must stay dark. With two jobs, that's two values in one file. With one `red`, one of the two would be wrong.
part: Common mistakes
- **Names that describe the look.** `lightGrey` turns dark at night. Ask "what is it for?" and use the answer.
- **A button with 30 options.** Every option can meet every other, and nobody tests them all. Offer a few named variants.
- **Building everything first.** A system without screens is guesswork. Take pieces out of real screens, the most used first.
ai: It invents a new shade and a new radius for every screen, unless you give it the tokens and say "only these".
do: Count the holes in your own app. The commands are for a Flutter project, in its main folder.
1. Count the colours that are written directly into the code:
``` In a terminal
grep -rnE "Color\(0x|Colors\." lib | wc -l
```
2. List the exact values, with the most used ones first:
``` In a terminal
grep -rhoE "Color\(0x[0-9A-Fa-f]+\)" lib | sort | uniq -c | sort -rn
```
Values that differ in one digit are usually one decision that was made twice.
3. Write the job next to each of the top ten: text, background, action, error. One value with two jobs needs two names.
4. Move one job into your theme and use it in one screen. Turn on dark mode and compare that screen with one you haven't touched.
q: Two teams need a button that's slightly different from the shared one. What do you do? And why is `surface-warning` a better name than `yellow-200`?
a: Ask why. If there's a real new job, add a variant with a name for that job, for everyone. If it's taste, say no. Each option multiplies the cases that must be tested, and a component with 30 options isn't shared any more.
`surface-warning` says what the colour is for. That stays true in dark mode and with a new brand, while `yellow-200` becomes a lie as soon as the value changes.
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
part: Why the rewrite fails
The new app has to do everything the old one does before anyone can use it. Meanwhile, the old one gets new features, because the business can't wait. You're chasing something that moves.
The second problem is worse. The old code contains rules that nobody remembers. A strange `if` may be there because one phone model sends an empty date. A rewrite loses such rules, and your users find them again, one by one.
part: First, pin down what it does today
You can't change code safely if you can't notice that you broke it. So write tests first, but of a special kind. A normal test says what the code **should** do. A **characterization test** says what it **does**, right or wrong.
``` Dart
test('what fee() does today', () {
  expect(fee(1000), 18);
  expect(fee(0), 0);
  expect(fee(-5), 0); // odd, but true today
});
```
You find the numbers by running the code and copying its answers. Don't fix the odd ones yet. Somebody may depend on them. Changing the structure and changing the behaviour are two jobs, so do them in two steps.
part: Then build a boundary
The **strangler fig** is a plant that grows around a tree until the tree isn't needed any more. The method works the same way.
First, find a **seam**: a place where you can put something between two parts of the code. All screens that calculate a fee now ask one small class, and that class calls the old code. Nothing has changed for the user. Release it.
Now build the new part behind the same class. A **feature flag**, a switch that you control from the server, decides which part answers. You begin with very few users. If something is wrong, you turn the switch back. That matters on phones, because a released version can't be taken back.
film: Growing around the old part
S chip 34,3 32x14 Screens
B chip 34,26 32x18 Boundary
O box 4,56 40x40 Old part
~N box 56,56 40x40 New part
o fill 9,72 30x18 100% of calls
~n fill 61,86 30x4
> S hot; B hot; O hot :: Every call now goes through the boundary. The old part still does all the work.
> S plain; B plain; O plain; N show hot :: The new part is built behind it. Nobody uses it yet, so it can be released unfinished.
> n show; B hot "1% go right" :: The switch sends a few calls to the new part. You compare its answers with the old ones.
> n hide; N bad "Wrong for 0"; B "0% go right" :: A difference appears: an old rule nobody knew. You turn the switch back. Few people noticed.
> N good "New part"; n show 61,72 30x18 good "100% of calls"; o hide; O dim; B "100% go right" :: The rule is added, and the share grows step by step until everything goes to the new part.
> O hide; B plain "Boundary" :: The old part is deleted. Only now is the work done.
part: Compare before you trust
For code that only calculates or reads, there's an even safer step. Run **both** parts, show the user the old answer, and report when the two differ. That's a **shadow run**. Each difference is either a bug in the new part or a rule that you didn't know.
Never do this with actions. Two parts that both send the money send it twice.
part: A worked example
A wallet calculates its fees inside three screens, each a little differently. The new fee table comes next quarter.
1. Write characterization tests for all three. One rounds up, and two round to the nearest unit.
2. Create the boundary and let all three screens use it:
``` Dart
class Fees {
  int feeFor(int amount) {
    final old = oldFee(amount);
    final now = newFee(amount);
    if (old != now) report('fee differs', amount);
    return flags.newFees ? now : old;
  }
}
```
3. Release with the flag off. In this example, 2 of 1,000 calls report a difference, all with an amount of 0. The old code charged nothing, and the new code charged the minimum.
4. Ask the business which one is right. They say 0. Fix it, and watch the reports stop.
5. Turn the flag on for 1%, then 10%, then everyone. Count how often the old answer is still used, in every app version that people have. When the count stays at zero, delete `oldFee`, the comparison and the flag.
part: Common mistakes
- **Starting with the ugliest code.** Ugly code that never changes costs nothing. Start where you often have to make changes.
- **Cleaning up and changing in one step.** When something breaks, you can't tell which one did it. Use two commits, or two releases.
- **Stopping at 90%.** The last part is boring, so both versions stay for years and every change is made twice. Plan the deletion from the start.
ai: It rewrites a strange-looking `if` into something clean. That `if` was a fix for one server that sends an empty date. Let it write the characterization tests first, and allow the change only after they pass on the old code.
do: Practise on the ugliest function you know that takes values and returns a value.
1. Write a test with five normal inputs and a wrong expected value such as `-999`. Run it. The error message shows you the real answer.
2. Copy the real answers into the test. Run it again, and it passes. You've pinned down today's behaviour.
3. Add the strange inputs: zero, a negative number, an empty text, a very long one. Mark surprising answers with a comment, and don't fix them.
4. Now clean up the function. Run the tests after every small step.
5. Break it on purpose: turn a `<` into `<=`. If no test fails, your tests have a hole at that border. Add a case for it.
q: Why do you pin down behaviour that's clearly odd? And how do you know that the old part can be deleted?
a: Because someone may depend on it, and because you want to change only one thing at a time. First the structure, with the same answers. Then the odd rule, as its own decision.
For the deletion, measure. Count the uses of the old part in production, on all app versions still alive. When the count has been zero for a while, delete it. On phones that takes longer than on servers, because people keep old versions.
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
