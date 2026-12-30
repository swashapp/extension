# Architecture Decision Records

ADRs own durable decisions, rationale, and trade-offs. The
[active plan](../PLAN.md) owns current execution, verification, and next steps;
the [architecture baseline](../ARCHITECTURE.md) owns code-verified current facts.

## Workflow

1. Copy [`0000-template.md`](0000-template.md) to the next four-digit number.
2. Keep the record short and start with `Proposed` status.
3. Resolve it as `Accepted` or `Rejected` and update this index and the active
   plan in the same change set.
4. Treat accepted decision text as immutable. To change it, add a numbered ADR
   with `Supersedes` linking the old record. In the old record, change only its
   status to `Superseded` and its `Superseded by` field to link the new record.
5. Keep current implementation status and next work out of ADRs; link to the
   active plan instead.

## Index

| ADR                                                          | Status     | Decision                                                            |
| ------------------------------------------------------------ | ---------- | ------------------------------------------------------------------- |
| [0001](0001-agent-governance.md)                             | Accepted   | Establish repository agent governance                               |
| [0002](0002-five-tab-dashboard.md)                           | Accepted   | Reorganize the dashboard around five tabs                           |
| [0003](0003-website-design-system.md)                        | Accepted   | Follow the website design system in the dashboard                   |
| [0004](0004-lighter-dark-theme.md)                           | Superseded | Use a lighter dark theme in the dashboard                           |
| [0005](0005-neutral-dark-theme.md)                           | Superseded | Use neutral greys in the dashboard dark theme                       |
| [0006](0006-neutral-dark-controls.md)                        | Superseded | Use neutral greys and a neutral control outline in dark theme       |
| [0007](0007-brand-colour-fields.md)                          | Superseded | Use main's brand colours as card fields in both themes              |
| [0008](0008-dark-glass-dock.md)                              | Superseded | Use deeper charcoal and a glass dock in dark theme                  |
| [0009](0009-glass-dock-both-themes.md)                       | Accepted   | Use a glass dock in both themes                                     |
| [0010](0010-dashboard-patterns-round-6.md)                   | Accepted   | Use brand-tone lead cards, activity lists, steppers and a data flow |
| [0011](0011-onboarding-and-new-tab.md)                       | Accepted   | Use a split-screen onboarding and an illustrated new tab            |
| [0012](0012-popup-toasts-and-new-tab-controls.md)            | Accepted   | Restyle the popup, toasts and new-tab controls                      |
| [0013](0013-round-8-controls-and-motion.md)                  | Accepted   | Use lilac switches, status steppers, a calmer popup and motion      |
| [0014](0014-off-white-dark-buttons.md)                       | Accepted   | Use off-white main buttons in the dark theme                        |
| [0015](0015-popup-hero-tiles.md)                             | Accepted   | Lead the popup with Wallet and Earn more tiles                      |
| [0016](0016-round-9-fields-icons-and-pickers.md)             | Accepted   | Use accent-edge fields, one icon family and round 9 pickers         |
| [0017](0017-round-10-bonus-flow-data-steps-and-lists.md)     | Accepted   | Use a zoom-in bonus flow, one-item data steps and chip lists        |
| [0018](0018-round-11-theme-everywhere-and-calmer-new-tab.md) | Accepted   | Put the theme button everywhere and calm the new tab                |
| [0019](0019-your-data-hint-frame-and-waiting-items.md)       | Accepted   | Frame the data steps as a hint and restyle waiting items            |
| [0020](0020-onboarding-uses-the-dashboard-width.md)          | Accepted   | Give onboarding the dashboard's width                               |
| [0021](0021-stacked-toasts-compact-hints-and-wallet-ad.md)   | Accepted   | Stack toasts, shorten the data hint and size the Wallet ad          |
| [0022](0022-data-hint-as-numbered-path.md)                   | Accepted   | Show the data hint as a numbered path                               |
| [0023](0023-performance-budget-choices.md)                   | Accepted   | Load pages on demand, share data and bundle the font                |
| [0024](0024-waiting-item-draining-pill.md)                   | Accepted   | Show a waiting item's time as a draining pill                       |
| [0025](0025-bonus-chart-split-ribbons.md)                    | Accepted   | Join the bonus chart with split ribbons                             |
| [0026](0026-one-job-per-colour.md)                           | Accepted   | Give each colour one job                                            |
| [0027](0027-colour-follow-ups.md)                            | Accepted   | Mark attention, edge dark cards and derive the night sky            |
| [0028](0028-website-art-format.md)                           | Accepted   | Show illustrations in the website's art field                       |
| [0029](0029-connection-notice.md)                            | Accepted   | Keep the UID and explain a service outage                           |
| [0030](0030-one-art-level.md)                                | Accepted   | Draw every illustration at one level, straight on its card          |
| [0031](0031-connection-errors-from-any-page.md)              | Accepted   | Raise the connection notice from any page and stop toast floods     |
| [0032](0032-connection-notice-attention.md)                  | Accepted   | Show the connection notice in the attention yellow                  |
| [0033](0033-ban-from-any-call.md)                            | Accepted   | Show a ban from any call and purge the cached account               |
| [0034](0034-outage-streak-and-stored-ban.md)                 | Accepted   | Wait for five failures, remember bans and share the notice place    |
| [0035](0035-verification-fit-and-code-boxes.md)              | Accepted   | Fit the verification steps and enter codes in boxes                 |
| [0036](0036-lean-first-load.md)                              | Accepted   | Keep rarely used code out of the first load                         |
| [0037](0037-dock-like-the-app.md)                            | Accepted   | Match the dock to the Swash mobile app                              |
| [0038](0038-skip-about-you-when-profile-complete.md)         | Accepted   | Skip "About you" when the profile is complete                       |
| [0039](0039-mock-data-screen-captures.md)                    | Accepted   | Capture marketing screenshots with mock data                        |
| [0040](0040-bonus-chart-avatars.md)                          | Accepted   | Show the people in the bonus chart                                  |
| [0041](0041-polish-figures-weights-copy.md)                  | Accepted   | One figure format, weights up to 600, plain copy                    |
| [0042](0042-website-type-shape-and-motion.md)                | Accepted   | Take the website's type weight, corners and motion timing           |
| [0043](0043-one-offer-in-wallet-popup-and-earn-more.md)      | Accepted   | Show one offer in Wallet, the popup and Earn more                   |
| [0044](0044-wallet-ad-beside-withdrawal.md)                  | Accepted   | No Wallet ad beside a latest withdrawal                             |
| [0045](0045-ephemeral-mv3-core.md)                           | Accepted   | Redesign background core for ephemeral MV3 service workers          |
| [0046](0046-detach-webrequest-while-off.md)                  | Accepted   | Detach webRequest listeners while Swash is off                      |
| [0047](0047-vitest-and-browser-fakes.md)                     | Accepted   | Test the background core with Vitest and browser fakes              |
| [0048](0048-every-change-comes-with-tests.md)                | Accepted   | Every change comes with tests                                       |
| [0049](0049-isolated-ui-interaction-tests.md)                | Accepted   | Run UI interaction tests in a throwaway harness                     |
| [0050](0050-site-exclusion-covers-www.md)                    | Accepted   | Site exclusion covers the www subdomain only                        |
| [0051](0051-sign-company-as-text.md)                         | Accepted   | Sign the gift-card company as text                                  |
| [0052](0052-disable-jsonpath-script-evaluation.md)           | Accepted   | Disable script evaluation in collection JSONPath                    |
| [0053](0053-use-pnpm-through-corepack.md)                    | Accepted   | Use pnpm through Corepack                                           |
| [0054](0054-native-controls-instead-of-mui.md)               | Accepted   | Native controls instead of MUI                                      |
| [0055](0055-swash-on-means-consent.md)                       | Accepted   | Swash on means consent                                              |
| [0056](0056-placeholders-while-loading.md)                   | Accepted   | Show placeholders while Wallet and the popup load                   |
