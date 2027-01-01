# 0055: Swash on means consent

- **Status:** Accepted
- **Date:** 2026-12-29
- **Supersedes:** None
- **Superseded by:** None

## Context

A data partner requires its own consent text in every app that shares data, and an
opt-out in the privacy settings. The owner set three rules: consent belongs to one
device, it does not cover data from before the answer, and without consent nothing
may be collected.

A separate sharing setting, stored per account in the user service, was built first
and dropped. Collecting without sharing is not allowed, and one answer per account
cannot describe two devices.

## Decision

- There is one setting, the coordinator's `isActive`. On means the member accepted
  the consent text in this browser. Off means no consent, and nothing is collected
  or sent.
- The last onboarding step is the consent text. **Accept** turns Swash on and asks
  for site access. **Decline** leaves it off. Sign-up, login, and restore all end
  there, so a member who logs in again is asked again.
- Turning Swash on later, from Your data, the toolbar popup, or the v3 upgrade,
  shows the same text first. Turning it off needs no question and works at once.
- **Your data › Privacy settings** holds the switch, named "Swash is on" or "Swash is
  off". The note below it says "When the toggle is Off, we will not collect, sell or
  share your personal information". The toolbar popup switches the same setting.
- The card leaves out the partner's example label, "Do Not Sell or Share My Personal
  Information". Beside a switch that is on when sharing is allowed, it reads the wrong
  way round.
- The agreement line, the age line, **Decline**, and **Accept** stay at the bottom of
  the dialog or page while the text scrolls. From 650 px of window height, a laptop
  shows the whole text at once.
- The answer stays in the browser. No service stores it, and backups do not hold it.
- Members from before the update keep their setting and are not asked. Onboarding
  asked them to accept the earlier "Before you start" step.
- "Before you start" is removed from sign-up. The consent text and the footer of every
  onboarding step link the Privacy Policy and the Terms of Use.
- The partner approved the wording of the consent text, and `test/ui/consent.test.ts`
  holds it. A change needs a new approval.

## Consequences

- The release needs no user service change and no server filter.
- There is no central record of who accepted, or when.
- Data sent before a member turns Swash off stays with the service.
- The card differs from the partner's example in its label and note, so the owner has to
  discuss it with the partner.
