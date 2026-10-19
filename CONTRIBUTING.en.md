# CONTRIBUTING — Tacpendium

> This is the English version. **The Japanese [`CONTRIBUTING.md`](CONTRIBUTING.md) is the authoritative version.**

## 1. Pull requests are not accepted

- **Pull requests are not accepted.** The feature is disabled on the public repository, and even the repository owner cannot open one.
- The repository is public so that others can find critical defects, for transparency, and as an audit trail — not for collaborative development.
- Issues and Discussions are also closed (see `SUPPORT.md` §3 for the reasons).

## 2. What we welcome

| What | Where |
|---|---|
| **Reports of security problems** | Private vulnerability reporting on the public repository (`SECURITY.md` §2) |
| **Corrections to frame data** | Email `plexiblinp.contact@gmail.com` (`SECURITY.md` §5) |
| Requests from rights holders / inquiries about the origin of the data | Same as above |
| Feedback and bug reports (no reply needed) | [Feedback form](https://docs.google.com/forms/d/e/1FAIpQLScU9atQeYhPFm1eMJrNTHItL00f1COh6NTqgnLB5HXADMThIg/viewform) (we cannot reply through it; please do not include personal information. Use email for anything that needs an answer, and `SECURITY.md` for vulnerabilities) |

- **Errors in frame data are accepted as reports.** Direct changes (commits) are not accepted; the developer checks the report and makes the fix.
  - Please include **how you measured it** (steps in training mode, the characters and conditions used) and **when you measured it** (values change with game updates).
  - Do not copy content from other people's videos, articles, strategy sites or official materials. The data in this project is collected as factual information measured in the game and entered by hand (`NOTICE` §2).

## 3. License of code or data attached to reports (inbound = outbound)

If code or data attached to a report is taken in, **it is accepted under the same license that applies to the part it goes into.**

| Goes into | License |
|---|---|
| Application (layer A) | `AGPL-3.0-or-later` |
| Game data (layer B: `character_data/` and the corresponding part of `migrations/`) | `CC-BY-SA-4.0` |
| Development operations docs and tools (layer C: `scripts/` / AI operation rules / handover documents) | `MIT` |

`REUSE.toml` is authoritative for which layer applies. If you cannot send something under these terms, let us know before sending it.
