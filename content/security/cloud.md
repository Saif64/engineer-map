== seciam | 9 | Cloud roles and least privilege
what: A cloud workload is software acting under an identity. Its permissions determine the consequences of a software failure.
know: Identity and access management (IAM) connects a principal, action, resource and conditions.
part: Grant the smallest useful scope
Begin with a job description. Match each required action to a resource. Use workload roles and short-lived credentials where supported. Review inherited grants and effective decisions under the provider’s policy model.
part: A worked example
A receipt renderer needs to read templates and create PDFs in a single location. It has no business deleting archives or managing identities. Separate maintenance rights.
ai: A narrowly named role can still have broad permissions.
do: Write two positive and two negative access tests for the renderer.
q: Why avoid shared workload identities?
a: They combine privileges and make attribution more difficult.
got: You can translate a job into an enforceable permission boundary.
ref: AWS identity best practices | https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html
ref: OWASP Authorization | https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
seq: A Renderer file-text; B Role key; C Archive database
A>B request :: The renderer receives a scoped identity.
B>C write PDF :: The required output is permitted.
A!C delete :: The archive rejects an unrelated operation.
lab: Role comparison
Required read template + write PDF
A read template only
B both required grants
C both plus admin
? Which role is sufficient and minimal? | B | Check missing and excess rights. | B contains exactly the required grants.
? Which role fails on output? | A | Find the missing write permission. | A cannot save the result.

== secbucket | 9 | Private storage and sharing
what: Object storage groups files under policies. A private bucket can still have overly broad access from an authorized role.
know: Evaluate public access, identity grants and delegated links separately.
part: Trace the reader
Block unintended public exposure, narrow role access and bound delegated links by object, purpose and lifetime. Treat a signed link as sensitive while usable. Document how to withdraw access.
part: A worked example
A short-lived receipt link accidentally appears in analytics. Removing public access from the bucket is useful but does not necessarily invalidate an already authorized link. Follow provider-specific revocation procedures.
ai: Encryption at rest cannot prevent an authorized service from delivering plaintext to the wrong person.
do: Inventory every reader of a private receipt and define when each permission should end.
q: Why exclude signed links from telemetry?
a: A reader of those logs might obtain a usable temporary grant.
got: You can distinguish anonymous access from delegated authority.
ref: S3 public access controls | https://docs.aws.amazon.com/AmazonS3/latest/userguide/access-control-block-public-access.html
ref: AWS identity best practices | https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html
seq: A Owner user; B Portal server; C Bucket hard-drive
A>B receipt :: The portal confirms ownership.
B>C delegate :: A limited access grant is created.
B>A link :: The link needs protection until it expires.
lab: Link lifetime
Current minute 30 · valid before expiry
A receipt X expires 18
B receipt X expires 35
C receipt Y expires 45
? Which unexpired grant covers X? | B | Check object and expiry. | A has expired. C names another object.
? How many minutes remain for B? | 5 | Compare 35 to the clock. | The remaining window is five minutes.

== secpods | 9 | Containers and Kubernetes
what: Containers isolate processes while usually sharing a host kernel. Kubernetes schedules workloads in pods and can give them service identities.
know: A namespace groups resources. Role-based access control (RBAC) governs API permissions. Network policy addresses a different boundary.
part: Separate the layers
Use minimal images, restricted runtime privileges and narrow service accounts. Avoid mounting an API credential when the workload needs none. Enforce network policy with a supporting network implementation.
part: A worked example
A metrics reader needs to list pods in one namespace. A cluster-wide binding grants unnecessary reach. A limited role does not automatically prevent network contact with other services.
ai: A namespace name alone does not enforce isolation.
do: Draw separate arrows for API permission and network traffic. Label the control on each.
q: Would a firewall replace a Kubernetes role check?
a: No. A permitted connection may carry operations with different authorization requirements.
got: You can identify which layer must change after an unexpected access.
ref: NIST Container security | https://csrc.nist.gov/pubs/sp/800/190/final
ref: Kubernetes role permissions | https://kubernetes.io/docs/concepts/security/rbac-good-practices/
seq: A Pod box; B API server; C Policy shield
A>B list pods :: The workload requests metadata.
B>C authorize :: RBAC checks the namespace and action.
C>B scoped :: Only the permitted namespace is allowed.
lab: Binding review
Goal list pods in blue only
A blue list pods
B cluster list pods
C blue read secrets
? Which binding exactly matches? | A | Check namespace, action and object. | Only A has the required limited grant.
? Which binding extends the same action cluster-wide? | B | Look for a scope change. | B expands visibility beyond blue.

== secbuild | 9 | CI pipelines and dependencies
what: A build pipeline converts source into a release. Dependencies, automation and build workers all influence what ships.
know: A software bill of materials inventories components. Provenance records how an artifact was produced.
part: Protect the release path
Pin reviewed dependencies, isolate untrusted builds from publishing credentials and require an independent release decision. Verify artifact identity against trusted provenance and expected builder policy before deployment.
part: A worked example
A tested package has digest D8, a fingerprint of its exact bytes. The deployment candidate is D9 with the same filename. Hold promotion and reconcile the discrepancy. A rebuild may legitimately differ, but its evidence must be reviewed.
ai: A digest obtained beside an untrusted download cannot establish an approved source.
do: Draw the chain from reviewed source to the running release. Include the party allowed to approve promotion.
q: Does provenance prove the code is free of defects?
a: It records origin and build claims. Review and tests still determine quality.
got: You can explain what each release record proves.
ref: NIST Secure software development | https://csrc.nist.gov/pubs/sp/800/218/final
ref: SLSA provenance | https://slsa.dev/spec/v1.2/provenance
seq: A Source git-branch; B Build hammer; C Release rocket
A>B revision :: A reviewed change enters the builder.
B>C D8 :: The tested artifact has a recorded identity.
C#! D9 :: A different candidate needs investigation.
lab: Release gate
Approved builder North · digest D8
A North D8
B North D9
C South D8
? Which candidate meets both conditions? | A | Match builder and digest. | A satisfies the fictional release policy.
? Which candidate has the wrong digest alone? | B | Compare artifacts from North. | B differs from the tested bytes.

== secrotate | 9 | Secrets and safe rotation
what: Rotation replaces a credential. Revocation ends the old credential’s authority. A complete response needs both, plus evidence about prior use.
know: Treat a leaked secret as potentially copied. Removing its visible source is only one cleanup step.
part: Plan for continuity
Use the approved incident process. Contain active misuse urgently. For planned rotation, inventory consumers, issue a narrow replacement, migrate them, confirm success and revoke the old grant. Check delayed jobs and rollback configuration.
part: A worked example
A web process adopts version two, but a nightly task still uses version one. Planned retirement would interrupt that task. Confirm the migration or activate an approved fallback.
ai: An emergency may require immediate revocation before all consumers migrate.
do: Write a rotation checklist including one test of the old grant and one of the new grant.
q: Why check deployment rollback after rotation?
a: An old deployment can reference a retired secret and cause a second outage.
got: You can verify revocation without printing credential values.
ref: OWASP Secrets Management | https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html
ref: AWS identity best practices | https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html
seq: A Owner user; B Store key; C Job clock
A>B issue v2 :: A replacement is available.
B>C migrate :: The job receives the new grant.
C>A healthy :: The owner verifies migration before planned retirement.
lab: Credential inventory
Approved release R8 · current v2
A web R8 v2
B job R8 v1
C web R7 v2
? Which consumer still references v1? | B | Read the last column. | The job is still on the previous grant.
? Which row has a different release? | C | Compare against R8. | C uses current credentials but an unapproved build.
> A | A · Current release and key | allow
> B | B · Retired key | block
> C | C · Wrong release | block
+ Enforce approved release | C
+ Disable all workers | A,B,C
+ Reject retired credentials | B
