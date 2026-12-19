# App map

Where each thing you see in the app is drawn. Find the screen or the part by what it looks like, then open the file and jump to the name. Paths start at `mobile/src/`. A name in *italics* is a function inside the file, not exported.

To find a piece of text, search for it: every string the user sees is written in the component that shows it.

## Screens

| Route | Screen | File |
|---|---|---|
| `/` | Dashboard | `app/(tabs)/index.tsx` |
| `/day` | Day | `app/(tabs)/day.tsx` |
| `/settings` | Settings | `app/(tabs)/settings.tsx` |
| `/calories-trend` | Calories trend | `app/calories-trend.tsx` |
| `/micros` | Micros | `app/micros.tsx` |
| `/caffeine` | Caffeine | `app/caffeine.tsx` |
| `/body-weight` | Body weight | `app/body-weight.tsx` |
| `/saved-meals` | Saved meals | `app/saved-meals.tsx` |
| `/scan` | Scan a barcode, Photo of the label | `app/scan.tsx` |
| `/meal-photo` | Photo of your meal | `app/meal-photo.tsx` |

- The stack, the fonts and the slide-up camera screens: `app/_layout.tsx`.
- The three places in the pill and the sideways swipe: `app/(tabs)/_layout.tsx`.

## Getting around

| On screen | File | Name |
|---|---|---|
| Floating pill with Dashboard, Day, Settings | `components/nav-bar.tsx` | `TabPill`, *`PillTab`* |
| Tap the open place again to go back to today | `components/nav-bar.tsx` | `useTabReselect` |
| Green `Done` pill while changing the Dashboard | `components/nav-bar.tsx` | `DoneBar` |
| Back arrow on a detail screen | `components/nav-bar.tsx` | `BackButton` |
| Hiding the pill and stopping the swipe while a sheet is open | `components/tab-cover.tsx` | `TabCoverProvider`, `useCoverTabs` |
| Every bottom sheet: grab bar, swipe down, dim area, back button | `components/sheet.tsx` | `Sheet`, `SheetHeader` |
| Loading line and error with `Try again` | `components/screen-state.tsx` | `LoadingState`, `ErrorState` |

## Dashboard

`app/(tabs)/index.tsx` holds the title row (*`Title`*: "Dashboard", the burger's bubble, the change button) and opens the sheets.

| On screen | File | Name |
|---|---|---|
| The modules, change mode, drag, red minus, `Add a module` card, empty bowl | `components/dashboard-modules.tsx` | `DashboardModules`, *`Module`*, *`Lifted`*, *`Grip`*, *`RemoveBadge`*, *`AddModuleCard`*, *`EmptyBowl`* |
| Which modules exist, their names and order, saved on the device | `helpers/dashboard-layout.ts`, `helpers/use-dashboard-layout.ts` | `MODULES`, `useDashboardLayout` |
| "Add a module" sheet | `components/add-module-sheet.tsx` | `AddModuleSheet`, *`Preview`* |
| "This week": bars, kcal/protein/carbs/fat chips, week swipe | `components/dashboard-week.tsx` | `DashboardWeek`, *`WeekBars`*, *`Column`*, *`Chip`* |
| Goal strip under the bars | `components/goal-card.tsx` | `GoalStrip` |
| Calories trend tile | `components/dashboard-tiles.tsx`, `components/calories-trend-tile.tsx` | `TrendSlot`, `CaloriesTrendTile` |
| Days within goal tile, the seven rings | `components/dashboard-tiles.tsx` | `WithinTile`, *`Ring`* |
| Micros tile | `components/micros-tile.tsx` | `MicrosTile` |
| Body weight tile | `components/weight-tile.tsx` | `WeightTile` |
| Caffeine tile | `components/caffeine-tile.tsx` | `CaffeineTile` |
| Green "Your week check is ready" card and its two-step sheet | `components/week-check.tsx` | `WeekCheckCard`, `WeekCheckSheet`, *`DayList`* |
| What the burger says on the Dashboard | `helpers/dashboard.ts` | `burgerLine` |
| Bar heights, rings, days within goal | `helpers/dashboard.ts` | `chartBars`, `goalRing`, `daysWithinGoal` |

## Day

`app/(tabs)/day.tsx` puts the parts together: what the burger says, sending the typed meal to the AI, and opening the sheets and camera screens.

| On screen | File | Name |
|---|---|---|
| Week strip with day rings, `Today` chip, week swipe | `components/week-strip.tsx` | `WeekStrip`, *`WeekRings`*, *`Ring`*, *`TodayChip`* |
| Paging between weeks (also used by "This week" on the Dashboard) | `components/week-pager.tsx`, `helpers/week-pages.ts` | `WeekPager` |
| Goal card: kcal left or eaten, Left/Eaten switch, per-macro columns, over pill | `components/goal-card.tsx` | `GoalCard`, *`KcalFigure`*, *`ShowingSwitch`*, *`MacroColumn`* |
| A meal note in the list | `components/day.tsx` | `MealNote` |
| The note while the AI counts ("Chewing…") | `components/day.tsx` | `PendingNote` |
| `Add a meal by hand` | `components/day.tsx` | `AddByHand` |
| The box at the bottom: text field, clock, saved meals, photo, scan/`Count it` | `components/day.tsx` | `Composer`, *`ClockButton`*, *`TimeChip`*, *`SavedMealsButton`*, *`PhotoButton`* |
| Time picker for the next meal | `components/meal-time-picker.tsx` | `MealTimePicker`, *`MealTimeSheet`* |
| Quick saved-meals list above the box | `components/quick-saved-meals.tsx` | `QuickSavedMeals`, `QuickSavedMealsScrim`, *`QuickRow`*, *`NoRegulars`* |
| Empty bowl on an empty day | `components/bowl.tsx` | `Bowl` |
| Keyboard pushing the box up | `components/keyboard-avoiding-screen.tsx` | `KeyboardAvoidingScreen` |

## Meals and items

| On screen | File | Name |
|---|---|---|
| "New meal" sheet (typed, by hand, from a photo) | `components/new-meal-sheet.tsx` | `NewMealSheet` |
| Photo, note field and counting skeleton in "New meal" | `components/meal-photo-parts.tsx` | `NoteField`, `CountingPlaceholder` |
| "Meal" sheet: open a logged meal, keep it as a saved meal, delete it | `components/meal-sheet.tsx` | `MealSheet`, *`KeepCard`* |
| "New item" / "Edit item" sheet | `components/item-sheet.tsx` | `ItemSheet` |
| `More nutrients`: the 12 micronutrient cells | `components/more-nutrients.tsx` | `MoreNutrients`, *`Cell`*, *`Disclosure`* |
| Which micronutrients exist and their units | `helpers/micronutrients.ts` | `MICRONUTRIENTS` |
| Portion: Half, One, One and a half, Two, Less/More | `components/portion-row.tsx` | `PortionRow`, `PortionChip` |
| "Eaten" day and time row | `components/eaten-at-row.tsx` | `EatenAtRow` |
| Item card, nutrition card with the macro ring | `components/cards.tsx` | `ItemCard`, `NutritionCard`, *`TotalsRing`* |
| Swipe right to remove, left to change | `components/swipe-to-remove.tsx` | `SwipeToRemove` |

## Saved meals

| On screen | File | Name |
|---|---|---|
| Saved meals screen, its intro and the `Add` button | `app/saved-meals.tsx` | `SavedMealsScreen` |
| A saved-meal card and the empty state | `components/saved-meals.tsx` | `SavedMealCard`, `NoSavedMeals`, *`SavedMealRow`* |
| Lunchbox drawing | `components/lunchbox.tsx` | `Lunchbox` |
| "Saved meal" sheet: rename, change items, delete | `components/saved-meal-sheet.tsx` | `SavedMealSheet` |
| "New saved meal" sheet | `components/new-saved-meal-sheet.tsx` | `NewSavedMealSheet` |

## Camera

| On screen | File | Name |
|---|---|---|
| Scan flow: aiming, looking up, unknown, label photo, typed barcode | `app/scan.tsx` | `ScanScreen` |
| Meal photo flow | `app/meal-photo.tsx` | `MealPhotoScreen` |
| Top bar, `Close` and torch buttons, frame, tray, bubble, shutter | `components/camera-parts.tsx` | `CameraTopBar`, `GlassButton`, `ScanFrame`, `CameraTray`, `TrayAction`, `CameraBubble`, `Shutter` |
| "Unknown product" sheet (photo of the label or type it in) | `components/camera-parts.tsx` | `UnknownSheet` |
| Product sheet: per 100 g numbers, amount, log button | `components/product-sheet.tsx` | `ProductSheet`, *`Per100Cell`*, *`UnitSwitch`*, *`QuickChoice`*, *`LogButton`* |
| Which day and time a camera screen logs to | `helpers/eaten-at.ts` | `logParams`, `logDayFrom`, `logTimeFrom`, `eatenAtFor` |

## Detail screens

| On screen | File | Name |
|---|---|---|
| Calories trend: range switch, header, stats, `Set a goal` | `components/calories-trend-parts.tsx` | `RangeSwitch`, `TrendHeader`, `EmptyTrendHeader`, `TrendStats` |
| Calories trend chart, picked-day bubble, empty chart | `components/calories-trend-chart.tsx` | `TrendChartView`, `GhostChartView`, *`Bubble`* |
| Trend numbers, ranges and what the burger says there | `helpers/calories-trend.ts` | `trendDays`, `trendSummary`, `trendBurgerLine` |
| Micros: day picker and list | `components/micros-week.tsx` | `MicrosDayPicker`, `MicrosList` |
| Caffeine: curve card and list of drinks | `components/caffeine-day.tsx`, `components/caffeine-chart.tsx` | `CaffeineCard`, `CaffeineList`, `CaffeineChartView` |
| Caffeine curve maths and bedtime line | `helpers/caffeine.ts` | `caffeineChart`, `caffeineRows` |
| Cup drawing | `components/cup.tsx` | `Cup` |
| Body weight: today card and earlier days | `app/body-weight.tsx` | *`TodayCard`*, *`DayList`* |
| Body weight chart and its ranges | `components/weight-chart.tsx`, `helpers/body-weight.ts` | `WeightChartCard`, `weightChart` |
| "Body weight" sheet | `components/weight-sheet.tsx` | `WeightSheet` |

## Settings

`app/(tabs)/settings.tsx` holds the groups, what the burger says, and opens the sheets.

| On screen | File | Name |
|---|---|---|
| Groups and rows: Daily goal, Coach, Bedtime, Back-up | `components/settings.tsx` | `SettingsGroup`, `GoalRow`, `CoachRow`, `BedtimeRow`, `ComingLaterRow` |
| "Daily goal" sheet | `components/goal-sheet.tsx` | `GoalSheet` |
| "Bedtime" sheet | `components/bedtime-sheet.tsx` | `BedtimeSheet` |
| Coach setup, step by step | `components/coach-setup-sheet.tsx` | `CoachSetupSheet` |
| The coach's questions (sex, birth date, height, weight, activity, aim, pace, protein, style) | `components/coach-questions.tsx` | `SexQuestion` … `StyleQuestion` |
| Coach building blocks: progress, radios, wheels, pace slider, burn and goal cards | `components/coach-parts.tsx` | `Progress`, `ChoiceList`, `WheelCard`, `PaceSlider`, `BurnCard`, `NewGoalCard`, `CompareCard` |
| "Here's your goal" and the new-goal card after a change | `components/coach-proposal.tsx` | `FirstProposal`, `ChangedProposalCard` |
| Coach sheet once set up: answers, change one, turn off | `components/coach-sheet.tsx` | `CoachSheet`, *`AnswerRows`*, *`AnswerSheet`* |
| Coach labels and limits (activity names, pace, height) | `helpers/coach.ts` | `ACTIVITY_LEVELS`, `PACE_LIMITS`, `HEIGHT_LIMITS` |

## Shared parts

| On screen | File | Name |
|---|---|---|
| The burger, and the burger with a speech bubble | `components/burger.tsx` | `Burger`, `BurgerSays` |
| Title and text at the top of a sheet | `components/burger.tsx` | `SheetIntro` |
| Buttons: pill, text, soft pill, round X, press-to-shrink | `components/buttons.tsx` | `PillButton`, `TextButton`, `SoftPill`, `CloseButton`, `PressableScale` |
| Big green and quiet buttons in sheets | `components/coach-parts.tsx` | `GoButton`, `QuietButton` |
| Cards, section labels, macro capsules, over pill, error text | `components/cards.tsx` | `Card`, `SectionLabel`, `MacroCapsule`, `OverPill`, `ErrorText` |
| Icons and the kcal mark | `components/icon.tsx` | `Icon`, `KcalMark` |
| Colours, fonts, spacing, sizes, shadows, motion | `theme/index.ts` | `colors`, `type`, `spacing`, `sizes`, `shadows`, `motion` |
| Dates, kcal, grams and portions as text | `helpers/format.ts` | `formatCalories`, `formatLongDay`, `formatPortion` |
| Macro shares of a ring | `helpers/macro-split.ts` | `macroSplit` |
| Loading data into a screen | `helpers/use-loader.ts` | `useLoader` |
