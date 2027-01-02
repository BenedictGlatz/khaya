# Architecture Decision Records

One file per significant decision: what was decided, why, and what it costs. They exist so nobody
(human or AI) re-opens a settled question without new information, and so the reasoning survives
after the conversation that produced it is gone.

| # | Decision | Status |
|---|---|---|
| [0001](0001-record-architecture-decisions.md) | Record architecture decisions as ADRs | Accepted |
| [0002](0002-claude-through-subscription-via-mcp.md) | Claude edits meal plans through the subscription, via our own MCP server | Accepted |
| [0003](0003-cloud-sync-on-cloudflare.md) | Planning data syncs to Cloudflare Workers + D1 | Superseded by 0013 |
| [0004](0004-ios-distribution-free-first.md) | iOS: sideload free first, paid account later, unlisted App Store at the end | Superseded by 0012 |
| [0005](0005-cloud-access-owner-only.md) | The cloud is invite-only, enforced on the server | Accepted for `/mcp`; app side superseded by 0013 |
| [0006](0006-feature-based-folder-layout.md) | Source is grouped by feature, tests sit next to their module | Accepted |
| [0007](0007-typescript-incremental-migration.md) | Move to TypeScript, one slice at a time | Accepted |
| [0008](0008-solo-trunk-workflow-with-issues.md) | One protected main, issues as the task queue, push early | Accepted |
| [0009](0009-unused-styles-rule-per-file.md) | Keep `no-unused-styles`, switch it off only in theme-factory files | Accepted |
| [0010](0010-translations-next-to-components.md) | Keep translations next to the component, both languages in one typed file | Accepted |
| [0011](0011-web-app-on-cloudflare-pages-behind-access.md) | The iPhone uses the web app on Cloudflare Pages, behind Cloudflare Access, while sideloading is blocked | Accepted |
| [0012](0012-web-app-is-the-iphone-path.md) | The web app is how Fit Fuel reaches the iPhone; the native iOS release is deferred | Accepted |
| [0013](0013-every-users-data-in-the-cloud-local-first.md) | Every user's data lives in the cloud under their login; each device keeps a synced local copy | Accepted; point 5 amended by 0016 |
| [0014](0014-weight-from-apple-health-through-a-shortcut.md) | The weight comes from Apple Health through an iOS Shortcut and a key of its own | Accepted |
| [0015](0015-tab-screens-in-a-pager.md) | The five bottom-bar screens live side by side in a pager | Accepted |
| [0016](0016-sync-records-of-the-web-storage.md) | The sync moves records of the web app's stored entries, found by comparing with the last synced state | Accepted |
| [0017](0017-claude-signs-in-through-github-oauth.md) | Claude's connector signs in through GitHub, and an account with synced data may use it | Accepted |
| [0018](0018-patch-dependencies-with-patch-package.md) | A bug in a dependency is fixed with a patch-package patch | Accepted |
| [0019](0019-tuned-and-one-off-planned-meals.md) | A planned meal may tune its dish's amounts per portion, or be a one-off without a dish | Accepted |
| [0020](0020-web-app-end-to-end-tests-with-playwright.md) | The web app has end-to-end tests of its own, with Playwright | Accepted |
| [0021](0021-eaten-meals-take-from-the-stock.md) | Ticking a meal off takes from the stock what the shopping list buys for it | Accepted |
| [0022](0022-a-planned-meal-buys-its-portions.md) | A planned meal buys its portions, not its whole recipe | Accepted |
| [0023](0023-meal-preps-found-from-the-plan.md) | Meal preps are found in the plan, with a mark for meals cooked fresh | Accepted |
| [0024](0024-design-tokens-from-the-redesign.md) | The look comes from a few design tokens, worked out in Claude Design | Accepted |
| [0025](0025-dish-pictures-are-svg-drawn-by-claude.md) | Dish pictures are SVG drawn by Claude over MCP, checked against a strict subset and a palette | Accepted |
| [0026](0026-questions-and-messages-in-the-apps-own-dialog.md) | Questions and messages show in the app's own dialog, through a presenter `@shared/AlertHost` registers | Accepted |
| [0027](0027-accent-colour-from-a-hue.md) | The accent colour is derived from one hue the user picks, stored as a synced setting | Accepted |
| [0028](0028-weigh-ins-keep-their-source-and-deletions.md) | Weigh-ins keep where they came from, and a deleted day is remembered so Apple Health does not bring it back | Accepted |
| [0029](0029-macro-targets-as-minimums-from-body-weight.md) | Macro targets are minimums worked out from the body weight | Accepted, protein amended by 0031 |
| [0030](0030-body-fat-with-the-weigh-in-and-targets-from-fat-free-mass.md) | Body fat is kept with the weigh-in of its day, and the targets use the fat-free mass when it is recent | Accepted, protein amended by 0031 |
| [0031](0031-protein-per-kg-as-a-setting.md) | The protein per kg of body weight is a setting per phase, converted through a reference body fat | Accepted |
| [0032](0032-smart-calorie-target.md) | A smart calorie target moves the daily target from the weight trend, in small weekly steps | Accepted |
| [0033](0033-chameleon-b3-exported-drawing-data-one-logo.md) | Chameleon B3: the drawing is data exported from the design, and there is one logo | Accepted |
| [0034](0034-weight-forecast-from-phases-planned-ahead.md) | The weight forecast follows phases planned ahead | Accepted |
| [0035](0035-caffeine-from-half-life-and-threshold.md) | The caffeine card suggests a bedtime from a half-life and a threshold | Accepted |
| [0036](0036-caffeine-is-absorbed-over-three-quarters-of-an-hour.md) | Caffeine is absorbed over three quarters of an hour | Accepted |
| [0037](0037-the-weight-plan-is-a-line-among-the-weigh-ins.md) | The weight plan is a line among the weigh-ins | Accepted |
| [0038](0038-activity-hours-by-kind-of-day.md) | Activity hours by kind of day: normal, training or rest | Accepted |
| [0039](0039-the-app-is-called-khaya.md) | The app is called Khaya; stored names and addresses keep the first name | Accepted |
| [0040](0040-the-plan-line-follows-the-average-before-the-phase.md) | The plan line follows the average weight before the phase | Superseded by 0041 |
| [0041](0041-the-plan-line-is-straight.md) | The plan line is straight | Accepted |
| [0042](0042-todays-activity-and-the-water-goal.md) | Today's hours can be changed, and the water goal follows them | Accepted |
| [0043](0043-one-bottom-bar-above-all-pages.md) | One bottom bar above all pages | Accepted |
| [0044](0044-sauna-as-its-own-card.md) | The sauna has its own card, and its water follows time and heat | Accepted |
| [0045](0045-the-chameleon-licks-the-screen.md) | The chameleon licks the screen on a layer over the whole app, with sounds on the web | Accepted |
| [0046](0046-refeed-days-earned-in-a-cut.md) | Refeed days are earned in a cut, saved up and spent | Accepted |
| [0047](0047-sounds-and-haptics-only-confirm.md) | Sounds and haptics only confirm what the user did | Accepted |
| [0048](0048-one-pantry-tab.md) | The ingredients and the shopping list share one Pantry tab | Accepted, views superseded by 0068 |
| [0049](0049-training-plans-and-sets-per-muscle.md) | Training plans, and sets counted by the share of each muscle | Accepted |
| [0050](0050-best-weekly-sets-by-experience-and-focus.md) | The best range of weekly sets by experience and weak points | Accepted |
| [0051](0051-a-minimum-of-weekly-sets-and-legs-by-muscle.md) | A minimum of weekly sets, and the legs by muscle | Accepted |
| [0052](0052-optional-muscles-have-no-limits.md) | Optional muscles have no limits | Accepted |
| [0053](0053-forms-save-themselves.md) | Forms of existing things save themselves | Accepted |
| [0054](0054-workouts-are-logged-on-their-own.md) | A workout is a copy of its day, stored with every change | Accepted |
| [0055](0055-eaten-meals-keep-what-they-were.md) | An eaten meal keeps what it was | Accepted |
| [0056](0056-web-data-in-indexeddb.md) | The web app's data lives in IndexedDB, read into memory once | Accepted |
| [0057](0057-weekdays-belong-to-the-training-plan.md) | Weekdays belong to the training plan | Accepted, in part replaced by 0064 |
| [0058](0058-a-day-keeps-its-targets.md) | A day keeps the targets it had | Accepted |
| [0059](0059-a-training-plan-can-be-a-rhythm.md) | A training plan can be a rhythm | Accepted |
| [0060](0060-a-rhythm-decides-training-and-rest-days.md) | A rhythm decides the training and rest days | Accepted |
| [0061](0061-a-rhythm-goes-by-the-calendar.md) | A rhythm goes by the calendar | Accepted |
| [0062](0062-the-training-card-says-what-today-is.md) | The training card says what today is | Accepted |
| [0063](0063-sports-and-exercises-by-time.md) | Sports, and exercises by time | Accepted |
| [0064](0064-up-to-four-trainings-a-day.md) | A calendar day holds up to four trainings | Accepted |
| [0065](0065-stretching-and-sets-by-time.md) | Stretching, and sets that are held | Accepted |
| [0066](0066-the-calendar-goes-by-the-plan-of-that-day.md) | The training calendar goes by the plan of that day | Accepted |
| [0067](0067-the-timer-goes-by-the-clock.md) | The timer goes by the clock and may be heard | Accepted |
| [0068](0068-the-shopping-list-is-a-page-of-its-own.md) | The shopping list is a page of its own | Accepted |
| [0069](0069-a-running-workout-is-a-list-in-any-order.md) | A running workout is a list in any order that ends by itself | Accepted |
| [0070](0070-plan-sheet-has-tabs-and-says-what-is-missing.md) | The plan's sheet has tabs, and one says what the plan lacks | Accepted |
| [0071](0071-a-day-is-a-key-and-a-rhythm-starts-on-a-date.md) | A day of the plan is a key, a rhythm starts on a date, and the first plan has an introduction | Accepted |
| [0072](0072-steps-with-cycling-in-their-place.md) | Steps have a card, and cycling counts in their place | Accepted |
| [0073](0073-endurance-stands-beside-the-sets.md) | Endurance stands beside the sets: minutes for health, a word at the muscle, no sign on the figure | Accepted |
| [0074](0074-steps-from-apple-health-the-higher-number-counts.md) | Steps come from Apple Health too, and the higher number counts | Accepted |
| [0075](0075-sleep-typed-nights-before-apple-health.md) | Sleep is one night per day, and a typed night counts before Apple Health's | Accepted |
| [0076](0076-vitamins-and-minerals-as-marked-estimates.md) | Vitamins and minerals: estimated by Claude or typed, unknown is never 0 | Accepted |
| [0077](0077-progression-per-exercise.md) | An exercise gets harder by reps or by a percent cycle, chosen per exercise | Accepted |
| [0078](0078-the-tree-is-drawn-in-the-page-and-its-height-is-centimetres.md) | The tree is drawn straight into the page, and its height is whole centimetres | Accepted |
| [0079](0079-sugar-has-a-limit-fibre-a-minimum.md) | Sugar has an upper limit, fibre a minimum, and unknown is never 0 | Accepted |
| [0080](0080-the-tree-is-the-sum-of-its-waterings.md) | The tree is the sum of its waterings, and each device plays what it has not shown | Accepted |
| [0081](0081-a-day-changed-on-two-sides-is-merged.md) | A day changed on two sides is merged, and Claude logs without writing over anything | Accepted |
| [0082](0082-the-score-shares-out-what-is-not-counted.md) | The score of a day shares out the points of what is not counted | Accepted |
| [0083](0083-passive-cards-assume-and-store-only-what-differs.md) | Passive cards assume a day, and only what differs is stored | Accepted |
| [0084](0084-the-pulse-asleep-from-hourly-averages.md) | The pulse asleep comes from hourly averages, matched with the nights on the server | Accepted |
| [0085](0085-one-bedtime-and-one-question-about-the-cards.md) | One bedtime for all days, and one question about the cards | Accepted |
| [0086](0086-the-points-of-a-day-follow-for-two-days.md) | The points of a day follow its changes for two days, then stay | Accepted |
| [0087](0087-the-ai-key-stays-on-the-device.md) | The AI key stays on the device, and the app calls the provider itself | Accepted |
| [0088](0088-the-chameleon-is-the-ai.md) | The chameleon is the app's AI, and answers in a speech bubble | Accepted |
| [0089](0089-start-in-three-groups.md) | Start shows main, active and passive cards, in this order | Accepted |
| [0090](0090-breaks-and-partner-rounds.md) | Breaks between rounds count as easy endurance, and a partner's round is one of them | Accepted |
| [0091](0091-one-card-for-the-goal-phase-and-the-weight.md) | One card for the goal phase and the weight, with the planned phases in its chart | Accepted |
| [0092](0092-a-phase-can-have-a-goal-of-its-own.md) | A phase can have a goal weight or calories of its own | Accepted |
| [0093](0093-water-carries-the-points-and-a-sauna-adds-some.md) | Water carries the day's points, and a sauna adds some | Accepted |
| [0094](0094-one-card-for-all-that-goes-by-itself.md) | One card for all that goes by itself | Accepted |
| [0095](0095-the-conversation-stays-on-the-device.md) | The conversation stays on the device, and holding the chameleon opens it | Accepted |
| [0097](0097-passive-points-count-without-an-entry.md) | Passive points count without an entry | Accepted |
| [0098](0098-planned-phases-start-by-themselves.md) | Planned phases start by themselves | Accepted |

## Writing one

Copy [template.md](template.md) to `NNNN-kebab-case-title.md` with the next free number. Keep it
under a page. An accepted ADR is never edited in substance: to change a decision, write a new ADR
that supersedes it and set the old one's status to `Superseded by NNNN`.
