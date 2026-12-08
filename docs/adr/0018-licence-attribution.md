# ADR-0018: GPL-3.0 with an attribution term

**Status:** accepted, 2026-12-05.

## Context

The launcher has been GPL-3.0-only since 2026-10-04 (ADR-6: SignPath
Foundation signs only for an OSI licence). The author asked (2026-12-05) that
anyone may copy the launcher, but must credit it and him.

GPL-3.0 already makes every copy keep the copyright notice and the licence,
mark its changes and stay under the GPL. It does not put the credit on a
fork's screens: section 5(d) has a modified version show the Appropriate
Legal Notices only when the original does, and the About section credited
the fonts, the icons and Prism, but not the launcher itself. MIT and
Apache-2.0 were weighed and refused: both keep the notice in the files only
and let the code into closed-source programs.

## Decision

- The launcher stays GPL-3.0-only, with three additional terms under its
  section 7 in `ADDITIONAL-TERMS.txt`: (b) every copy keeps the notice
  "Kapital Launcher, Copyright 2026 Alessandro Gekeler" and shows it in its
  interface, (c) a modified version is marked as changed and is not passed
  off as the original, (e) the names, logo and chapter art are not licensed.
- The About section's first card, Licence, shows that notice, the licence
  with its terms and no warranty, the full texts, and the source link.
  `lib/licences.ts` holds copies of `LICENSE` and `ADDITIONAL-TERMS.txt`,
  because the dev server serves nothing above `frontend/`; a test holds the
  copies equal to the originals.
- The copyright holder is the author by name. Kapital is not a legal person.

## Consequences

- Section 7 lets anyone who receives the code remove a further restriction,
  but (b), (c) and (e) are terms the GPL itself permits, so they stay. The
  licence is still GPL-3.0 for SignPath and GitHub.
- Most commits are written with Claude. Code without human authorship may not
  be copyrightable (US Copyright Office, Copyright and Artificial
  Intelligence, Part 2, January 2025), which weakens any licence on those
  parts. Not decided here.
