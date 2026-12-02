# 0035: Fit the verification steps and enter codes in boxes

- **Status:** Accepted
- **Date:** 2026-12-02
- **Supersedes:** None
- **Superseded by:** None

## Context

The owner asked whether the reCAPTCHA challenge and the phone country list
fit their dialogs, and for a code field made of boxes. In the harness, the
reCAPTCHA frame was 534 × 620 px on a desktop but only 274 px wide on a
390 px window, while Google's image challenge needs 400 × 580 px; it would
be cut off. The open country list ran past the phone dialog's bottom edge
and was clipped by the dialog. The website page inside the frame cannot be
tested here, because the harness does not load Google.

## Decision

- The reCAPTCHA frame always lays out at 534 × 620 px, the size that holds
  the challenge on a desktop, and scales down as a whole to fit a narrower
  dialog or page. Taps still land where they show.
- While the country list is open, the phone dialog lets it overflow its
  edge, over the backdrop.
- The verification code is six boxes, one digit each. Typing moves on,
  Backspace moves back, the arrow keys move between boxes, and paste or
  one-time-code autofill fills every box.

## Consequences

- The challenge fits at every width, but on a phone-sized window it shows
  smaller than Google draws it.
- On a window shorter than the frame, the dialog scrolls, as before.
- The boxes assume six-digit codes. The old field asked for at least six
  and allowed more; a longer code would be cut to six.
