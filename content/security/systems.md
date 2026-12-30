== secfiles | 3 | Linux file permissions
what: A readable file can still be unreachable if a directory on the path denies traversal.
know: A process acts with an identity. Its effective user and group memberships determine the applicable permission class in this simple model.
part: Decode the nine bits
Read owner, group and others in that order. In each triplet r means read, w means write and x means execute. A dash means absent. On directories x means traversal. Check the owner class first, otherwise the matching group, otherwise others. Assume no extra grants or elevated privileges.
part: A worked example
With `rw-r-----` the owner can edit and the group can read. A group reader also needs traversal through each parent. Replacing the file involves directory permissions.
ai: Combining all three triplets can give someone permissions they lack.
do: Annotate the mode and draw the path to the file. Repeat with group traversal removed.
q: Can a person who knows a filename necessarily read it?
a: No. The path and the file each have their own access checks.
got: You can distinguish listing a directory from opening a file.
ref: Linux path resolution | https://man7.org/linux/man-pages/man7/path_resolution.7.html
ref: OWASP Authorization | https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
seq: A Reader user; B Folder box; C File file-text
A>B traverse :: The folder permits group traversal.
B>C read :: The owner group has read access.
A!C write :: The group lacks write access.
lab: Permission worksheet
Owner Lee · group audit
File rw-r----- · parents traversable
A Lee owner
B Sam audit
C Joy other
? Which non-owner can read? Use a letter. | B | Read the middle triplet. | Sam is in audit and has read access.
? How many identities can write the contents? | 1 | Count applicable write bits. | Only the owner can write.

== secproc | 3 | Process trees and malware triage
what: A running program is a process. A process tree records which program started another, helping explain unusual activity.
know: A process identifier (PID) names one running instance. PPID records the parent in this snapshot. Identifiers may be reused.
part: Follow a suspicious child
Start with the host, event time and PID. Follow the parent record and compare it with expected software, user and schedule. Malware is software used to cause harm. An unexpected parent is a clue that needs investigation before classification.
part: A worked example
An updater launching a helper during an approved update makes sense. A document viewer launching the same helper deserves review. Preserve the records and ask the endpoint owner about approved extensions.
ai: A filename alone cannot establish that software is safe or malicious.
do: Draw both process trees and identify a record that might explain the anomaly.
q: Why retain process start time?
a: A later process may reuse the same identifier on the same host.
got: You can describe an unusual chain without claiming a confirmed intrusion.
ref: MITRE ATT&CK knowledge base | https://attack.mitre.org/
ref: NIST Forensic techniques | https://csrc.nist.gov/pubs/sp/800/86/final
seq: A Viewer file-text; B Helper cpu; C Monitor eye
A>B launch :: The viewer starts a process.
B>C event :: The monitor records both identifiers.
C# compare :: The expected parent is an updater.
lab: Parent trace
PID PPID name
10  1    updater
11  10   helper
20  1    viewer
24  20   helper
Expected helper parent = updater
? Which helper PID is unusual? | 24 | Compare the parent identifiers. | Only 24 has a parent other than the updater.
? What is its parent PID? | 20 | Read that child’s PPID. | The initiating process is viewer.

== secwin | 3 | Windows sign-in records
what: Windows event 4624 records a successful logon on the computer that created the session.
know: Logon type 2 means interactive, 3 means network and 10 means remote interactive. The logon ID groups related events on that host.
part: Recognize an unexpected session
Compare the account, machine, method and time against the approved job. Backup software may need network access to a share. A remote desktop session under the backup account deserves separate investigation.
part: A worked example
A type 3 record at backup time agrees with the expected job. A type 10 record could reflect maintenance or account misuse. Consult change records and the owner before drawing conclusions.
ai: A successful sign-in establishes acceptance, not human intent.
do: Write a detection rule for unexpected methods and describe one legitimate exception.
q: What could an immediate account suspension interrupt?
a: Backups could stop. Coordinate urgent containment with the service owner.
got: You can classify a sign-in and name the evidence still needed.
ref: Windows sign-in records | https://learn.microsoft.com/en-us/windows/security/threat-protection/auditing/event-4624
ref: OWASP Logging | https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
seq: A Backup hard-drive; B Server server; C Analyst user
A>B network :: A scheduled job accesses a share.
B>C type 3 :: The method matches the job.
B!C type 10 :: The same identity appears in a remote desktop session.
lab: Logon desk
Host Vault · 4624 · backup
Expected type 3
ID 71 type 3
ID 72 type 10
ID 73 type 3
? Which logon ID needs review? | 72 | Compare each type with 3. | The remote interactive session is unusual.
? How many events match the expected method? | 2 | Count network logons. | IDs 71 and 73 use network logons.

== secmemory | 3 | Memory safety and crashes
what: A memory safety defect lets software access memory beyond its intended bounds or lifetime.
know: A buffer holds a limited number of bytes. Native libraries can introduce memory risks into otherwise managed applications.
part: Check the whole allocation
An out-of-bounds write may corrupt adjacent state or terminate the program. A use-after-free accesses an object after its storage was released. Validate available input, length arithmetic and reserved space before copying. Prefer checked APIs and memory-safe implementations.
part: A worked example
An eight-byte buffer with a one-byte terminator fits seven payload bytes. Eight payload bytes would require nine in total. Reject the input before writing.
ai: A crash report alone cannot establish control of the process.
do: Write expected outcomes for zero, seven and eight payload bytes in the example. Record the affected component and build.
q: Does a managed interface eliminate native risks?
a: Native plugins have separate memory contracts even when called from Dart.
got: You can specify a boundary regression test.
ref: MITRE out-of-bounds writes | https://cwe.mitre.org/data/definitions/787.html
ref: NIST Secure software development | https://csrc.nist.gov/pubs/sp/800/218/final
seq: A App smartphone; B Decoder cpu; C Buffer box
A>B eight bytes :: The input is measured in bytes.
B# reserve one :: A terminator also needs space.
B!C reject :: The check prevents an oversized copy.
lab: Decoder accounting
Capacity 16 bytes
Reserve 2 bytes for metadata
A payload 12
B payload 14
C payload 15
? Maximum payload in bytes? | 14 | Subtract the reserved bytes. | Sixteen minus two leaves fourteen.
? Which sample must be refused? | C | Compare each payload with the maximum. | C requires seventeen bytes total.

== secgroups | 3 | Active Directory and privilege
what: Active Directory manages identities and resources. Nested security groups can give a user rights indirectly.
know: An access control list associates identities with rights. In this exercise every link grants membership and there are no deny rules.
part: Trace indirect access
Follow each account through every group to its permitted actions. Remove the narrowest unintended relationship. Review the effective rights again using a refreshed sign-in, since an older access token can retain earlier group membership.
part: A worked example
A help desk role needs tickets. If membership in the payment team also gives it refund approval, remove that nesting while preserving the finance group’s access.
ai: Removing all group memberships could interrupt legitimate work.
do: Draw both membership paths and find a rule that preserves the intended permissions.
q: Why test an allowed action after fixing the denial?
a: A policy that refuses everything can pass every negative test while breaking ordinary work.
got: You can identify an unintended grant and verify the corrected roles.
ref: Active Directory groups | https://learn.microsoft.com/en-us/windows/security/identity-protection/access-control/active-directory-security-groups
ref: Active Directory overview | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/get-started/virtual-dc/active-directory-domain-services-overview
seq: A User user; B Help users; C Finance landmark
A>B member :: The user joins support.
B>C nested :: Support inherits a finance right.
C#! excessive :: The user can now approve refunds.
lab: Inherited access
Mia → Help → Tickets
Help → Pay → Refund
Bo → Pay
Only Bo may approve refunds
? Which group gives Help the extra right? | Pay | Follow the second line. | The link to Pay grants approval.
? Who should retain approval? | Bo | Find direct membership. | Bo has an intended finance role.
> A | Mia reads tickets | allow
> B | Mia approves refund | block
> C | Bo approves refund | allow
+ Remove Help from Pay | B
+ Remove Pay approval rights | B,C
+ Remove Mia from Help | A,B
