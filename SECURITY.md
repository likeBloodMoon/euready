# Security policy

## Supported versions

euready is 0.x, so security fixes go into the latest minor release only. Upgrading to it is
how you get a fix; there are no backports. Each minor release gets security fixes until the
next minor release is out, and the last 0.x release gets them until twelve months after 1.0.

| Version | Security fixes |
| --- | --- |
| 0.1.x | Yes, until 0.2.0 is released |
| Older | No |

## Reporting a vulnerability

Please report it privately through GitHub: open the repository's Security tab and choose
"Report a vulnerability", or go to
https://github.com/likeBloodMoon/euready/security/advisories/new. That opens a private advisory
only the maintainer can see. Do not open a public issue or pull request for it.

Include what you can of:

- the version (`euready --version`) and how you ran it (CLI, GitHub Action or agent skill);
- what an attacker controls, such as the files of the repository being scanned or an Action
  input, and what they gain;
- a way to reproduce it. A small repository or a few commands is ideal.

You should get an answer within seven days. Once the problem is confirmed, the fix is
released as soon as it is ready and the advisory is published with it. You are credited in
the advisory unless you would rather not be.

## What counts

euready reads every file in a repository nobody has vetted, starts eaa-kit as a child
process, and runs in CI with credentials in its environment. In scope:

- repository content that makes euready run a command, write outside its output files, hang,
  or run out of memory;
- a report (text, JSON, SARIF, Markdown) that lets scanned content inject markup or script
  where the report is displayed, including the GitHub job summary;
- anything in the GitHub Action that lets an input or scanned content run commands.

Out of scope: findings that are wrong but not exploitable (please open an ordinary issue),
and vulnerabilities in eaa-kit itself, which has [its own policy](https://github.com/likeBloodMoon/eaa-kit/blob/main/SECURITY.md).

## Software bill of materials

euready has no runtime dependencies. Every release still has a CycloneDX SBOM attached on the
[releases page](https://github.com/likeBloodMoon/euready/releases), made by the same step
euready asks other projects to add.
