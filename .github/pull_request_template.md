<!--
<<<<<<< before updating
Title and Changelog lines: imperative, sentence case, no trailing period, no
em dashes. They become the release notes. One pull request can carry several
changes; split only when a part is risky on its own, has to be revertable on
its own, or ships at a different time. Label it with an area:, and with a
type: when it has no Changelog section. CONTRIBUTING.md has the type ladder.
=======
The title and every Changelog line become release-notes copy: imperative,
sentence case, no trailing period, one line, no em dashes. Say what changed,
not which files moved. One pull request can carry several changes; split only
when a part is risky on its own, has to be revertable on its own, or ships at
a different time.

The first three sections are what someone reads before merging: about ten
lines in all. Delete one that has nothing to say.
>>>>>>> after updating
-->

## What changed

<!-- What is different now, and the problem it solves. -->

<<<<<<< before updating
<!-- The situation this changes. Link the issue. -->

## What

<!-- What changed, in a few lines. The diff is the record; this is the summary. -->
=======
## Left or needs a decision

## Failed or not checked

<!-- Includes any check or lint rule you suppressed. -->

<details>
<summary>Changelog, checks and sources</summary>
>>>>>>> after updating

## Changelog

<!--
One line per change: - type: text. The type is feature, fix, chore, docs or
skip; chore and docs are counted in the notes, not listed. For example:

- feature: Add a storage section to chapter settings
- fix: Open a storage group from anywhere on its tile

Leave it empty for a single change and the notes use the title and the type:
label instead (the pr-labelled status warns that it did).
-->

## How I checked it

<<<<<<< before updating
<!-- `.claude/suite-check.py` green, plus anything a gate cannot see: a real launch, a screenshot. -->
=======
<!-- What you ran and what it said: `python3 .claude/suite-check.py`, tests,
or a manual check in the running app. -->

## Assumptions, sources and follow-ups

---

- [ ] A Changelog line per change, or a `type:feature`, `type:bug`, `type:docs` or `type:chore` label for a single change, typed by the test in CONTRIBUTING.md rather than by the verb.
- [ ] Labelled with an `area:`. `pr-labelled` stays pending until it has that and one of the two above.
- [ ] Generated files and lockfiles were regenerated, not hand-edited.

</details>
>>>>>>> after updating
