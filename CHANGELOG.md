# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Goal phase: the next planned phase starts by itself the day after the running one ends, with its length and its goal. The planner already counts days to come by the phase they lie in (#637).
- Goal phase on Start: a tap on the phase's name opens the plan of your phases, and a tap on one of them changes it. Of the running phase the end can be moved, to today at the earliest, and its goal; phases to come can be changed in full (#637).
- Points: what your passive cards take as reached counts at once, also on a day you have not entered anything. Before, such a day stopped at 20 points although more were shown (#633).
- Dish pictures with your own AI key: draw one from a dish's editor, or all missing ones in Settings → AI chat. Every picture waits for your yes (#615).
- Points: a small question mark on the tree's picture, and on the page with the points, opens a pyramid of today's points. Its tip is the sauna's bonus, its layers are contacts, sleep, meals and movement, and in the ground lies what carries them: smoke-free, little alcohol and water in litres. Tap a layer for what it consists of. When points do not count, a line says why (#623).
- Chameleon: hold it to open your *conversation*. The page shows what you said, what it answered and what it changed, and you go on there by writing, speaking or with a photo. The conversation stays on this device, without the photos; *Delete conversation*, *Clear all data* and removing the key delete it (#614).
- Chameleon: a change can still be taken back after you asked it something else, until it makes the next one (#614).
- Points: water counts from 3 January 2027 on. 1.5 litres carry all points of the day, and up to your goal it gives 3 of the 25 points for meals. A passive water card counts as reached (#622).
- Points: a sauna gives up to 5 bonus points, which fill what is missing to 100 (#623).
- Goal phase on Start: the chart has a new view, *Phases*, from a little before today to the end of your last planned phase, with the planned weight dashed. In every view a line marks where one phase ends and the next begins, with their names and the date (#611).
- Goal phase on Start: *Plan* opens a sheet with the running phase and the next ones, with the weight to expect at the end of each and its calories. Tap a phase for its length, its place and its goal (#611).
- A cut or a bulk can have its own goal weight, or its own calories in % of your needs, for example before a competition. Change one and the other follows. The app says whether that is gentle, good or too fast, and offers more weeks or a nearer weight. Daily target, planner, chart and the smart target go by it; *Reset* goes back to the calories of the settings (#611).
- Claude can set a goal weight or the calories of the running phase, and says how fast that is (#611).

- Settings → AI chat shows what the chat cost this month on this device, and takes a monthly limit. Once it is passed the chameleon says so, once a month, and carries on (#613).
- Chameleon: a photo button. Take a picture of a meal or choose one, add a few words if you like, and it estimates calories and macros and logs it. The photo is made small and goes only to your AI provider (#610).
- Training: an exercise in rounds can be done *in a pair*. The timer then lets your partner do a round as long after each of yours, with the break to change over, and the partner's rounds count as easy endurance (#540).
- The chameleon is the app's AI: it sits on the bottom bar of every tab. Tap it and speak, or choose *Write*. It logs, plans and answers with the key from Settings → AI chat, asks before it deletes or replaces something, and takes its changes back with one tap. Without a key it can be hidden, and comes back under Settings → AI chat (#559).
- Settings → AI chat: set up a key of your own for an AI provider (NEAR AI or any other with the OpenAI format), test it, and choose the models. The key stays on the device. The chat itself follows (#559).
- Claude can read the tree: its height, the points still to water with, and where the points of each day came from. It cannot give points or water it (#560).
- Claude can read the cards on contacts, sunscreen, alcohol, smoking and the heart, and log all of them but the heart, whose values are measured (#560).
- Sleep card: a line on bright days and dark nights, with tips on a tap: a sleep mask, a walk in the morning, and from October to March a daylight lamp. It goes with the hints in the settings; the study is shown while studies are on (#578).
- Smoking card: after 30 whole days without smoking the tree gets back the points the month before would have given, at most 30 m. Once per tree, and only when at least seven days of that month were with smoking, so that a single evening does not use it up (#568).
- Tree: its card on Start says where the points of today come from and where some are still open. A tap on it opens the points of the month: a bar for each day, and where the points of a day and of the whole month came from. The drop on the card leads to the watering (#563).
- Bedtime, and the times of a night, now open the device's own clock wheel in the web app (#566).
- Seed choice: the trunk of the curl tree in the background no longer has a bump (#563).
- **The tree** (#563): choose one of three seeds on Start, and it grows with the points of your days, up to 100 a day. The card shows the tree as it stands and the points that wait; a tap opens its page, where a tap on the tree waters it. Points come in over the day from training, steps, meals, sleep, contacts and the heart, do not expire, and the tree never shrinks. The card stands at the top and can be moved, made small or switched off in Settings → Start page (#564).
- Smoking card: on a day with smoking it says how many points the day would have given, and that the tree can grow again tomorrow. Alcohol card: it says when a day counts half or not at all for the tree (#568).
- Training on Start: *I’m ill* leaves today's training out without counting it as missed, also on the heart card under *Training kept up*. *Train today* takes it back (#577).
- First start: after the profile a second page asks for your bedtime and which cards you want to see, how big, and passive or active, with the months for the sunscreen. Nothing there is needed, and everything can be changed later in the settings (#566).
- Start: whoever already has a profile is asked once about the new cards, with a way to the same page (#566).
- Profile and the settings of the sleep card: your usual bedtime, one time for all days, with a line that says why. A passive sleep card goes by it for a night without times and says *By itself* (#566).
- Start: an optional heart card, large or compact. It shows your average pulse of the last four weeks, asleep from Apple Health or at rest counted by hand, its line over eight weeks and whether it lies in the good range, with what helps when it does not (#556).
- Heart card: *Training kept up* shows how many of your planned trainings of the last four weeks you did, with a mark at 80 %, from where on it counts as regular, and a line that explains it (#556).
- Settings → Apple Health: how to set up a Shortcut that sends your pulse, and if you like the cardio fitness your watch estimates (#556).
- Start: an optional card for alcohol, large or compact. Tick that you drank nothing, or tap a beer (0.33 l or 0.5 l), a wine or a spirit. It shows the last seven days with the grams of alcohol, and how risky that is by the limits of the German Nutrition Society (#568).
- Start: three new optional cards with one tick a day, large or compact: *Contacts* for time with friends or family, *Sunscreen* in the months you choose (March to October at first), and *Smoking* for whether the day was smoke-free, vapes included. Each can be active or passive (#557, #568).
- Settings → Start page: the cards now stand in two groups. *Active* cards wait for what you enter, *passive* ones go by themselves and you only take the tick away when it was not so. Hold a card and drop it at the area that appears to move it to the other group, or tap its name. Three small pictures say how big it is: off, compact or large. Meals and training are always active and always on Start (#565).
- Start: a passive water or steps card counts the goal as reached and says *By itself*. What Apple Health measured or you entered always counts first (#565).
- A tap on a card's name in Settings → Start page opens its own settings, and moves it up or down on Start (#565).
- Claude knows which goals only count as reached because a card is passive (#565).
- Settings → Start page: with *Show studies* on, a note below the cards says what has no card and why, such as brushing teeth and tattoos (#558).
- Claude can tell how a day is going in one call: targets, what was eaten and is planned, the training and the cards you keep on Start. It can also look back over what you logged on several days (#560).
- Claude can log water, caffeine, sauna, stress, steps with cycling, activity and sleep for you, and take a single entry back. Steps and nights from Apple Health stay as measured (#560).
- Sugar and fibre: an ingredient can hold both per 100 g, next to its macros, and so can a one-off meal. Leave empty what you don't know: it counts as unknown and not as 0. Claude can estimate them; estimates are marked, and what you typed stays (#567).
- Planner: a tap on the calories or macros now shows sugar and fibre above the vitamins and minerals. Sugar stands against an upper limit, 90 g at 2,000 kcal, which follows your calorie target; fibre against a minimum of 30 g. The app says when meals have no value yet. A meal ticked off keeps its sugar and fibre (#567).
- Claude sees sugar and fibre of dishes, planned meals and days, and can set them for ingredients and one-off meals (#567).
- Start: an optional card for your sleep, large or compact. It shows how long last night was and from when to when, the last seven nights, and how far your times lie from their own average. Enter or change a night with two times, or let an iOS Shortcut send them from Apple Health; a night you typed counts first. Settings → Cloud & Apple Health says how to set it up (#530).
- Training plan: each exercise can have a *progression*. *Reps, then weight* proposes more weight once every set reached the top of a range of reps. The *percent cycle* raises the weight every week as a share of your calculation max, with a deload week at the end. The workout is filled in with it and says why; everything can still be changed (#529).
- Training: after a percent cycle the app suggests a new calculation max from your best set, to take or leave. When an exercise has not improved for three workouts, it offers a lighter week (#529).
- Claude can read and set an exercise's progression (#529).
- Vitamins and minerals: an ingredient can hold twelve of them per 100 g, from vitamin D to omega-3. Type them in the ingredient, in a section that stays folded up, or ask Claude to estimate them; estimates are marked, and Claude never replaces what you typed unless you ask for it (#528).
- Planner: tap the calories or macros for the vitamins and minerals of the week, on average per day, or of the chosen day. Each one stands against EFSA's reference amount, with supplements shown apart, and says how many ingredients have no value yet, since a missing value is unknown and not 0 (#528).
- The tree that good days will water: three trees with nine stages, the watering and all changes of stage are drawn. A seed is chosen from a sack and planted for good, and waterings of several devices add up. It cannot be reached in the app yet (#563).
- Steps from Apple Health: an iOS Shortcut sends the days' steps, and the steps card fills itself in. If you typed a number too, the higher one counts; one you lower stays until you have walked more. Settings → Cloud & Apple Health says how to set up the Shortcut (#546).
- Training: endurance such as boxing or running stands beside the sets. The *Muscles* tab says how many minutes a week the plan has and what is missing for the WHO's recommendation, and how much it demands each muscle. A plan with endurance alone shows it on the figure instead (#540).
- Training: a muscle's sheet lists the sports that demand it, how much it has to do altogether, and what strength and endurance each are good for (#540).
- Training: a sport of your own is asked once what it trains and how strenuous it mostly is. Tap the muscles it demands on the figure if you like (#540).
- Training: say with one tap how strenuous a round or session was (#540).
- Training plan: a hint when two days in a row demand the same muscle a lot. Closed, it stays away (#540).
- What studies say about strength and endurance, with *Show studies* on. Claude sees the endurance of a plan too (#540).
- Start: an optional card for your steps, large or compact, with the last seven days. It always says what is missing both ways, as steps or as minutes of easy cycling, and cycling you enter counts. The goal, 8,000 at first, and what studies say are in the settings (#542).
- Training plan: a rhythm starts on a date you choose, today or later, and shows the next two weeks below (#543).
- Training plan: the first plan comes with a short introduction in four steps, which can be skipped (#543).
- Training plan: *Create training* is always at hand, also without choosing a day first (#543).
- Settings, caffeine card: what studies say about coffee, tea and health, and whether it is the caffeine (#538).
- Training plan: a *Muscles* tab shows how well the plan covers each muscle, and suggests exercises that close most gaps at once, or fewer sets where there may be too many. One tap follows a suggestion, another takes it back (#534).
- Settings, General: *Rest starts small* (#532).
- Training: the sets per week have a page of their own. Each muscle has one number and a bar in three parts: up to the minimum, on to the best range, and through it. Tap one for its muscles and a tip from a study; tap a muscle to see which exercises its sets come from, change them there or add one that hits it fully (#513).
- Training: a timer for stretches and boxing rounds. It runs through every side, set and rest, counts the last three seconds aloud, ticks off what is done and keeps the screen on; pause it, or go back and on. Stretching has cards of its own with a button for each side (#512).
- Training: all exercises have a page of their own, behind tiles with the muscles drawn in; stretches are sorted by where they stretch. A stretch of your own gets an area, time or repetitions, and *each side* (#512).
- Training: the plan has a sheet of its own in four steps. Copy, rename and delete plans; put up to four trainings on a weekday, or lay them in a rhythm drawn as a loop, sorted by a grip; open an exercise in place with large fields, by reps or by time; and add exercises from tiles with the muscles drawn on them (#511).
- Training: a calendar behind the week, month by month by arrow or swipe. It shows the days done, partly done, missed and at rest, judged by the plan of that time; tap a day to see its trainings, log a missed one or open its log. It replaces the list of last workouts (#510).
- Training: up to four trainings can share a day, *Stretching* is a sport with 12 stretches, and exercises can be measured in seconds. Claude plans all of it: several trainings a day, planks and stretches by time, once per side (#508).
- Training: other sports beside strength. Cardio is planned and logged in minutes, with distance and heart rate if you like, boxing in rounds, such as 6 × 3 min; the exercises are sorted by sport, and you can name sports and exercises of your own, also while adding to a day. Any training day can mix them, and *Done* logs it with one tap. Claude plans them too (#501).
- The training card on Start says how today went: log the training as done with one tap, leave it out, so that it counts as a rest day, or train on a rest day. The tile offers the same on a tap (#500).
- With a training plan in a rhythm, it decides which days are training and rest days for calories and water, instead of the weekdays in the profile. Switch on training and rest days in the profile for it; Claude plans by it too (#493).
- A training plan can run as a rhythm instead of on weekdays, such as push, pull, legs, rest. It goes on day by day, whether or not you log your trainings; tap what today is to move it (#489, #496).
- Training: the last workouts, all of them behind a link with every set, each exercise's best set, and a body map coloured by the weekly sets (#486).
- Claude reads the training plans with the weekly sets per muscle, the exercises and the logged workouts, and creates, changes and deletes plans (#485).
- Training days get weekdays: choose them in the day's form. A new training card for Start, full or compact, shows what the plan in use has for today and opens it, goes on with a workout under way, and on a rest day names the next training. Switch it on in Settings → Start page (#481).
- Train a day: *Start workout* on a training day opens its exercises to enter weight and reps and tick off each set, filled in from the last time. A rest counts down after each set, with a suggested length you can change per exercise. Tap an exercise to see its weight or reps as a graph (#468).
- Weekly sets show the minimum that keeps a muscle as a line, 3 sets (4 for advanced lifters), and point out muscles below it. With studies switched on, the source is named (#463).
- Training experience in the profile. The framed range of weekly sets follows it: 4–12 for beginners, 8–15 with 1–4 years, 12–20 beyond (after Jeff Nippard). Tap a muscle group to mark it a weak or a strong point; its range then moves up or down (#461).
- Weekly sets are framed where they build muscle best: 12–20 per muscle group. With studies switched on, the source is named (#459).
- A Training tab: training plans with their days, from four templates or put together from 72 exercises and your own, with sets, reps and drop sets. It shows how many sets each muscle group gets in a week, and on a tap each muscle (#457).
- Supplements have a place of their own: a slot at the end of the day in the planner and in week presets, which can be moved like a snack, and a category under Dishes. Enter them as ingredients; ticking off, stock and shopping list work as for meals (#455).
- The chameleon's tongue can be felt under the finger, with the iPhone on mute too: when you tap or pull it off the screen, and when you pick a colour with it in Settings (#452).
- More taps can be felt on the iPhone: the shopping list, − and +, the stress numbers, caffeine drinks, the planner's days, switches and the button that confirms or saves (#450).
- Sounds in the app: ticking off climbs step by step up to a chord with the last one, water gurgles higher the fuller the drop is, and saving a weight, logging caffeine, a sauna, a new phase, a loaded week and a finished purchase have their own. Settings → General turns them off, apart from the chameleon's (#450).
- Refeed days in a cut: every 14 days earn two at maintenance, to take as a weekend or save up to seven for a whole week. Switch them on in Settings → Profile & goals, take them on the phase card on Start; the planner, the weight forecast, the smart calorie target and Claude follow (#446).
- Stroke the chameleon on Start a few times and it licks the screen: with a heart, a blot, a flower, a paw, a snail or a face. Rarely the screen breaks, very rarely a black hole swallows the page. Tap or pull to make it let go. With sounds, which Settings → General turns off; with *reduce motion* it stays as it was (#444).
- Water card: the drop looks at its water. Now and then its eyes go to the surface, down at little water and up at a lot; after a glass, and when it fills or empties in one go, it watches the water move (#442).
- Water: set how much a strenuous hour adds to the goal, 0.25 to 2 l, in Settings → Start page, with a hint how to find your amount with the scales (#438).
- The compact stress tile has five dots to set today's stress right on Start. A tap beside them opens this and last week as before (#432).
- A sauna card for Start, large or compact: switch today on and set how long and how hot. The water goal rises by what that costs, 0.5 l for 20 minutes at 90 °C. Its settings hold your usual session, the weekly sauna days and what studies say. It replaces the *Sauna day* button on the water card, which added a flat litre (#433).
- The water goal grows with the day's strenuous hours, 0.5 l each, on training days and when you change today's activity. Settings → Start page → Water turns it off (#421).
- Daily activities per weekday: in the profile, make weekdays training or rest days with hours of their own. Calories follow the day, on Start, in the planner and for Claude; forecasts use the week's average (#401).
- An activity card for Start, large or compact: today's hours as your profile has them, to change for today only when a training is left out or you lie down longer. Calories follow at once (#401, #420).
- Settings → General: switch the hints in the settings off, and switch on what studies say about protein, calories, pace, water, sauna and caffeine, with links to them (#400).
- Sauna days every week: pick the weekdays in the water card's settings and they are ticked by themselves. Untick a day on the card when you do not make it (#399).
- The chameleon on Start and in the colour picker breathes and moves by itself. On the branch it looks around, wags its leaf, rocks and stretches now and then; in the picker it wags, tugs at its tongue, treads on the spot and lets go for a moment to look at you. With *reduce motion* it keeps still (#393).
- An optional caffeine card for Start (Settings → Start page): log an espresso, coffee, tea, energy drink, pre-workout, caffeine capsule or your own amount, now or earlier. The card, also as a small tile, shows how much is still in your body and the earliest bedtime that suggests. Set your half-life (5 h at first) and how much may be left at bedtime (35 mg at first) in its settings (#332).
- Caffeine card: the full card draws the caffeine in your body as a curve, from the last hours to your bedtime (#391).
- Water card: tapping the drop, the plus or the minus can be felt, also on the small tile. Hold the minus to take all glasses back; the drop runs empty (#386).
- The chameleon in the settings' profile card is alive: it lays its head to the side and blinks now and then. Press it and it squeezes its eyes shut and gives way to your finger, then springs back and looks surprised (#382).
- Pressing the chameleon, in the profile card and on Start, can be felt; on the iPhone as the finger lifts (#382).
- Compact cards on Start: Today, weight, water and stress also come as small tiles with the essentials, two side by side; choose the size per card in Settings → Start page (#331).
- Weight forecast: the weight curve on Start goes on as a dashed line at the pace of your phase, 14 days ahead in the month view and up to a year in the year view (#333).
- Phases planned ahead: line up the phases after the current one in Settings → Profile & goals, each with its weeks; the forecast shows where they lead, and switching to the next one starts it with its planned length (#333).
- Water card: the daily goal is an amount recommended for your body weight (25 ml per kg, at least 1.5 l), shown in litres. Change it in Settings → Start page, and set it back to the recommendation any time (#368).
- Water card: hold the drop or the plus to fill up to the goal at once; the glasses run up quickly. The water in the drop now moves in waves (#368).
- Sauna days: switched on in the water card's settings, the card gets a *Sauna day* button that raises the day's goal by 1 l (#368).
- Planner: *Add snack* asks whether the snack is for the shown day only or for the whole week. Deleting a snack takes it from the shown day only (#367).
- Claude sees the order of a day's meals and its empty snacks, as the planner shows them (#355).
- The chameleon on Start blinks now and then, and is happy when you tap or stroke it: it closes its eyes, snuggles down and little hearts rise (#364).
- Planner: a snack is added after dinner and can then be moved before, between or after the main meals: hold its name and drag it. Each day keeps its own order (#345).
- Sheets that slide up from the bottom close with a swipe down from their top (grip or header), as the planner's meal sheet, the phase, weigh-in and calendar sheets, and the dish and ingredient forms; a short pull springs back (#348).
- Dishes: file a dish under a main meal (breakfast, lunch, dinner or snack) in its form; the Dishes page and the dish picker group it there. "Automatic" keeps the meal it is usually planned for (#341).
- Settings → Profile & goals: the smart calorie target, off, asking first or automatic. Set each phase's pace per week in % of the body weight or in kg; the other unit and the kcal a day show beside it (cut −0.5 %, bulk +0.25 %, maintenance +0.05 % at first) (#316).
- Start shows the smart calorie target under the goal phase: how fast your weight really moved against the pace you aim at, and the change to the daily target, at most 150 kcal a week. Asking first, *Change* takes it and *Not now* waits a week; automatic, it changes the target by itself and tells you. After a stressful week it does not lower the target and says why. A new phase starts from its calculated target again (#316).
- An optional stress card for Start (Settings → Start page): rate how stressful today was from 1 (relaxed) to 5 (very stressful). *Week* rates the six days before as well, one by one or all at once, for a stressful week. Kept per day and synced. The smart calorie target uses it (#317).
- Work out the body fat from measurements: *Calculate* beside the body fat of a weigh-in opens a calculator. It uses the US Navy formula with a tape measure (height, neck, waist, and the hip for women), or Jackson–Pollock with a skinfold caliper on three or seven sites. It takes the gender, height and age from the profile, and keeps where the value came from (#319).
- Settings → Profile & goals: set the protein per kg of body weight for bulk, maintenance and cut, each with the recommended range beside it (bulk and maintenance 1.6–2.2, cut 2.0–2.6 g/kg). The defaults are 1.8, 2.0 and 2.2. With a recent body fat, the value counts for a body of 15 % body fat, so a leaner body gets a little more (#323).
- The body fat from Apple Health: the Shortcut can send the body fat a smart scale measured with the weight, and the weigh-in takes it along. Add a second *Find Health Samples* for *Body Fat Percentage* to the Shortcut and send it as `bodyFat` with its `bodyFatDate` (see the web hosting guide) (#319).
- Body fat on the weight page: correct a weigh-in to add the body fat measured that day, shown next to it. With a body fat of the last 90 days, the targets work from the fat-free mass: the basal metabolic rate by Katch–McArdle, protein 2.4 g per kg of fat-free mass (2.7 in a cut) and fat 1 g per kg. Claude sees the body fat in the targets and the weight history (#319).
- A weight page, opened with Adjust on Start's weight card: every weigh-in by month with where it came from (by hand or Apple Health), each to correct (weight and date) or delete after asking. A deleted weigh-in stays deleted: the Apple Health import and Claude's weight history no longer bring it back (#259).
- Start's cards can be switched on and off and sorted (hold a card and drag it) in Settings → Start page. A new, optional water card counts glasses of 250 ml towards a daily goal with a drop that fills up and smiles at the goal; the glasses are kept per day and, like the card setting and the goal, synced (#257).
- Settings → Appearance: choose dark, light or as the device, and pick the app's accent colour on a band of every hue; the chameleon catches the colour with its tongue, and every screen takes it. The accent is kept with the settings and synced to your other devices; Reset brings back the lime (#256).
- Dishes can have a picture drawn by Claude: ask Claude in a chat with the Fit Fuel connector, and the picture shows on the dish tiles, in the planner and in the dish picker. The dish sheet can remove it again (#288).
- Meal prep in the planner: the same dish in the same slot on following days counts as cooked once, on the first day, which says how many portions to cook and for which days; a tap shows the grams of each ingredient. The days after say where their meal comes from, and *Prepare fresh* marks a meal prepared on its own day instead (a new cook starts there). Claude sees the same in the week plan and can plan preps and set the mark. Start a new chat in the Claude app for it to apply (#241)
- *Count the plan as eaten* (Settings → General → Planner): for ticking off only at the end of the week, Start shows the day as planned, marked *As planned*, instead of only the ticked meals. The stock still changes only with ticks
- Tick off a whole day or week in the planner: a check box left of *Daily Goal* ticks every meal of the day at once (or unticks them when all are ticked), and one at the week's card, now called *Weekly Goal*, does the same for the whole planner week after asking, since it overrides the meals ticked one by one. A minus shows when only some are ticked. For planning once and sticking to it, and going through the week at its end
- Eaten meals take their ingredients from the stock: ticking a planned dish off (in the planner, on Start or through Claude) lowers each ingredient's stock by what the shopping list buys for that meal, and unticking puts it back, so the cart accounts for what you already ate. One-off meals take nothing, and the stock never goes below 0
- Claude can tick off a whole day or week at once ("the week went as planned"), and the stock follows. Start a new chat in the Claude app for it to apply
- Claude plans to hit your targets: every planned day gets at least your protein target and comes within 50 kcal of your calorie target, either way. Claude sees after every change how far each day is off, checks the whole plan before it calls it done, and fixes the days that miss with portions, ingredient amounts or other dishes; if a day cannot be fitted with your dishes, it says which and by how much. The planner's own colours keep following the tolerance in Settings → Profile & goals. Start a new chat in the Claude app for it to apply
- Claude learns your habits from the planner: for each dish it sees in which meals you planned it over the last weeks (the muesli at breakfast, the chili at dinner) and when last, so it plans dishes where you usually eat them and varies what you had recently. Nothing to enter per dish. Start a new chat in the Claude app for it to apply
- Notes for Claude, like an extra instruction (web app, Settings → Claude): write in your own words how you like to eat ("mornings muesli, lunch bread, dinner warm, quick on weekdays"). Claude gets them every time it connects and follows them when it plans; tell Claude "remember …" and it adds to them, which you see and edit in the app. Saved as you type, synced like every setting. Start a new chat in the Claude app for them to apply
- Claude can switch your goal phase through the Fit Fuel connector ("start a cut on Monday until the end of March"): bulk, cut or maintenance with its dates, as the phase picker on Start; it tells you the daily target before and after. Start a new chat in the Claude app for the new tool to appear
- Claude can read your weight history through the Fit Fuel connector ("am I losing fast enough in my cut?"): the weigh-ins, monthly averages and how many kg per week the weight moved over the last four weeks, including this morning's weigh-in from Apple Health even before the app took it in. Start a new chat in the Claude app for the new tool to appear
- Claude can check off your meals through the Fit Fuel connector ("I had my breakfast", "I skipped lunch"), as the checkbox in the planner does; eaten meals count on Start as usual. Start a new chat in the Claude app for the new tool to appear
- Claude can read your shopping list through the Fit Fuel connector ("what do I need to buy this week?"): the same list as the cart, by store section in your store's order, with packages and prices, minus what you have in stock; also for other days ("for next week"). Start a new chat in the Claude app for the new tool to appear
- Claude can delete dishes through the Fit Fuel connector, one or several at once. If a dish is still planned from today on or is in a week preset, Claude says where and asks first; on your word it takes those meals out too. Past days stay as they were. Start a new chat in the Claude app for the new tool to appear
- Claude can delete ingredients through the Fit Fuel connector ("delete the duplicate skyr"), one or several at once. An ingredient a dish still uses stays: Claude hears which dishes use it and can take it out of them first, so no dish ends up with an ingredient that is gone. Start a new chat in the Claude app for the new tool to appear
- Reset single parts of your data in Settings → Reset data: *Empty the planner* removes every planned meal (dishes, ingredients and presets stay), *Reset dishes* deletes the dishes with the planner and the week presets made of them (ingredients stay), *Reset ingredients & store sections* deletes the ingredients and the store sections with everything made of them; profile and weights stay. Each asks first, and in the web app it reaches your account too. *Clear All Data* moved there as well
- Claude can look after your store sections through the Fit Fuel connector: sort ingredients into sections ("put my ingredients in the right sections"), and rename, add, reorder or remove sections ("my store has the dairy right after the bakery"). Start a new chat in the Claude app for the new tools to appear
- Store sections can be put in the order of your store: hold a section (its heading on the shopping list, its whole tile in the ingredient form) and drag it up or down. It follows the finger while the others slide aside, and the page does not scroll meanwhile; the shopping list folds to its headings during the drag. The sections are numbered anew and every ingredient keeps its section. In the ingredient form a tap on a section's name renames it
- Deleting ingredients that dishes still use now warns first: the confirmation names those dishes and says they will show the ingredient without its name and values
- A tap on a planned meal in the planner (its name and kcal) opens its dialog, the same as a tap on the portions (1x): change the portions there, and for a dish the grams of its ingredients for this meal only, without changing the dish
- Claude can change single meals through the Fit Fuel connector: adjust the ingredients of one planned meal ("Bolognese today, but with less pasta"; also to fit a loaded preset to your daily target while keeping its dishes), plan a meal that is no dish from a photo or a description ("put this in instead of my dinner"), and save such a one-off meal as a dish, adding the ingredients it is missing ("make a dish of it"). Start a new chat in the Claude app for the new tools to appear
- Week presets keep each meal as it was planned: saving a week keeps the portions, the adjusted amounts and one-off meals, and loading the preset plans them that way again. Before, a preset kept only which dishes there were, each at one portion
- Fine-tune a planned dish for one meal: the portions dialog (tap on 1x) now lists the ingredients of one portion with their grams. Change one (e.g. 80 g pasta instead of 125 g) or leave it out with the cross; the kcal follow live, the row is marked *adjusted*, and the shopping list uses the new amounts. Everything you did not change still follows the dish when you edit it later, and *As in the dish* undoes it
- Plan a one-off meal without creating a dish: *One-off meal* at the top of the dish picker takes a name and the calories (macros optional) for one portion, e.g. a meal out. It counts towards the day and the week, is marked *one-off*, and is not on the shopping list
- A planned meal's portions are set with a slider: a tap on the portions (1x) opens it, a drag left or right changes them in steps of 0.1 (−/+ for a single step), and the kcal and protein follow live until you save. Replaces the tap that stepped through 0.5 / 1 / 1.5 / 2 / 3
- A sync button on Start, left of the settings gear: a tap syncs with your account at once, its arrows turn meanwhile, and if it cannot finish a message says why (offline, signed out). The web app also fetches new data every 30 s while it is open, so meals Claude plans appear without reopening the app
- Claude can correct what you saved through the Fit Fuel connector: change an ingredient ("correct the values of the Skyr"; every dish with it gets its kcal and macros worked out again) or a dish (name, portions, ingredients), and delete a week preset
- In the planner, a sideways swipe on the row of days turns the week (left: next, right: previous) like the tabs do: the days follow the finger with the neighbouring week coming in beside them, while the month and arrows above stay in place and show the new month once the swipe is done; a swipe anywhere else still changes the tab
- Claude can do more through the Fit Fuel connector: add new ingredients (for example from a photo of a nutrition label, or values it looked up), plan "next week" from your shopping day instead of Monday, and save, list and apply week presets ("save this as a preset", "take the preset closest to my calories and adjust it")
- A small dot on the settings gear on Start when the cloud sync needs attention: red when only you can fix it (sign in again, or choose which data to keep on a new device), amber when changes are waiting because the last attempt failed (for example offline). Nothing while everything is saved
- Switching to another goal phase on Start before the current one's end date asks first and says what changes: the daily target before and after (kcal), in the planner too; the start and end date stay and nothing is deleted. After the end date it switches without asking
- *All* in the ingredient and dish choice is a box like the rows' boxes and switches: empty when nothing is chosen, outlined with a minus when some items are, filled when all are. A tap chooses all, or lets all go when all are chosen. Choosing then stays open with nothing chosen (Delete greyed out) until the cross, Back or leaving the tab
- Meal planning for Claude (M5, first part): `POST /api/mcp` speaks the Model Context Protocol with seven tools: the daily targets, the dishes, the ingredients, the planned meals of some days, setting or clearing a meal slot, and adding a dish. They change the same data the devices sync, so a plan Claude makes appears on every device within seconds. Still behind the web app's login, so the Claude app cannot connect until its own sign-in exists
- Claude's own sign-in for the Fit Fuel connector: Claude signs in through GitHub (OAuth with PKCE, registering itself), and an account that has synced Fit Fuel data is let in. Works once the GitHub app and the Access exception are set up (`docs/guides/web-hosting.md`, section 7)
- Your data in the cloud (M4): the web app keeps everything in your account and syncs it with every device you sign in on, when the app opens, when you come back to it, when the network returns and within seconds of a change. Offline everything keeps working and is sent later. Settings → Cloud sync shows whether everything is saved and how many changes still wait, and when the sign-in has run out. On the first sync of a device: an empty account receives the device's data; an account with data replaces the device's, after offering to save a backup first. Restore and Clear all data reach the account too. The native app stays on the device
- The sync server (M4): `GET /api/sync` hands a signed-in user's records changed since a cursor, `POST /api/sync` stores a device's changes, the newer change winning per record; removed records stay as tombstones. Each user sees only their own data. The app does not use it yet
- A haptic tick when a long press starts choosing ingredients or dishes, and on every item chosen or let go afterwards, like the meal checkboxes (on the iPhone web app too). The delete button while choosing is round like the + button, red with a bin
- Choose several ingredients or dishes and delete them together: a long press shows a box next to every item, with the pressed one chosen (filled, with a minus). Taps choose more or let go of them, *All* chooses the whole (searched) list, and *Delete* asks once, "Do you really want to delete 3 ingredients?". The cross or Android's back button ends the choice without deleting
- The cloud database is connected: the weight import from Apple Health works in the web app (Settings → Apple Health creates the Shortcut's key)
- Settings → About shows, after the version, which deploy of the web app is running (a short commit code), to check that the home-screen app has picked up the newest version
- The weight from Apple Health: an iOS Shortcut sends each weigh-in the scale app writes to Health to Fit Fuel, and it appears in the weight history when the dashboard opens. Settings → Apple Health (web app) creates the Shortcut's key; the setup is in `docs/guides/web-hosting.md`, section 6. Works once the cloud database is set up
- Share the shopping list: a share button on the cart sends what is left to buy as text, grouped by store section, through the share sheet (messages, mail, notes, …). In a browser without a share sheet the list is copied to the clipboard
- A search field on the Dishes and Ingredients lists: type part of a name to narrow the list. Upper and lower case and accents do not matter, and several words must all appear ("chick bowl" finds "Chicken bowl")
- Swipe left or right on Planner, Cart, Home, Dishes or Ingredients to open the neighbouring tab, in the order the bottom bar shows, including an order rearranged by dragging. The first and last tab do not wrap around; scrolling up and down works as before
- The web app starts without a network: after one online launch, the home-screen app opens and works in airplane mode too (a service worker keeps the app on the device). Online, it still loads the newest version first
- A short haptic tap when a meal is ticked off or unticked, in the planner and on the dashboard. In the iPhone web app it relies on a Safari behaviour of iOS 18 and later, since Safari has no vibration API
- A real app icon, a lime lightning bolt on the app's dark background, for iOS, Android (adaptive icon), the splash screen, the browser tab and the iPhone home screen. On the iPhone home screen it needs the icon file let past the login (`docs/guides/web-hosting.md`, step 6)
- The web version is published to Cloudflare Pages after every merge (`.github/workflows/web-deploy.yml`), behind a Cloudflare Access login through GitHub; the setup is in `docs/guides/web-hosting.md`. Meant for the iPhone while sideloading with SideStore is blocked
- Settings: *Restore Data* replaces everything on the device with a backup file picked from Files, iCloud Drive or Downloads (on web, from the browser's file dialog), after a confirmation, and starts over on the dashboard. A file that is not a backup, comes from a newer app version or from the other kind of device (phone vs. web) is refused with a message, and the data stays as it was
- Settings: *Export Data* works. It saves everything as one backup file (`fitfuel-backup-<date>.json`), offered through the share sheet on iOS and Android (Files, iCloud, mail, AirDrop, …) and downloaded on web
- Settings: *Clear All Data* works. After a confirmation it deletes the profile, weights, ingredients, dishes, meal plans, presets and snack slots on this device and starts over on the welcome screen; dark mode and language stay
- A manually started GitHub Actions workflow that builds an unsigned iOS `.ipa` for sideloading with SideStore, no Mac needed
- iOS build settings in `app.json`: bundle identifier `com.fitfuel.mobile` (as on Android) and build number 1
- `CLAUDE.md` with project-specific guidance for Claude Code: commands, architecture, conventions, and the branching workflow
- `MonthCalendar` component extracted from `DietScreen`, with 7 unit tests
- `src/core/constants/` module as the home for shared numeric constants
- Babel path aliases (`@core`, `@shared`, `@features`, `@theme`, `@i18n`, `@data`, `@navigation`)
- Meal check-off: planned meals can be marked as eaten, and the Dashboard's new **Today** card shows the next meal to check off plus calories, protein, carbs and fat eaten against the day's targets
- Per-entry portion count on planned meals, so one entry can be half a portion or two portions (meal prep) instead of always the whole recipe
- Meal planner rows now carry a check-off box and a portion badge; tapping the badge steps through 0.5x, 1x, 1.5x, 2x and 3x

### Changed

- Start: everything that goes by itself is one card, *Goes by itself*, with a tick each. Tap one that was not so: steps, water, sleep, stress and alcohol ask what it was instead, the others are a yes or no (#612).
- Settings, Start page: a passive card is on or off; only active cards have a size (#612).
- Start: the goal phase and the weight share one card. It says how many days are left, and a tap on the weight still logs one; *Entries* leads to all weigh-ins. If you only showed the weight, you now see this card (#611).
- The phases are called *Bulk*, *Cut* and *Erhaltung* everywhere in German (#611).
- Training: the breaks between rounds count as endurance, as easy minutes, and are part of a training's length. The muscles still go by the rounds alone (#540).
- Start is in order: the main cards (tree, goal phase, today, training) come first, then the active cards, then the passive ones, each group as you sorted it. Cards that were mixed before move into their group (#565).
- The main cards can be switched off too, for example *Today* for those who only use the planner (#565).
- The chameleon also sits on the pages behind the tabs, such as the settings, the points, the tree and the shopping list (#559).
- Points: when some of a day did not count, the card says why: smoking, alcohol, or that nothing has been entered or measured yet, in which case at most 20 points count (#563).
- Planner: a snack is added with the line *Add snack* under the last meal; the round plus button is gone, to make room for the AI chat. You choose which meal it comes after (#559).
- Training plan: the days are keys now. Tap a day to choose its trainings, tap a training to open it. The rest days of a rhythm are set in the same place (#543).
- Exercises of a training show the muscle they are for, close up, in the colour of its week (#543).
- Training plan: the sheet has three tabs, *Plan*, *Schedule* and *Muscles*, in place of four steps. Tap a training in the schedule to open it; the arrows beside a day choose its trainings. In a rhythm, tap a day's number to make it today (#534). Swipe sideways to turn from one tab to the next (#536).
- Sets per week: more than the best range is now shown as *potentially too much*, in a colour of its own. The colours step aside when your accent colour is too close to them (#534).
- Adding exercises: what your plan still lacks comes first, and the tiles show how well each muscle is trained (#534).
- Training tree: the chameleon lets go before the branch grows, the name moves up to make room for it, and taking back a tick is animated too. The leaves after a workout sail out before the circle shrinks (#534).
- Training: a running workout is a list you go through in any order. The open exercise shows its next set with large fields and one button; what is done goes grey, and the next exercise opens by itself (#532).
- Training: the rest is a large ring. Swipe it down to a small capsule, tap that to bring it back. When it is over it disappears by itself (#532).
- Training: while the rest runs the next set is only an outline; it turns to your accent colour when it is time (#532).
- Training: after the last set the workout ends by itself with a "Done!": the chameleon leaps among flying leaves, then a branch grows on the tree, with what you lifted more than last time (#532).
- Start: the training tile has a play button that starts today's training, or goes on with it. A tap on the tile opens the Training tab; hold it to log the training as done or leave it out. The large card has *Start training* (#526).
- Stress is 3 on every day until you change it, so only unusual days need a tap. The smart calorie target counts such days as 3 too (#526).
- Training: a plan is made with fewer taps. A new plan and a copy can be named at once, with the keyboard open; a new training goes straight on to its exercises, and a tap anywhere on an exercise adds it. *Done* leads from a training back to the schedule, and from there out of the sheet; *Start* is in the training's menu (#524).
- The Pantry tab shows the ingredients. A button above the bar says how much there is to buy and opens the shopping list as a page of its own with a back arrow; *Confirm purchase* appears in the same place with the first tick. The tab no longer opens on the list on your shopping day (#514).
- The Training page shows a tree: yesterday, today and the days after along its trunk. A tap on a hole ticks a training off, also yesterday's, the round button starts it, and on a new day the tree turns once. Under it are this week of the calendar and a body coloured by the sets per week; a tap on it opens the bars. The plan's name in the header opens the plans (#509).
- With the training card on Start, the activity card is only for what you did on top; your training is counted from the profile. What you entered stays when the kind of day changes (#500).
- Water: the study note names the recommendation per kg body weight, and how much of it comes from drinks (#499).
- The start of the week is set in Settings → General only, no longer in the profile as well (#495).
- Training: hold an exercise of a training day by its grip and drag it to another place, instead of the arrows in the opened row (#491).
- Past days keep the calorie and macro targets they had, also for Claude: a new phase, weight or setting no longer changes how a day of last month looks. It starts with today; earlier days are still worked out from the current profile (#473).
- The web app keeps its data where there is room for years: in IndexedDB instead of the about 5 MB of localStorage. Everything moves by itself at the first start, and the browser is asked not to clear it (#470).
- Weekly sets: the best range names one source instead of two, Baz-Valle et al. for trained people and Nippard for the ranges of beginners and intermediates (#480).
- Training: what the line, the frame and the shares under the weekly sets mean is shown only while hints are switched on in Settings → General (#478).
- Weight on Start: with too few weigh-ins for a chart, it says how many are missing instead of repeating the weight (#474).
- Meals ticked off keep the name, calories and macros they had. Changing or deleting a dish later no longer changes past days. Meals eaten so far keep the values they show today (#471).
- A training day, an exercise, an ingredient, a dish and the profile save themselves after each change; there is no save button to forget. If something needed is missing, the form says so and keeps what was saved last. New ingredients, dishes and exercises still have a button (#467).
- Weekly sets: quads, hamstrings and glutes each have a row and a best range of their own instead of one sum for the legs (#463). The other leg muscles share a row; like the forearms they are optional and have no limits (#465).
- The Training tab: exercises are listed under headings, by muscle group and within a group by muscle. The list of plans shows only yours, with a plus for an empty one; the example plans are added in Settings under Data & backup (#459).
- Ingredients and shopping list share one tab, *Pantry*, with a switch at the top. It opens on what you looked at last, and on the list on your shopping day. A bar you have sorted keeps its order (#448).
- The loading screen turns from the lime of the app icon to your accent colour before the app opens, through the colours in between (#435).
- The compact caffeine tile says *Bed any time* instead of a text too long for it (#431).
- The bottom bar stands still while the settings, the profile and the weight log slide in and out; the weight log has it now too (#429).
- Pages reach down to the bottom bar: the empty strip above it on the iPhone is gone (#424).
- Weight chart: the dashed plan line is one straight line at the pace of your phase, through the whole month (#417, #419).
- The app is called Khaya: *ikhaya* is Zulu for home, and Khaya is a genus of trees. Data, backups and the web address stay as they are (#410).
- The dashed line in the weight chart runs through the whole chart, at the pace of your phase and in a quiet colour behind the curve. It goes by the weigh-ins of the last weeks, so a single day two kilos off no longer moves it (#398).
- The caffeine card counts an intake as the body takes it up: it rises over about 40 minutes, while some is already broken down, instead of all at once (#397).
- Stress card: rating the week starts on your start of the week and offers last week too. The stress and caffeine cards lost a line that only repeated what they show (#395).
- *Shopping day* is now called *Start of the week*. Appearance shows the language first, and the field for Claude's notes is larger (#395).
- Water card: the drop is drawn in the chameleon's style, flat and with its eyes. It blinks, wobbles like jelly with each glass, and at the goal closes its eyes happily and sways while little stars rise beside it (#384).
- Settings: the cards of Start have a page of their own, *Start page*, and the language moved from General to Appearance (#377).
- Settings, its pages, the profile and the weight page slide in from the right and back out, also when you go from them to a tab (#378).
- Light mode has a pastel palette on cream: the accent (any colour you pick), protein, carbs and fat, low and empty stock, warnings and delete buttons are softer. Coloured text stays dark enough to read. The dark mode is unchanged (#376).
- A dish picture Claude draws no longer replaces the old one at once: it waits at the top of Dishes, beside the old picture, until you take or discard it, one by one or all together (#290).
- The branch of the goal phase is redrawn in the chameleon's style: it narrows towards the bud, and twig and leaves wake up in the accent colour as the way passes them. The progress is full up to the bud at the end, without a brown rest (#364).
- Accent colour picker: a tongue stretched too far pulls the chameleon along; it hurries, sweats a little and takes a breath when it has arrived (#364).
- A new chameleon everywhere: a small round body whose tail is a leaf. It walks on the loading screen, greets on the welcome screen, is happy on an empty list, sleeps where there are no presets yet, watches from the profile and the goals, and stands on Start's branch (rounder in a bulk, slimmer in a cut, happy at the goal). It always takes your accent colour (#360).
- A new app icon: the chameleon in lime on dark, the same in light mode. On an iPhone the old icon stays until the web app is removed from the home screen and added again; check first that everything is synced (#360).
- The accent picker's chameleon walks, turns round through a front view, breathes and blinks; its skin takes the new colour only once its tongue has caught it (#360).
- Settings → Appearance: the chameleon on the colour band turns round as in the design: it pulls its tongue in, looks round with its head, blinks from the front, its body follows and its tail swings after, then it catches the new colour (#358).
- Shopping list: the green header and *Select all* stay at the top while the list scrolls under them (#343).
- The app icon is the chameleon from the profile, on the app's dark background, in place of the lightning bolt (home screen of the web app, and the native icons). An iPhone shows it once the app is added to the home screen anew (#351).
- Accent colour picker: the chameleon turns round through a front view, instead of a side view squeezed flat (#334).
- The macro targets are minimums worked out from your body weight instead of fixed shares of the calories: protein 2.0 g per kg (2.2 in a cut, so it no longer falls with the calories), fat 1 g per kg, and carbs the recommended 130 g, or what the calories leave when that is less. Start and the planner show them as "≥ X g", and Claude knows they are minimums (#318).
- Planner: the meal prep strip says only "Meal prep for Sa–Su"; how many portions to prepare shows with the amounts it opens.
- Choosing several dishes or ingredients: the bar sits under the title with the cross, the count, an "All" chip and the red bin, and a chosen item shows the accent's tick instead of a red minus, as in the redesign (#243).
- The question on the first sync with an account that has data shows a cloud, puts "Use the account's data" first, the backup with its arrow below it, and "Later" as a link (#243).
- The sheet to add an ingredient to a dish has a search field, shows each ingredient with its first letter, and marks those the dish already has instead of warning after the tap (#243).
- The date dialog picks the day, month and year on three wheels with one highlight across them: a tap or a turn of a wheel chooses, and the wheel settles on the entry in the middle. The weight dialog shows the weight big between − and + buttons that step it by 0.1 kg (from the last weigh-in when the field is empty) and names the last weigh-in below it.
- The goal phase is chosen in a sheet: each phase with its sign, what it does and the daily target it gives, and below the phase's start and end to change. Switching a running phase early asks in a dialog that shows the daily target before and after (old › new kcal).
- The ingredient form follows the redesign: a back arrow, its fields in three cards under small headings, the macros named in their colours, and the store section as a row that opens a sheet of all sections. There a tap chooses one, the pencil renames it (with a bin to delete it), and holding and dragging still sorts them.
- The dish form follows the redesign: a back arrow, the dish's picture beside its name, servings stepped with − and +, the calories and macros of one serving, the ingredients together in one card with a cross to take one out, and a Delete button beside Save.
- The chameleon on the accent band moves naturally: its tongue first stretches or shrinks after the colour, and only once the colour is out of reach does it walk after it, step by step, turning round when the colour passes behind it; with Reduce Motion it stands at the colour at once.
- Settings → Profile & goals follows the redesign: your profile in a card with an Edit button, the bulk and cut percent set with − and + steppers in tiles that mark the active phase, the calorie preview as a card of rows, and the allowed deviation per phase with steppers. The activity hours of the profile form use the same stepper (#243).
- Settings → Cloud & Apple Health follows the redesign: the sync status as a headline with a round icon, the account and a Sync now button in one card; the Shortcut's address and key in fields with a copy button each (#243).
- The settings pages General, Data & backup, Reset data and Claude follow the redesign: headings above cards, rows with an icon on a soft circle, the language as pills, the shopping day as round chips, and "Settings" under each page's title.
- The profile form is laid out in cards as in the redesign: personal data with height and starting weight side by side, the daily activities as rows with − and + an hour at a time and the total in the heading, and the shopping day as round chips; the save button stays below the form. The calorie offset and gym cost are asked only when editing. The shopping day in the settings uses the same round chips.
- The welcome and loading screens show the chameleon, the name Fit Fuel and, while loading, a sweeping bar, as in the redesign; the empty shopping list has its title above the card.
- Every question and message of the app (tick off the week, delete, no connection, errors, …) shows in the app's own dialog with an icon, as in the redesign, instead of the browser's grey box.
- Creating a week preset opens a page of its own, as in the redesign: a back button, the name, the days as round chips, each meal with an "Add" link that opens the dish picker, the chosen dishes with their picture and the calories of a portion, and the save button at the bottom.
- The shopping list has no dark fade under the status bar any more: the strip there stays in the green of its header, also while the list scrolls or is pulled down.
- On the dishes page the meal chips and the legend of the macro colours stay at the top while the list scrolls, so it is always clear which colour stands for what.
- The week presets open as a sheet from the bottom, in the redesign's look: three entries on the accent, a name field to save the week, the saved presets in one card (the chameleon while there are none), and the questions before loading or deleting as dialogs with an icon.
- The shopping list's green header now runs edge to edge from the very top of the screen, under the status bar, with only its bottom corners round.
- Carbohydrates are now drawn in blue and fat in yellow, everywhere the macros have a colour.
- The planner's calendar and the one-off meal open as sheets from the bottom. The calendar shows the chosen week as one band, rings today and has a button back to today; the one-off meal takes its four values two by two.
- The planner's portions and dish choice open as sheets from the bottom, as in the redesign. The portions sheet shows the dish and its meal, the portions big with their calories and protein, the slider between its steps, the ingredients per portion and a Done button. The dish sheet has a search, lists the dishes usually planned for that meal first, each with its picture and macros, and keeps the one-off meal at the bottom.
- Confirmation dialogs in the redesign: an icon on a soft circle above the title, and two equally wide answers; deleting is red. Deleting dishes, ingredients or a store section now asks in the app's own dialog instead of the browser's.
- The settings menu in the redesign: a profile card on the accent with the chameleon's face, your name and phase (with its day), your daily calories, weight and protein, and the way to your profile and goals; below it the pages in cards with icons, the cloud row saying how the sync stands, and resetting in red.
- The ingredients in the redesign: tiles counting all ingredients, those running low (less than a package left) and the empty ones, each a filter; the ingredients in one card per store section in the store's order, each with its calories, package size and its stock as a bar of packages. Search and add sit in the header.
- The dishes in the redesign: a cookbook of tiles, two side by side, each with the meal's picture, the portions, calories, protein and a bar of the macros' share. The dishes are grouped by the meal they are planned for most often, chips show one meal only, and search and add sit in the header.
- The shopping list in the redesign: an accent card at the top with what everything costs and how much of it is in the cart, one card listing what is left to buy by store section with what is ticked in an "In the cart" group, the ingredients the stock covers folded into an "Already here" row, and a wide "Confirm purchase" button with the price. An empty list shows the chameleon with a way to the planner.
- The meal planner in the new design: one target card that switches between the day and the week, its calories in an arc that turns warm past the target, what is left or too much, a button ticking off the day or the week, and the macros below. Each meal slot is one card; a meal shows its picture (a snack its first letter), a portion chip and the eaten circle on the right. A meal is taken out of the plan in its dialog now, and the presets button shows layers.
- The profile setup in the new design: its title and back arrow as on every page, gender as a switch, the birthday field drawn like the other fields.
- Every remaining text — the week preset pages, the welcome and profile setup, the store sections, the dish totals — is set in the app's fonts, and the welcome title in the display font.
- Every dialog in the new design: logging a weight, picking a phase or a date, the calendar, portions, a one-off meal, the week presets, confirming and the first sync all open as the same rounded card with rounded buttons. Logging a weight picks *Today* or *Other date* on a switch, and a focused text field shows it on its rounded rim instead of a square outline on the web
- Settings in the new design: a big title with a round back button, the menu as one rounded card, every setting a rounded row, and the app's fonts throughout, also on the cloud, Apple Health and Claude pages. Number fields in *Profile & goals* are compact again on the web, and a switched-on switch shows a light thumb instead of a teal one
- The dish and ingredient forms and the pickers in the new design: a big title with a round close button, rounded input fields, the ingredients of a dish as rounded rows with *Add* as a link above them, and rounded rows in the dish and ingredient pickers. Input fields look the same everywhere, also in the profile setup
- Dishes and ingredients in the new design: a big title, a rounded search field with a magnifier, every dish or ingredient a rounded row with its calories or price per kilo on the right (an ingredient's store section as a small tag), the round + button, and round selection boxes while choosing several to delete
- The shopping cart in the new design: a big title with the dates and a round share button, the summary as a card with *Select all* as a round tick, every item a rounded row with a round tick, and *Confirm purchase* as a round accent button. Buttons across the app (*Save*, *Get started*) take the same rounded look
- The planner in the new design: a large title with round buttons, the chosen day as a filled pill (today with a dot), the day and week goals as cards with a calorie bar and coloured macros, each meal as its own card with a round tick, and the meal names as section headings with an "Add" link; an empty meal is a card that adds a dish when tapped (#243)
- The tab bar floats as a rounded pill above the page, with new icons; the current tab sits on an accent circle that slides along while you swipe between screens, and content fades out above the bar instead of ending at a hard edge (#243)
- The goal phase on Start is a card with a branch: a chameleon walks along it from the start date to a bud at the end date, which flowers on the last day. The card names the day of the phase ("Day 18 of 84", "Done!"); the phase and both dates are still changed with a tap (#243)
- Start in the new design: the greeting with your name large, the Today card with a picture of the
  next meal, a round tick, today's calories large with what is left (or over) and a bar, and the
  weight card with a smooth trend curve ending in a ring instead of points. Section headings carry
  their link ("To the planner", "Log") (#243)
- New colours, first step of the design refresh: a warmer, neutral dark mode with more contrast (lighter secondary text, cards that stand off the page) and a cream light mode, with a softer lime accent. The app now loads two rounded typefaces, Fredoka and Nunito, which the redesigned screens use from the next steps on (#243)
- Start shows today's calories and macros once: the calorie ring under the *Today* card repeated what the card already shows with targets and bars, and is gone (#243)
- Settings are tidied into pages: the first view lists *General* (dark mode, language, week start, notifications), *Profile & goals*, *Cloud & Apple Health* (web app), *Data & backup* and, set apart, *Reset data*, each with what it holds; a tap opens its page and Back returns to the list. The version is shown below the list, and the cloud row carries the same dot as the gear on Start when the sync needs attention
- When making a dish, a tap on an ingredient's grams selects the 100 g a new line starts with, so typing the amount replaces it instead of adding to it
- The planner's weekly average adds up all seven days of the planner week (from the start day in the settings, e.g. the shopping day) and divides by 7; a day with nothing planned counts as 0. Before, it averaged only the days with something planned
- Groundwork for the cloud sync (M4): the web app's data can be read and written as single records (one per ingredient, dish, preset, day of the meal plan, …), ADR 0016. Nothing visible changes yet
- The weight on the dashboard updates when you come back to the app, not only after closing and reopening it: a weigh-in sent from Apple Health shows up right away, or within about 10 seconds if the Shortcut is still sending it
- *Log weight* starts with the weight already saved for today (typed in earlier or imported from Apple Health), so it can be checked or corrected, instead of an empty field
- Swiping between the tabs now moves the screen with the finger, like turning a page: halfway through you see half of each screen, and letting go slides the rest of the way or back. The bottom bar highlights the new tab as soon as a swipe passes halfway, with a short line that slides along. Tapping a tab still jumps straight to it
- The shopping day and the first day of the planner week are now one setting: the shopping day picked in the profile is the day the meal planner week starts, and Settings shows it as *Shopping Day*. The profile's own shopping day used to be stored nowhere on iOS and Android and used by nothing; the week now starts on Monday until it is picked
- System parts of the interface (keyboard, alerts, date pickers) follow the device's light or dark setting instead of always being light; the app's own theme is unchanged
- The whole app is TypeScript now, the entry files included; the start-up screen takes its colors from the dark theme instead of its own near-identical copies
- Meal planner: a day with no snack slots of its own shows none, and snacks are added one by one with the + button; it used to carry over the snack slots of the day viewed before
- Meal planner: the week arrows, calendar, check-off, portion, remove, add-dish, delete-snack and add-snack buttons are labelled for screen readers
- Dashboard: the settings button is labelled, and the phase, date and view buttons are announced as buttons, for screen readers
- Phase date picker: the year column runs from two years before to seven years after today, instead of the fixed 2024 – 2033
- Settings: the week-start and language buttons are announced as buttons, with the selected one marked, by screen readers
- Shopping list rows are announced as checkboxes, ticked or not, by screen readers
- Restructured `src/` by feature: `core/` for storage, calculations, logger and constants; `shared/` for generic UI primitives; `features/<area>/` for each app area. Every component and screen now lives in its own folder with its test and an `index.js` barrel
- Tests moved next to the code they cover; `src/__tests__/` removed
- Planned meals now count **one portion** of a dish by default instead of the entire recipe. Day and week totals in the planner will drop for any dish with a servings count above 1 — those totals were previously too high
- The Dashboard now shows what was actually eaten. It previously displayed a hardcoded 1850 kcal and labelled the macro *targets* as if they were consumption
- `calculateMacros` and `calculateTargetCalories` now read their split, per-gram energy values and floor from `@core/constants` instead of inline numbers

### Removed

- Start: the branch with the second chameleon on the goal-phase card, and the small weight tile (#611).
- Settings → Profile & goals no longer plans the next phases; that is on Start now, behind *Plan* (#611).
- Training plan: the list of trainings without a weekday; each day offers them. In a rhythm, tapping a number no longer makes that day today, the start date does (#543).
- The unused static food list and sample week plans (`src/data/`), which predate the ingredient and dish tables, and their `@data` path alias
- Unused dependencies `react-native-calendars`, `lodash`, `@react-native-community/datetimepicker` and `expo-status-bar`
- Fake **Login** button on the welcome screen. It was a `TODO` that navigated straight to the Dashboard; the app has no accounts
- Dead components with no remaining callers: `MealCard`, `NutrientBar` (used only by `MealCard`), `CalorieRing` and `MacroCard` (both superseded by `CompactCalorieMacros`)
- Unreachable database-seeding handler on the Dashboard; the working one on the Settings screen is untouched
- `src/utils/database.js`, an unreachable Metro fallback that re-exported the native SQLite implementation and would have served it to web

### Fixed

- The chameleon grows together with its speech bubble, without standing still for a moment while the microphone opens (#559).
- Planner: the week at the top no longer has an empty strip below it that cut off the card with the calories (#559).
- Settings → AI chat: the test of a key asked a model that cannot chat, so a right key was turned down. It now says what the provider answered (#559).
- Light theme: the shadow under the seed sack on Start was black (#563).
- Sync: something logged on Start on the phone is no longer lost when the same day was changed on another device or by Claude in the meantime. Both changes count now, and glasses of water add up (#560).
- Settings, Apple Health: a long address no longer pushes its copy button out of the card (#546).
- Android: the keyboard no longer covers sheets and dialogs with text fields, such as the one that names a week preset or enters a one-off meal (#522).
- Training: the back muscle on the figure has a clean shape, without the small spikes at the spine, and no longer covers the shoulders (#549).
- Ticking off a training that is under way ends it with the sets done, instead of logging a second one beside it (#509).
- Training: an exercise added to a day once too often can be taken out right there, with the minus beside its count (#505).
- A training day with several weekdays counts that often in the weekly sets, not once (#489).
- Saving an edited profile goes back to the page it was opened from, and no longer loads all pages a second time (#461).
- Decimals can be typed: 0.5 g in a dish, and prices and values of an ingredient with a comma, which used to lose what came after it (#455).
- The bottom bar could highlight the cart while its circle was on Start. Icon and circle now follow the same position, and the icon changes smoothly as you swipe (#440).
- The whole app, the bottom bar included, could jump sideways for a moment while a page slid in (#437).
- A weekly sauna day is ticked on the water card also when today had been ticked and unticked before (#426).
- Start moves on to the new day when the app stayed open in the background overnight (#426).
- The bottom bar sits at the same height in the settings and the profile as everywhere else, and content fades out at the bar and under the status bar there too (#423).
- Dates under the weight chart no longer run into each other (#419).
- Opening a tab from the settings could leave Start highlighted in the bar, with the new tab's icon and name still grey (#415).
- Tapping a tab in the settings or the profile slides towards that tab, as swiping between the tabs does, and no longer stutters: a tab on the right comes in from the right (#396).
- Water card: after holding the minus until the drop is empty, the next press counts again; and holding no longer selects text on the card (#388).
- Water card: holding to fill up or empty moves the water in one smooth go, and the drop wobbles once when it is full, instead of starting over with every glass (#388).
- Water card on the iPhone: the water fills the drop itself again instead of rising as a block in front of it (#374).
- Sheets that slide up from the bottom: the page behind now fades dark in place, instead of a dark pane sliding up with the sheet (#375).
- Sheets close only with a swipe down from their grip or header, as meant: holding a store section and dragging it down pulled the whole sheet closed (#357).
- Screen readers no longer announce the planner's Add link as disabled (#357).
- Settings → Appearance: the chameleon's leaf is no longer cut off at the top while it walks on the accent band (#362).
- Swiping to and from the shopping list is smooth again: its green header follows the swipe without being drawn anew on every frame, and the strip under the status bar changes only when its colour does (#347).
- Dishes: a sideways swipe on the meal chips (All, Breakfast, Lunch, …) scrolls them and no longer moves to the next tab (#342).
- Shopping list: a section reached by scrolling down can be held and dragged to another place again; it stays under the finger while the list folds (#268).
- The chameleon sits in the middle of its round wash on the loading screen, the welcome screen and empty pages; the drawing sat low in its box (#243).
- iPhone web app: holding a row to drag it (store sections, the cards on Start) no longer marks a large part of the page; text fields still select their text (#329).
- Swiping to or from the shopping list, the strip under the iPhone status bar blends smoothly between dark and the list's green as the finger moves, instead of jumping halfway; the list's green header blends the same way, so both look alike mid-swipe (#330).
- Log weight: today's weight fills the field, selected to type over, also when it arrives from Apple Health while the dialog is open; "Other date" picks the day on the date wheels instead of a typed date.
- iPhone web app: the strip under the status bar now takes the shopping list's colour at once, also mid-swipe, and the theme's background elsewhere (also in the light theme): iOS 26 reads it from an invisible strip fixed at the top, renewed on every change, not from the page background (#303).
- Opened again, the app no longer flashes its loading screen for a split second: it shows it briefly and then fades it out over the app (#304).
- Swiping between the tabs, the top edge under the status bar moves with each screen: the shopping list's green header runs up to the edge while the other screens keep their dark fade, and the status bar's tint changes as soon as the swipe passes halfway instead of seconds after it ends (#243).
- The web app shows its loading screen from the first moment instead of an empty dark page for a second or two; the loading screen has no text any more, so nothing changes when the app takes it over (#301).
- On the iPhone the shopping list's status bar is green like its header: iOS tints that strip from the page's colour, which was the app's dark background.
- The web app shows its new typefaces: the font files were left out of the upload, so the iPhone showed the system font (#243)
- Meal prep only counts recipes of more than one portion: a muesli, shake or bread of one portion planned every day no longer shows *Meal prep: prepare 7 portions*, since it is made each time
- The shopping list buys the portions you planned, not a whole recipe for every planned meal: a dish for 2 planned with one portion on Saturday and one on Sunday is bought once, not twice (in the cart and in Claude's shopping list). Ticking a meal off takes the same amounts from the stock (#241)
- Claude takes "this week" and "next week" from the week start set in the app (Settings → General), not Monday to Sunday: it now hears the user's start day at the beginning of every chat instead of having to ask for it. Start a new chat in the Claude app for it to apply
- A store section held while its name was open for typing now follows the finger: the name field closed at once and took the touch with it, so the section stayed put. The field now closes when you let go
- The cloud sync no longer risks losing most of a list (ingredients, dishes, presets) when two of its items share an id, as older versions could give them: such a list was synced as a whole, and a change another device made to one item at the same time left only that item. Every item now syncs on its own
- The web app no longer zooms: not into a text field you tap to type in (which iOS did with small text), nor on a double tap or a two-finger pinch
- A long press on a store section picks it up also while some text is selected on the page or a section's name is open for typing: before, the iPhone showed its magnifier instead and the section stayed put. The hold that starts the drag is a little shorter now too
- The planner stays on the day you chose when a sync brings new data, instead of jumping back to today
- In Chrome (on a computer or Android), tapping + on the ingredients or dishes no longer shifts the whole screen sideways, half into the neighbouring tab. The browser moved the tab pager to show the button that got the focus; such a move is now undone at once
- Screen readers (VoiceOver) now name every text field in the forms by its label, e.g. *Ingredient Name* or *Calories*, instead of reading an unnamed field
- Changing an ingredient in the app now works out the kcal, macros and price of every dish that uses it again at once; before, a dish kept its old values until it was edited itself
- Swiping the week in the planner works on the day row too (Mo 14, Di 15, …), not only on the month row, and in the Android app, where the tab swipe took the move first
- Swiping between tabs in the web app turns the page with a normal flick again, also one that slows down before the finger lifts; a slow drag turns it after a third of the screen width, and a flick back cancels the swipe. Before, only very large swings worked
- Swiping between tabs in the web app again follows the finger when the previous swipe has not quite settled (about a second): the page no longer jumps there at once, and later swipes no longer land on a tab that is not the neighbour. A fix to the pager library, applied by `patch-package` on every install
- Swiping left or right over the lists of Zutaten and Gerichte moves to the neighbouring tab again; the invisible layer that makes taps tick no longer keeps the swipe from the tab pager
- While choosing ingredients or dishes, the list scrolls again on the iPhone: a swipe over a card scrolls, a tap anywhere on a card chooses it or lets it go, with the tick as before
- Swiping between tabs no longer shows the neighbouring tab empty ("No dishes yet") until the swipe has ended, with its content jumping in afterwards; all tabs are ready from the start
- Tests: the first test of the heavy screen and modal suites no longer times out when Jest's cache is cold (after a dependency change); each test may now take 20 s
- A long press on an ingredient or dish no longer deletes it at once and then opens the next item in the list
- The + button on the Ingredients, Dishes and Planner screens sits just above the tab bar again instead of floating halfway up the screen
- The Apple Health Shortcut's weight was refused (`kg-invalid`): Shortcuts sends the value of "Find Health Samples" as a one-element list, which is now accepted. A refused value is now shown in the Shortcut's answer
- The settings screen stayed empty in the web app (iPhone home-screen app included) since the Apple Health import: a web file imported itself. A test now checks every web file for this
- iPhone web app: ticking off a meal tries the haptic tap again. Safari stopped playing it for the hidden switch the app clicked by code; the tick buttons now carry a nearly invisible real switch that the finger toggles itself
- Web: ingredients and dishes saved in quick succession (as the sample data does) no longer share one id, which made the dish form refuse every further ingredient as *already added*
- Profile: the birthday is picked with the day / month / year picker instead of typed. A birthday typed as DD.MM.YYYY was ignored by the calorie calculation (it fell back to a default age); such birthdays from older versions are now read correctly
- Planner: a swipe that starts on the pinned top (week, days, daily goal and weekly average) now scrolls the meals too, instead of doing nothing; the top stays where it is
- Every screen now starts below the fade under the status bar, so its first line no longer looks dimmed when scrolled all the way up
- Android (and the web app on the iPhone home screen): the *Add Ingredient* and *Create Dish* sheets can be closed again. Their header no longer slides under the status bar, where the close button could not be tapped, and the white strip below them is gone
- Scrolled content no longer ends at a hard edge under the status bar: a short fade into the background colour sits over the top of every screen
- Web app opened from the iPhone home screen: the status bar is no longer a white strip above the dark app, the app runs full-screen with the right safe-area padding, and the home-screen icon is the app icon (`public/index.html`, `public/apple-touch-icon.png`)
- Web: saving the profile form no longer resets the settings (phase, percentages, week start) to their defaults
- Android: the light or dark setting of system parts of the interface now takes effect; `expo-system-ui` was missing, so `npm run android` warned and ignored it
- Shopping cart: the week it shops for is counted in local days, like the planner's; after midnight east of Greenwich it started a day early
- Profile setup: the starting weight is logged under the local date; near midnight it went to yesterday's or tomorrow's date
- Age from a birthday is no longer a day early west of Greenwich. Data stored by earlier versions near midnight may sit one day off and is left as it is
- On web, error and validation messages (saving a dish or ingredient, the profile form, a dish already added, the cart's stock update) now appear; before, nothing was shown
- Dishes and ingredients: the plus on the round add button is dark on the green button in light mode too, like everywhere else; it used to take the page's background color
- Meal planner: after midnight in time zones east of Greenwich the planner showed and stored the previous day, because dates were taken from UTC; the calendar's jump to a date was off by one the same way
- Meal planner: the calorie and macro targets follow the latest logged weight, like the dashboard's
- Meal planner: deleting a snack slot is remembered on web too
- Meal planner: the English "Today" button read "Heute", and the calendar's close button read "Schließen" in both languages
- Week presets: the day tabs of a new preset follow the planner's first weekday; with a Sunday start, the dishes entered under "Mon" landed on Sunday
- Dashboard: the calorie and macro targets follow the latest logged weight; they used to stay on the weight entered at profile setup
- Dashboard: a phase with no dates of its own starts today and runs twelve weeks, instead of the fixed, long-past range 20.10.2025 – 10.01.2026
- Phase date picker: moving from the 31st to a shorter month picks that month's last day instead of jumping into the next month, and only the month's real days are offered
- Phase date picker: it opens on the stored date; after the dashboard loaded it opened on the default date
- Logging a weight for "today" saves the local date; near midnight it saved yesterday's or tomorrow's date
- Weight dialog: an invalid weight or an impossible or future date is named under the fields instead of being silently ignored, and a comma is accepted as the decimal mark
- Settings: the About section shows the app's real version from `app.json` instead of a hard-coded 0.13.0
- Settings: while a bulk or cut percent beyond its limit is being typed, the calorie line already shows the limited value that will be saved, not the typed one
- The profile's activity total now turns green at 24 hours also when the hours have decimals
- Deleting an ingredient (long press) now works on web, where the confirmation dialog's buttons did nothing
- An ingredient's nutrition fields no longer accept text that is not a number, which used to be saved as `NaN`
- Deleting a dish (long press) now works on web, where the confirmation dialog's buttons did nothing
- The dish editor no longer shows `NaN` for an ingredient line whose ingredient was deleted
- A negative servings count on a dish is saved as 1 serving
- The welcome screen ignored light mode. It read a frozen dark-theme palette instead of the active theme, so its background and text stayed dark whatever the setting
- `servings` on a dish was stored and displayed but never used in any calculation, so a 3200 kcal dish marked as 4 servings added all 3200 kcal to the single meal it was planned for
- Calendar month/year state in the meal planner no longer breaks React's rules of hooks — `useState` was called inside an IIFE in JSX that only rendered while the calendar modal was open, so hook order changed with modal visibility

## [1.0.0] - 2026-03-22

### Summary

- **Initial stable release** of Fit Fuel Mobile
- Full-featured meal planning, ingredient & dish management, shopping cart, and dashboard
- SQLite database on native (iOS/Android), AsyncStorage on web
- Internationalization (EN/DE), dark/light theme, custom logger
- 93 unit tests across 10 test suites, Maestro E2E flows
- JSDoc documentation on all exported functions
- ESLint with React & JSDoc plugins

## [0.15.1] - 2026-03-22

### Added

- Claude can change single meals through the Fit Fuel connector: adjust the ingredients of one planned meal ("Bolognese today, but with less pasta"; also to fit a loaded preset to your daily target while keeping its dishes), plan a meal that is no dish from a photo or a description ("put this in instead of my dinner"), and save such a one-off meal as a dish, adding the ingredients it is missing ("make a dish of it"). Start a new chat in the Claude app for the new tools to appear
- JSDoc documentation on all exported functions enforced via `eslint-plugin-jsdoc`
- `plugin:jsdoc/recommended` ESLint preset with project-specific rule overrides
- JSDoc `@param` and `@returns` tags on ~100 exported functions across all source files
- Test file override to exempt `src/__tests__/` from `jsdoc/require-jsdoc`

### Changed

- ESLint configuration extended with `jsdoc` plugin and fine-tuned rules (`require-jsdoc`, `require-param-description`, `require-returns-description`, `tag-lines`, `reject-function-type`, `reject-any-type`)

## [0.15.0] - 2026-03-22

### Added

- Claude can change single meals through the Fit Fuel connector: adjust the ingredients of one planned meal ("Bolognese today, but with less pasta"; also to fit a loaded preset to your daily target while keeping its dishes), plan a meal that is no dish from a photo or a description ("put this in instead of my dinner"), and save such a one-off meal as a dish, adding the ingredients it is missing ("make a dish of it"). Start a new chat in the Claude app for the new tools to appear
- SQLite-backed storage for week presets on native platforms (new `week_presets` + `week_preset_days` tables)
- SQLite-backed storage for dynamic meal slots per day (new `dynamic_slots` table)
- SQLite-backed storage for app settings: tab order and section names (new `app_settings` table)
- Automatic one-time migration of existing AsyncStorage data (presets, dynamic slots, tab order, section names) to SQLite on native
- New storage API functions: `saveDynamicSlots()`, `loadDynamicSlots()`

### Changed

- Week presets CRUD in `database.native.js` now uses relational SQLite tables instead of AsyncStorage JSON blob
- `storage.js` tab order and section names now route through the database layer instead of direct AsyncStorage
- `DietScreen.js` dynamic slot persistence now uses `storage.js` API instead of direct AsyncStorage calls
- Web platform continues to use AsyncStorage for all data (no behavioral change)

## [0.14.1] - 2026-03-22

### Added

- Claude can change single meals through the Fit Fuel connector: adjust the ingredients of one planned meal ("Bolognese today, but with less pasta"; also to fit a loaded preset to your daily target while keeping its dishes), plan a meal that is no dish from a photo or a description ("put this in instead of my dinner"), and save such a one-off meal as a dish, adding the ingredients it is missing ("make a dish of it"). Start a new chat in the Claude app for the new tools to appear
- ESLint 8.x mit Plugins (react, react-hooks, react-native) als Linter eingerichtet
- `.eslintrc.json` Konfiguration passend zum bestehenden Code-Stil (4 Spaces, Semikolons, Single Quotes)
- `.eslintignore` für Build-Artefakte und generierte Dateien
- npm-Scripts `lint` und `lint:fix` in package.json

### Fixed

- Inkonsistente Einrückung in 5 Dateien (colors.js, logger.js, i18n.js, database.native.js, PresetMenuModal.js) auf 4 Spaces vereinheitlicht
- Fehlende Trailing Commas in Multi-Line-Strukturen ergänzt
- Vereinzelte Double Quotes zu Single Quotes korrigiert

## [0.14.0] - 2026-03-21

### Fixed

- Updated native dependencies to Expo SDK 54 compatible versions
- Added missing `getRawMealPlansForRangeFromDB` and `bulkUpdateIngredientStockInDB` to `database.native.js`
- Migrated `SafeAreaView` from React Native core to `react-native-safe-area-context`
- Resolved WeightHistory toggle indicator overflow
- Fixed BottomNav drag-to-reorder freeze caused by stale closure in PanResponder
- Prevented SQLite `NativeStatement` corruption from concurrent `getDatabase()` calls
- Persisted phase dates to profile and fixed DietScreen calendar layout
- Adjusted FAB bottom offset to prevent overlap with BottomNav
- Updated version display in Settings to `0.13.0` and removed outdated build date field

## [0.13.0] - 2026-03-15

### Added

- Claude can change single meals through the Fit Fuel connector: adjust the ingredients of one planned meal ("Bolognese today, but with less pasta"; also to fit a loaded preset to your daily target while keeping its dishes), plan a meal that is no dish from a photo or a description ("put this in instead of my dinner"), and save such a one-off meal as a dish, adding the ingredients it is missing ("make a dish of it"). Start a new chat in the Claude app for the new tools to appear
- Unit testing setup with Jest, jest-expo preset, and @testing-library/react-native
- 93 unit and component tests across 10 test suites
- Utility tests: `calculateBMR`, `calculateTDEE`, `calculateTargetCalories`, `calculateAge`, `calculateMacros`, normalizer functions
- Logger tests: `createLogger`, `setGlobalLevel`, `setEnabled`, level filtering
- Data tests: `getFoodsByCategory`, `getAllFoods`, `calculateMealTotals`, `calculateDayTotals`, `calculateWeeklyAverage`, `createEmptyMealPlan`
- Component tests: Button, InputField, MacroCard, CalorieRing
- Screen tests: WelcomeScreen (navigation), DashboardScreen (profile loading, greeting)
- Jest setup with mocks for AsyncStorage, expo-sqlite, react-i18next, react-native-svg, storage
- HTML coverage report generation via `npm run test:coverage`
- Maestro E2E test flows for Welcome, Profile Setup, Dashboard, and Navigation
- E2E report generation via `npm run test:e2e:report`
- Test documentation in README

## [0.12.0] - 2026-03-15

### Added

- Claude can change single meals through the Fit Fuel connector: adjust the ingredients of one planned meal ("Bolognese today, but with less pasta"; also to fit a loaded preset to your daily target while keeping its dishes), plan a meal that is no dish from a photo or a description ("put this in instead of my dinner"), and save such a one-off meal as a dish, adding the ingredients it is missing ("make a dish of it"). Start a new chat in the Claude app for the new tools to appear
- Custom Logger (`src/utils/logger.js`) with structured, level-based output and module tagging
- Log levels: `DEBUG` (0), `INFO` (1), `WARN` (2), `ERROR` (3), `SILENT` (4)
- Factory function `createLogger(moduleName)` for per-module scoped logger instances
- Environment-aware default level: `DEBUG` in development (`__DEV__`), `WARN` in production
- Runtime control via `setGlobalLevel(level)` and `setEnabled(boolean)`
- Migrated all 93 `console.*` calls across 11 files to the custom logger

## [0.11.0] - 2026-03-15

### Added

- Claude can change single meals through the Fit Fuel connector: adjust the ingredients of one planned meal ("Bolognese today, but with less pasta"; also to fit a loaded preset to your daily target while keeping its dishes), plan a meal that is no dish from a photo or a description ("put this in instead of my dinner"), and save such a one-off meal as a dish, adding the ingredients it is missing ("make a dish of it"). Start a new chat in the Claude app for the new tools to appear
- Internationalization (i18n) with EN/DE language support via i18next
- Language selection in Settings screen
- Translation files for all screens and components (English, German)
- Dynamic locale switching at runtime

### Fixed

- ReferenceError for undefined `MONTH_NAMES` and `DAY_LABELS` constants in DietScreen calendar picker

## [0.10.0] - 2026-03-14

### Added

- Claude can change single meals through the Fit Fuel connector: adjust the ingredients of one planned meal ("Bolognese today, but with less pasta"; also to fit a loaded preset to your daily target while keeping its dishes), plan a meal that is no dish from a photo or a description ("put this in instead of my dinner"), and save such a one-off meal as a dish, adding the ingredients it is missing ("make a dish of it"). Start a new chat in the Claude app for the new tools to appear
- Project README with feature overview and tech stack documentation

## [0.9.0] - 2026-03-14

### Added

- Claude can change single meals through the Fit Fuel connector: adjust the ingredients of one planned meal ("Bolognese today, but with less pasta"; also to fit a loaded preset to your daily target while keeping its dishes), plan a meal that is no dish from a photo or a description ("put this in instead of my dinner"), and save such a one-off meal as a dish, adding the ingredients it is missing ("make a dish of it"). Start a new chat in the Claude app for the new tools to appear
- Settings screen with dark/light mode toggle
- Phase configuration (bulk/cut/maintenance) with percentage sliders and calorie preview
- Range limiter settings for allowed calorie deviation
- Configurable week start day for meal planner
- Push notification toggle (placeholder)
- Database seeding button for sample data
- Export data and clear all data buttons (placeholder)

## [0.8.0] - 2026-03-14

### Added

- Claude can change single meals through the Fit Fuel connector: adjust the ingredients of one planned meal ("Bolognese today, but with less pasta"; also to fit a loaded preset to your daily target while keeping its dishes), plan a meal that is no dish from a photo or a description ("put this in instead of my dinner"), and save such a one-off meal as a dish, adding the ingredients it is missing ("make a dish of it"). Start a new chat in the Claude app for the new tools to appear
- Shopping cart screen with automatic ingredient aggregation from meal plans
- Grouped shopping list by store section
- Stock tracking with check-off functionality
- Price calculation per ingredient and total

## [0.7.0] - 2026-03-14

### Added

- Claude can change single meals through the Fit Fuel connector: adjust the ingredients of one planned meal ("Bolognese today, but with less pasta"; also to fit a loaded preset to your daily target while keeping its dishes), plan a meal that is no dish from a photo or a description ("put this in instead of my dinner"), and save such a one-off meal as a dish, adding the ingredients it is missing ("make a dish of it"). Start a new chat in the Claude app for the new tools to appear
- Meal planning screen with weekly calendar view
- Drag-and-drop date scroller for week navigation
- Meal slots (breakfast, lunch, dinner, snacks) with dish assignment
- Daily calorie and macro summary per day
- Week preset system (save/load/delete weekly meal plans)
- Preset menu modal for managing saved week templates

## [0.6.0] - 2026-03-14

### Added

- Claude can change single meals through the Fit Fuel connector: adjust the ingredients of one planned meal ("Bolognese today, but with less pasta"; also to fit a loaded preset to your daily target while keeping its dishes), plan a meal that is no dish from a photo or a description ("put this in instead of my dinner"), and save such a one-off meal as a dish, adding the ingredients it is missing ("make a dish of it"). Start a new chat in the Claude app for the new tools to appear
- Dish management screen with CRUD operations
- Dish creation modal with ingredient composition
- Per-serving nutritional breakdown (calories, protein, carbs, fat)
- Automatic price calculation based on ingredient costs
- Search and filter functionality for dishes

## [0.5.0] - 2026-03-14

### Added

- Claude can change single meals through the Fit Fuel connector: adjust the ingredients of one planned meal ("Bolognese today, but with less pasta"; also to fit a loaded preset to your daily target while keeping its dishes), plan a meal that is no dish from a photo or a description ("put this in instead of my dinner"), and save such a one-off meal as a dish, adding the ingredients it is missing ("make a dish of it"). Start a new chat in the Claude app for the new tools to appear
- Ingredient management screen with CRUD operations
- Add ingredient modal with nutritional data input
- Store section categorization for ingredients
- Stock tracking (grams per package, grams in stock)
- Price per package with automatic price-per-kg calculation
- Search and filter functionality for ingredients

## [0.4.0] - 2026-03-14

### Added

- Claude can change single meals through the Fit Fuel connector: adjust the ingredients of one planned meal ("Bolognese today, but with less pasta"; also to fit a loaded preset to your daily target while keeping its dishes), plan a meal that is no dish from a photo or a description ("put this in instead of my dinner"), and save such a one-off meal as a dish, adding the ingredients it is missing ("make a dish of it"). Start a new chat in the Claude app for the new tools to appear
- Dashboard screen with daily calorie ring visualization
- Compact calorie and macro summary display
- Macro cards for protein, carbs, and fat tracking
- Nutrient bar visualization component
- Phase indicator showing current bulk/cut/maintenance phase
- Weight history chart with monthly averages
- Weight input modal for daily weigh-ins
- Calorie ring component with animated SVG progress

## [0.3.0] - 2026-03-14

### Added

- Claude can change single meals through the Fit Fuel connector: adjust the ingredients of one planned meal ("Bolognese today, but with less pasta"; also to fit a loaded preset to your daily target while keeping its dishes), plan a meal that is no dish from a photo or a description ("put this in instead of my dinner"), and save such a one-off meal as a dish, adding the ingredients it is missing ("make a dish of it"). Start a new chat in the Claude app for the new tools to appear
- Welcome screen with app introduction
- Profile setup screen with multi-step form
- User profile persistence (name, birthday, gender, height, weight)
- Activity level configuration with 6 categories (sleep, sit/lie, sit, sit/walk, walk/stand, stressful)
- Gym cost tracking field
- Conditional navigation (skip onboarding if profile exists)

## [0.2.0] - 2026-03-14

### Added

- Claude can change single meals through the Fit Fuel connector: adjust the ingredients of one planned meal ("Bolognese today, but with less pasta"; also to fit a loaded preset to your daily target while keeping its dishes), plan a meal that is no dish from a photo or a description ("put this in instead of my dinner"), and save such a one-off meal as a dish, adding the ingredients it is missing ("make a dish of it"). Start a new chat in the Claude app for the new tools to appear
- SQLite database layer for native platforms (iOS/Android)
- AsyncStorage-based database layer for web platform
- Platform-specific database routing via Metro bundler
- Database migration from AsyncStorage to SQLite
- Storage abstraction layer with unified API for all CRUD operations
- Static food database with ~30 predefined ingredients
- Meal plan templates (6 preset plans)
- Nutritional calculation utilities (BMR via Harris-Benedict, TDEE with PAL weighting)
- Phase management logic (bulk/cut/maintenance) with configurable percentages
- Macro split calculations (protein, carbs, fat)
- Database seeding utility for sample data

## [0.1.0] - 2026-03-14

### Added

- Claude can change single meals through the Fit Fuel connector: adjust the ingredients of one planned meal ("Bolognese today, but with less pasta"; also to fit a loaded preset to your daily target while keeping its dishes), plan a meal that is no dish from a photo or a description ("put this in instead of my dinner"), and save such a one-off meal as a dish, adding the ingredients it is missing ("make a dish of it"). Start a new chat in the Claude app for the new tools to appear
- App shell with React Navigation stack navigator
- Bottom navigation bar with 5 tabs (Planner, Cart, Home, Dishes, Ingredients)
- Tab reordering via drag-and-drop with persistence
- 8 placeholder screens (Welcome, ProfileSetup, Dashboard, Diet, Cart, Dishes, Ingredients, Settings)
- Dark/light theme system with Context API
- Theme persistence via AsyncStorage
- Color palette definitions for both themes
- Reusable UI primitives (Button, InputField, ConfirmModal)

## [0.0.1] - 2026-03-14

### Added

- Claude can change single meals through the Fit Fuel connector: adjust the ingredients of one planned meal ("Bolognese today, but with less pasta"; also to fit a loaded preset to your daily target while keeping its dishes), plan a meal that is no dish from a photo or a description ("put this in instead of my dinner"), and save such a one-off meal as a dish, adding the ingredients it is missing ("make a dish of it"). Start a new chat in the Claude app for the new tools to appear
- Initial Expo project setup (SDK ~54.0.29)
- React Native 0.81.5 with React 19.1.0
- Core dependencies (expo-sqlite, react-navigation, react-native-svg, async-storage)
- Metro bundler configuration
- Project structure with src/ directory layout

[0.15.1]: https://github.com/BenedictGlatz/fit-fuel-mobile/compare/v0.15.0...v0.15.1
[0.15.0]: https://github.com/BenedictGlatz/fit-fuel-mobile/compare/v0.14.1...v0.15.0
[0.14.1]: https://github.com/BenedictGlatz/fit-fuel-mobile/compare/v0.14.0...v0.14.1
[0.14.0]: https://github.com/BenedictGlatz/fit-fuel-mobile/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/BenedictGlatz/fit-fuel-mobile/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/BenedictGlatz/fit-fuel-mobile/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/BenedictGlatz/fit-fuel-mobile/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/BenedictGlatz/fit-fuel-mobile/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/BenedictGlatz/fit-fuel-mobile/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/BenedictGlatz/fit-fuel-mobile/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/BenedictGlatz/fit-fuel-mobile/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/BenedictGlatz/fit-fuel-mobile/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/BenedictGlatz/fit-fuel-mobile/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/BenedictGlatz/fit-fuel-mobile/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/BenedictGlatz/fit-fuel-mobile/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/BenedictGlatz/fit-fuel-mobile/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/BenedictGlatz/fit-fuel-mobile/compare/v0.0.1...v0.1.0
[0.0.1]: https://github.com/BenedictGlatz/fit-fuel-mobile/releases/tag/v0.0.1
