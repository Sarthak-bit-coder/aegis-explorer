# Public repository check

The repository is **already public**. Checked 9 December 2026 across all 126 commits on every branch known to this computer.

## What we looked for
| Looked for | Found |
|---|---|
| Keys from Anthropic, OpenAI, GitHub, AWS, Google, Slack and Vercel, private keys, signed login tokens | None |
| Passwords, Wi-Fi names or tokens written into code | None. Tests use the made-up values `sk-test` and `forged` |
| `.env` files, key files or credential files ever committed | None |
| Email addresses and phone numbers inside files | None |
| Folder paths from a team computer | Two documents, now cleaned. Older commits still show the Windows user name |
| Names and email addresses on commits | Yes. Every commit shows its author's name and email address |

Checked again on 9 December 2026 after the homepage and menu changes: no secrets in the new code, no inline scripts, every link to another site blocks access back to ours, `npm audit` reports no known problems, and the security headers in `vercel.json` are unchanged.

This was a pattern search, not proof. Pictures, 3D models and print files were not searched.

## Do now
- [ ] Decide whether the email address on commits should stay public. For new commits, turn on "Keep my email addresses private" in GitHub settings and set the no-reply address in git. Old commits keep the old address.
- [ ] Put a team contact in `scripts/ownership.json`, then rebuild the print files. It still holds placeholder text.
- [ ] Protect `master`: require a pull request before merging. Merging publishes the site.

## Before adding any key
- [ ] Keep it in the host's environment settings. Never put it in a file in this repository.
- [ ] Set a spending limit with Anthropic and a request limit on the host.
- [ ] If a key ever reaches a commit, cancel the key first. Deleting the file is not enough.

## Before every push
- [ ] No real calls, places, patients, officers or agencies in examples
- [ ] No students' names, school or phone numbers on the site
- [ ] GitHub's secret scanning and push protection stay on (both were on when checked)
