# Calorie-counting app – Analysis

You type what you ate, an AI estimates the calories and macros, and the micronutrients where it knows them, and the app keeps the meal and shows the totals per day. A scanned barcode logs a packaged product by the amount you ate, a daily goal gives those totals something to aim at, a saved meal can be logged again without the AI, a week overview shows seven days at once, a calories trend shows the last weeks and months, a caffeine curve shows hour by hour how much caffeine is still in you, and a body weight logged once a day gets a trend line that smooths out its ups and downs. One app for iOS and Android, with all data on the device.

## 1. Subdomains

| Subdomain            | Type    | Rationale                                                                 |
|----------------------|---------|---------------------------------------------------------------------------|
| Meal logging         | Core    | The purpose of the app: the diary of what you ate, the totals per day, the daily goal they are held against, the meals saved to log again, the products scanned before, the caffeine curve worked out from the diary and the body weight logged once a day. |
| Nutrition estimation | Generic | The AI that turns a typed description into calories, macros and the micronutrients it knows, and reads the nutrition table from a photo of a label, used as it is. |
| Product lookup       | Generic | Open Food Facts, a free online database that gives the name and the values per 100 g of a product by its barcode, used as it is. |

## 2. Bounded contexts

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 400}}}%%
flowchart LR
    subgraph ML["Meal logging"]
        M["Meal, MealItem, Nutrition, Micronutrients<br/>GoalPeriod, SavedMeal, ItemDraft, Product<br/>CaffeineCurve, CaffeineDose, SleepSchedule<br/>WeightEntry, WeightTrend<br/>MealId, MealItemId, SavedMealId, Barcode"]
    end
    subgraph NE["Nutrition estimation"]
        N["External AI"]
    end
    subgraph PL["Product lookup"]
        P["Open Food Facts"]
    end
    M -- "typed description<br/>or label photo" --> N
    N -- "estimated items<br/>or label values" --> M
    M -- "barcode" --> P
    P -- "product" --> M
```

One bounded context per subdomain. Meal logging is the app and the only part we build. Nutrition estimation is the AI, outside the app. Product lookup is Open Food Facts, outside the app too.

The daily goal and the saved meals live in Meal logging too. They speak the same language of calories and macros, so a context of their own would only add an integration between two contexts.

The caffeine curve and the bedtime live in Meal logging as well. The curve is worked out from the meals, and the bedtime is only there to be drawn on it.

The products scanned before live in Meal logging too, for the same reason as the saved meals: they speak the language of calories and macros. The app looks for a barcode among them first, and only asks Product lookup when it does not know it.

The body weight lives in Meal logging as well. It does not speak of calories, but a context of its own would hold a single aggregate, and if the weight is ever held against the calories, the two are already together.

## 3. Tactical design: Meal logging

```mermaid
classDiagram
    class Meal {
        <<AggregateRoot>>
        eatenAt
        addItem(name, nutrition, portion)
        changeItem(itemId, name, nutrition, portion)
        removeItem(itemId)
        changeEatenAt(eatenAt)
        total()
    }
    class MealItem {
        <<Entity>>
        name
        portion
        total()
    }
    class GoalPeriod {
        <<AggregateRoot>>
        startsOn
        changeTarget(target, today)
        removeTarget(today)
    }
    class SavedMeal {
        <<AggregateRoot>>
        name
        rename(name)
        changeItems(items)
    }
    class SleepSchedule {
        <<AggregateRoot>>
        bedtime
        changeBedtime(bedtime)
        removeBedtime()
    }
    class Product {
        <<AggregateRoot>>
        name
        unit
        servingSize
        change(name, per100, unit, servingSize)
        draftFor(amount)
    }
    class WeightEntry {
        <<AggregateRoot>>
        day
        weight
        changeWeight(weight, today)
    }
    class WeightTrend {
        <<ValueObject>>
        trendOn(day)
    }
    class ItemDraft {
        <<ValueObject>>
        name
        portion
        total()
    }
    class Nutrition {
        <<ValueObject>>
        calories
        protein
        carbs
        fat
        micros
    }
    class CaffeineCurve {
        <<ValueObject>>
        levelAt(moment)
    }
    class CaffeineDose {
        <<ValueObject>>
        takenAt
        amount
    }
    class MealId {
        <<ValueObject>>
    }
    class MealItemId {
        <<ValueObject>>
    }
    class SavedMealId {
        <<ValueObject>>
    }
    class Barcode {
        <<ValueObject>>
    }
    class Unit {
        <<enumeration>>
        GRAM
        MILLILITRE
    }
    class Micronutrients {
        <<ValueObject>>
        caffeine
        fibre
        sugar
        salt
        vitaminC
        vitaminD
        vitaminB12
        calcium
        iron
        magnesium
        potassium
        zinc
    }
    Meal --> MealId : identity
    Meal "1" *-- "1..*" MealItem : items
    Meal --> Nutrition : derived total
    MealItem --> MealItemId : identity
    MealItem --> Nutrition
    GoalPeriod --> "0..1" Nutrition : target
    SavedMeal --> SavedMealId : identity
    SavedMeal "1" *-- "1..*" ItemDraft : items
    ItemDraft --> Nutrition
    Nutrition --> Micronutrients
    CaffeineCurve "1" *-- "0..*" CaffeineDose : doses
    Product --> Barcode : identity
    Product --> Nutrition : per100
    Product --> Unit
    Product ..> ItemDraft : makes
    WeightTrend "1" o-- "0..*" WeightEntry : entries
```

| Building block | Elements                                                        |
|----------------|-----------------------------------------------------------------|
| Aggregate root | `Meal` (owns its items), `GoalPeriod`, `SavedMeal` (owns its items), `SleepSchedule`, `Product`, `WeightEntry` |
| Entity         | `MealItem`, with a `MealItemId` that is unique within its `Meal` |
| Value object   | `MealId`, `MealItemId`, `SavedMealId`, `Nutrition` (calories, protein, carbs, fat and its `Micronutrients`), `Micronutrients` (twelve amounts that can each be empty), `ItemDraft` (a name, its `Nutrition` and a portion), `CaffeineDose` (a moment and an amount of caffeine), `CaffeineCurve` (the doses around a day, with the level at any moment), `Barcode` (8 to 14 digits, the identity of a `Product`), `Unit` (an enumeration: `GRAM` or `MILLILITRE`), `WeightTrend` (the weight entries, with the trend on any day) |
| Domain event   | None: no other context needs to know when a meal, a goal, a saved meal, the bedtime, a product or a weight changes |

There are six aggregates because there are six things that change on their own. No rule needs a meal, a goal, a saved meal, the bedtime, a product and a weight entry to be right in the same transaction, so each one is loaded and saved alone. They do not refer to each other.

### Meal

Invariants on `Meal`:

1. A meal has at least one item. To remove everything, delete the meal.
2. An item's name is not empty.
3. Calories, protein, carbs and fat are never negative. Zero is allowed.
4. An item's portion is above 0.
5. The total of a meal is the sum of its items, each counted as its numbers times its portion. It is calculated, never stored.
6. A micronutrient is either empty or a number that is never negative. Empty means not known; zero means the food has none of it.

A meal logged through the AI and a meal logged by hand are the same `Meal`; only the way the items are filled in differs. Items can be added, changed and removed both before the meal is saved and afterwards. The typed description is not kept: it becomes items, and each item has its own name. `eatenAt` is filled in as now, or as the current time on the day shown when that is not today, and can be changed to another moment, earlier or later. A later moment is allowed so that a meal that is still coming can be logged ahead; it counts in the total of its day from the moment it is logged.

The name and the numbers of an item describe a whole portion, as the AI guessed it or as it was typed. The `portion` of the item says how much of that was eaten: 1 is all of it, 0.5 is half, 1.5 is one and a half. A new item has portion 1. Changing the portion never rewrites the name or the numbers, so going back to 1 gives the first guess again, exactly. Zero is not a portion: an item that was not eaten is removed. There is no upper limit.

What an item counts for is its numbers times its portion: its `total()`. Calories stay whole kcal, so they are rounded per item: half of 515 kcal counts as 258. That way the items on screen add up to the total of the meal. Protein, carbs and fat keep their decimals.

Next to the four numbers an item can carry micronutrients: caffeine, fibre, sugar, salt, vitamin C, vitamin D, vitamin B12, calcium, iron, magnesium, potassium and zinc. They sit in `Micronutrients`, a value object inside `Nutrition`, so every action and every total that carries a `Nutrition` carries them along. Each one is filled in only when it is known: one medium apple has known amounts, a stew at a friend's house does not. Empty is not zero. Zero says the food has none of it; empty says we do not know. A known micronutrient counts as its amount times the portion, like the other numbers, and an empty one stays empty. In the total of a meal or a day, each micronutrient is the sum of the amounts that are known, and it is empty when no item knows it. So such a total only counts what is known and can be lower than what was really eaten.

### GoalPeriod

A `GoalPeriod` says what the daily goal is from its start day onwards: a target, or no goal. It lasts until the next period starts. The goal of a day is the target of the last period that starts on or before that day. A day before the first period has no goal, so the goal is optional.

Invariants on `GoalPeriod`:

1. Its start day is its identity: only one period can start on a day.
2. Only the period that starts today can be changed. Earlier periods never change.
3. A target has more than 0 kcal, and more than 0 g of protein, of carbs and of fat.
4. "Kcal left" is the goal minus the total of the day. It is calculated, never stored.
5. A target has no micronutrients: all twelve are empty.

- The target is a `Nutrition`: one number each for calories, protein, carbs and fat, and no micronutrients.
- Setting or changing the goal makes the period that starts today, or changes its target when that period exists already. So a goal counts from today, and of two changes on one day only the last one is kept.
- Removing the goal gives the period that starts today no target. A period without a target means: no goal from this day.
- Earlier days keep the goal they had, because their period is never touched.
- A period has no end date. With a start and an end date, changing the goal would end one period and start another, which writes two aggregates in one transaction. Now every action writes one period.
- Each period is an aggregate of its own, not a line in one big goal aggregate. That list would grow forever, and one period needs no other period to check its rules.
- Nothing stops a day from going over its goal. The goal is only shown next to the total.

### SavedMeal

A `SavedMeal` is a favourite: a name and one or more items. It is made from a meal that was logged, or from scratch.

Invariants on `SavedMeal`:

1. The name is not empty.
2. It has at least one item.
3. It holds no reference to a `Meal`. One made from a logged meal is a copy.

- The items are `ItemDraft`s, the same value object the AI estimate returns: a name, its `Nutrition` and a portion. We never follow one saved item through time, so it needs no identity. Editing the items replaces the list (`changeItems`).
- An item of a saved meal follows the same rules as an item of a meal: its name is not empty, its numbers are never negative, a micronutrient is empty or never negative, and its portion is above 0.
- Saving a meal copies the name, the nutrition with its micronutrients and the portion of each of its items, so half a plate stays half a plate. After that the two do not know each other: changing or deleting one never touches the other.
- A saved meal made from scratch gets its name and its items typed in. No meal is logged for it, and it follows the same invariants.
- Logging a saved meal is not a new action. Its items become a normal `Meal` at once, without a check: you chose them yourself, so there is nothing to verify.

### SleepSchedule

A `SleepSchedule` holds the bedtime: a time of day such as 23:00, the same for every day. It is optional.

Invariants on `SleepSchedule`:

1. There is one sleep schedule. It has no id, because there is no second one to tell it apart from.
2. The bedtime is either empty or a time of day, from 00:00 up to and including 23:59.

- The bedtime is only there to mark a moment on the caffeine curve. No rule of a meal, a goal or a saved meal looks at it.
- A change counts for every day, earlier days included. There is no history of bedtimes, unlike the goal: nothing is held against the bedtime of an earlier day.
- Removing the bedtime leaves the schedule without one. The caffeine curve is then shown without a bedtime.

### Product

A `Product` is a packaged food or drink that was scanned and used: its name and its values per 100 g or per 100 ml, as the package gives them. It is kept on the device, so the next scan of the same barcode finds it without asking Open Food Facts.

Invariants on `Product`:

1. Its barcode is its identity: there is one product per barcode. Saving a product whose barcode is known already replaces it.
2. A barcode is digits only, 8 to 14 of them.
3. The name is not empty.
4. The values per 100 follow the rules of `Nutrition`: calories, protein, carbs and fat are never negative, and a micronutrient is either empty or a number that is never negative.
5. The serving size is either empty or above 0.
6. The amount given to `draftFor` is above 0.

- `per100` is a `Nutrition` for 100 g or for 100 ml, as `unit` says: a drink is labelled per 100 ml, a food per 100 g. Its micronutrients follow the same rule as those of an item: empty when not known, which is not zero.
- The serving size is the serving the package names, in the product's unit: 250 for a carton of 250 ml. It is only the amount a screen starts on; no rule and no total uses it.
- `draftFor(amount)` makes the item for the amount eaten. It returns an `ItemDraft` whose name is the product's name plus the amount and the unit ("Soy drink, 250 ml"), whose `Nutrition` is `per100` times the amount / 100, and whose portion is 1. Calories are rounded to a whole kcal. A known micronutrient is multiplied too; an empty one stays empty.
- The item keeps only those numbers. It holds no reference to its `Product`, as a saved meal holds none to a meal: changing the product later never changes a meal that was logged with it. That is why `Meal`, `MealItem`, `SavedMeal` and `ItemDraft` do not change.
- A product comes from Open Food Facts, or from a photo of its label when Open Food Facts does not know it. Either way it is checked on the screen and only stored when you confirm it.
- A wrong product is corrected with `change`, never deleted.

### WeightEntry

A `WeightEntry` is the body weight of one day: the day and the weight in kg. It is logged once a day and is optional: a day can go without one.

Invariants on `WeightEntry`:

1. Its day is its identity: there is one weight entry per day.
2. Only the entry of today can be made or changed. An entry of an earlier day never changes, and a day in the future has none.
3. The weight is above 0. There is no upper limit.
4. The weight is kept in kg with one decimal: 78.14 is kept as 78.1.

- Logging the weight makes the entry of today, or changes its weight when today has one already. So of two weights on one day only the last one is kept.
- An entry is never removed. A wrong weight is corrected the same day with `changeWeight`.
- A day that was skipped stays without an entry. It cannot be filled in afterwards.
- Each entry is an aggregate of its own, not a line in one big weight log, for the same reasons as a `GoalPeriod`: that list would grow forever, and one entry needs no other entry to check its rules.

### Caffeine curve

The caffeine curve says how much caffeine is still in the body at any moment. It is worked out from the meals.

Rules of the caffeine curve:

1. A meal with known caffeine above 0 is one dose, at its `eatenAt`.
2. A dose counts in full from its moment and halves every 5 hours.
3. The level at a moment is the sum of what is left of every dose taken at or before it.
4. A meal without known caffeine counts as nothing.
5. The curve is calculated, never stored.

- A `CaffeineDose` is a moment and an amount of caffeine in mg, above 0. The amount is the caffeine in the total of its meal, so the portion of each item is counted.
- A `CaffeineCurve` holds the doses and answers `levelAt(moment)`. After 5 hours half of a dose is left and after 10 hours a quarter: 95 mg at 08:00 is 47.5 mg at 13:00.
- The 5 hours is the half-life of caffeine in an average healthy adult. It is one fixed number, not a setting. In real people it runs from about 1.5 to 9.5 hours, so the curve is an estimate and not a measurement.
- A dose counts in full from its moment. In the body the caffeine arrives over about half an hour; the curve leaves that out, so it is only off for that first stretch.
- A meal with a time in the future is a dose too, so a coffee that is logged ahead already shows in the curve.
- The part of the curve after now is a prediction: what is left if nothing more is taken.
- The curve only counts what is known, like the micronutrient totals, so it can be lower than what is really in the body.
- The curve does not know the bedtime. A screen asks the curve for the level at the bedtime.

### Weight trend

The weight trend is a smooth line through the weight entries. A body's weight goes up and down from day to day with water; the trend shows where it is heading.

Rules of the weight trend:

1. The trend starts on the day of the first weight entry: that day it equals the weight. Before that day there is no trend.
2. On every later day with an entry, the trend moves 10% of the way from where it was to the weight of that day.
3. On a day without an entry the trend stays where it was.
4. The trend is calculated, never stored.

- A `WeightTrend` holds the weight entries and answers `trendOn(day)`. With a trend of 78.4 and a weight of 78.0 the next day, the new trend is 78.4 plus 10% of -0.4, which is 78.36.
- The 10% is one fixed number, not a setting. With it, half of a lasting change in weight shows in the trend after about a week of daily entries.
- A gap does not count: the first entry after skipped days moves the trend by 10%, however long the gap was.
- The trend only reads the entries. It changes none of them.

### Queries

The total for a day is the sum of the meals with an `eatenAt` on that day. It is a query, not an aggregate: no rule covers a whole day.

The week overview is a query too: the total and the goal of each of the seven days, Monday to Sunday, of the week that holds the chosen day.

The days overview is the same for any stretch of days: the total and the goal of each day from a first day up to and including a last day. The calories trend reads it for the last weeks or months. The week overview is the days overview of one week.

The caffeine curve of a day is a query as well: the curve of the doses from two days before the day up to and including the day after it. Two days back is enough, because after 48 hours less than 0.2% of a dose is left.

The weight trend is a query as well: the trend of every weight entry there is. It needs them all, because the trend of a day builds on the trend of the day before.

## 4. Class diagram

```mermaid
classDiagram
    namespace Domain {
        class Meal {
            <<AggregateRoot>>
            id: MealId
            eatenAt: DateTime
            items: List~MealItem~
            addItem(name: String, nutrition: Nutrition, portion: decimal)
            changeItem(itemId: MealItemId, name: String, nutrition: Nutrition, portion: decimal)
            removeItem(itemId: MealItemId)
            changeEatenAt(eatenAt: DateTime)
            total() Nutrition
        }
        class MealItem {
            <<Entity>>
            id: MealItemId
            name: String
            nutrition: Nutrition
            portion: decimal
            total() Nutrition
        }
        class GoalPeriod {
            <<AggregateRoot>>
            startsOn: Date
            target: Nutrition [0..1]
            changeTarget(target: Nutrition, today: Date)
            removeTarget(today: Date)
        }
        class SavedMeal {
            <<AggregateRoot>>
            id: SavedMealId
            name: String
            items: List~ItemDraft~
            rename(name: String)
            changeItems(items: List~ItemDraft~)
        }
        class SleepSchedule {
            <<AggregateRoot>>
            bedtime: Time [0..1]
            changeBedtime(bedtime: Time)
            removeBedtime()
        }
        class Product {
            <<AggregateRoot>>
            barcode: Barcode
            name: String
            per100: Nutrition
            unit: Unit
            servingSize: decimal [0..1]
            change(name: String, per100: Nutrition, unit: Unit, servingSize: decimal)
            draftFor(amount: decimal) ItemDraft
        }
        class WeightEntry {
            <<AggregateRoot>>
            day: Date
            weight: decimal
            changeWeight(weight: decimal, today: Date)
        }
        class Nutrition {
            <<ValueObject>>
            calories: int
            protein: decimal
            carbs: decimal
            fat: decimal
            micros: Micronutrients
        }
        class ItemDraft {
            <<ValueObject>>
            name: String
            nutrition: Nutrition
            portion: decimal
            total() Nutrition
        }
        class DaySummary {
            <<ValueObject>>
            day: Date
            total: Nutrition
            goal: Nutrition [0..1]
        }
        class CaffeineCurve {
            <<ValueObject>>
            doses: List~CaffeineDose~
            levelAt(moment: DateTime) decimal
        }
        class CaffeineDose {
            <<ValueObject>>
            takenAt: DateTime
            amount: decimal
        }
        class WeightTrend {
            <<ValueObject>>
            entries: List~WeightEntry~
            trendOn(day: Date) decimal
        }
        class MealId {
            <<ValueObject>>
        }
        class MealItemId {
            <<ValueObject>>
        }
        class SavedMealId {
            <<ValueObject>>
        }
        class Barcode {
            <<ValueObject>>
        }
        class Unit {
            <<enumeration>>
            GRAM
            MILLILITRE
        }
        class MealRepository {
            <<interface>>
            save(meal: Meal)
            findById(id: MealId) Meal
            findByDay(day: Date) List~Meal~
            findByDays(from: Date, to: Date) List~Meal~
            delete(id: MealId)
        }
        class GoalPeriodRepository {
            <<interface>>
            save(period: GoalPeriod)
            findByDay(day: Date) GoalPeriod
            findAll() List~GoalPeriod~
        }
        class SavedMealRepository {
            <<interface>>
            save(savedMeal: SavedMeal)
            findById(id: SavedMealId) SavedMeal
            findAll() List~SavedMeal~
            delete(id: SavedMealId)
        }
        class SleepScheduleRepository {
            <<interface>>
            save(schedule: SleepSchedule)
            find() SleepSchedule
        }
        class ProductRepository {
            <<interface>>
            save(product: Product)
            findByBarcode(barcode: Barcode) Product
        }
        class WeightEntryRepository {
            <<interface>>
            save(entry: WeightEntry)
            findByDay(day: Date) WeightEntry
            findAll() List~WeightEntry~
        }
        class ProductLookup {
            <<interface>>
            find(barcode: Barcode) Product
        }
        class NutritionEstimator {
            <<interface>>
            estimate(description: String) List~ItemDraft~
            readLabel(barcode: Barcode, photo: Image) Product
        }
        class Micronutrients {
            <<ValueObject>>
            caffeine: decimal [0..1]
            fibre: decimal [0..1]
            sugar: decimal [0..1]
            salt: decimal [0..1]
            vitaminC: decimal [0..1]
            vitaminD: decimal [0..1]
            vitaminB12: decimal [0..1]
            calcium: decimal [0..1]
            iron: decimal [0..1]
            magnesium: decimal [0..1]
            potassium: decimal [0..1]
            zinc: decimal [0..1]
        }
    }
    namespace Application {
        class MealService {
            estimate(description) List~ItemDraft~
            logMeal(eatenAt, items) Meal
            addItem(mealId, name, nutrition, portion)
            changeItem(mealId, itemId, name, nutrition, portion)
            removeItem(mealId, itemId)
            changeEatenAt(mealId, eatenAt)
            deleteMeal(mealId)
            findMeal(mealId) Meal
            mealsOfDay(day) List~Meal~
            totalOfDay(day) Nutrition
            weekOverview(day) List~DaySummary~
            daysOverview(from, to) List~DaySummary~
            caffeineCurve(day) CaffeineCurve
        }
        class GoalService {
            setGoal(target)
            removeGoal()
            goalOfDay(day) Nutrition
        }
        class SavedMealService {
            saveMeal(mealId, name) SavedMeal
            createSavedMeal(name, items) SavedMeal
            rename(savedMealId, name)
            changeItems(savedMealId, items)
            deleteSavedMeal(savedMealId)
            findSavedMeal(savedMealId) SavedMeal
            savedMeals() List~SavedMeal~
        }
        class SleepService {
            setBedtime(bedtime)
            removeBedtime()
            bedtime() Time
        }
        class ProductService {
            findProduct(barcode) Product
            readLabel(barcode, photo) Product
            saveProduct(barcode, name, per100, unit, servingSize) Product
        }
        class WeightService {
            logWeight(weight)
            weightTrend() WeightTrend
        }
    }
    namespace Infrastructure {
        class LocalMealRepository
        class LocalGoalPeriodRepository
        class LocalSavedMealRepository
        class LocalSleepScheduleRepository
        class LocalProductRepository
        class LocalWeightEntryRepository
        class AiNutritionEstimator
        class OpenFoodFactsProductLookup
    }
    Meal --> MealId : identity
    Meal "1" *-- "1..*" MealItem : items
    MealItem --> MealItemId : identity
    MealItem --> Nutrition
    GoalPeriod --> "0..1" Nutrition : target
    SavedMeal --> SavedMealId : identity
    SavedMeal "1" *-- "1..*" ItemDraft : items
    ItemDraft --> Nutrition
    DaySummary --> Nutrition
    Nutrition --> Micronutrients
    CaffeineCurve "1" *-- "0..*" CaffeineDose : doses
    Product --> Barcode : identity
    Product --> Nutrition : per100
    Product --> Unit
    Product ..> ItemDraft : makes
    MealRepository ..> Meal : stores
    GoalPeriodRepository ..> GoalPeriod : stores
    SavedMealRepository ..> SavedMeal : stores
    SleepScheduleRepository ..> SleepSchedule : stores
    ProductRepository ..> Product : stores
    ProductLookup ..> Product : returns
    NutritionEstimator ..> ItemDraft : returns
    NutritionEstimator ..> Product : returns
    MealService --> MealRepository
    MealService --> NutritionEstimator
    MealService --> GoalPeriodRepository
    MealService ..> Meal
    MealService ..> DaySummary
    MealService ..> CaffeineCurve
    GoalService --> GoalPeriodRepository
    GoalService ..> GoalPeriod
    SavedMealService --> SavedMealRepository
    SavedMealService --> MealRepository
    SavedMealService ..> SavedMeal
    SleepService --> SleepScheduleRepository
    SleepService ..> SleepSchedule
    ProductService --> ProductRepository
    ProductService --> ProductLookup
    ProductService --> NutritionEstimator
    ProductService ..> Product
    LocalMealRepository ..|> MealRepository
    LocalGoalPeriodRepository ..|> GoalPeriodRepository
    LocalSavedMealRepository ..|> SavedMealRepository
    LocalSleepScheduleRepository ..|> SleepScheduleRepository
    LocalProductRepository ..|> ProductRepository
    AiNutritionEstimator ..|> NutritionEstimator
    OpenFoodFactsProductLookup ..|> ProductLookup
    WeightTrend "1" o-- "0..*" WeightEntry : entries
    WeightEntryRepository ..> WeightEntry : stores
    WeightService --> WeightEntryRepository
    WeightService ..> WeightEntry
    WeightService ..> WeightTrend
    LocalWeightEntryRepository ..|> WeightEntryRepository
```

| Layer          | Classes                                                                                   | Role                                                                                   |
|----------------|-------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------|
| Domain         | `Meal`, `MealItem`, `GoalPeriod`, `SavedMeal`, `SleepSchedule`, `Nutrition`, `Micronutrients`, `ItemDraft`, `DaySummary`, `CaffeineCurve`, `CaffeineDose`, `MealId`, `MealItemId`, `SavedMealId`, `Product`, `Barcode`, `Unit`, `WeightEntry`, `WeightTrend`, `MealRepository`, `GoalPeriodRepository`, `SavedMealRepository`, `SleepScheduleRepository`, `ProductRepository`, `WeightEntryRepository`, `ProductLookup`, `NutritionEstimator` | The model, its rules and the interfaces it needs from outside. |
| Application    | `MealService`, `GoalService`, `SavedMealService`, `SleepService`, `ProductService`, `WeightService` | One service per aggregate. Each carries out one action at a time: loads an aggregate, calls it, saves it. |
| Infrastructure | `LocalMealRepository`, `LocalGoalPeriodRepository`, `LocalSavedMealRepository`, `LocalSleepScheduleRepository`, `LocalProductRepository`, `LocalWeightEntryRepository`, `AiNutritionEstimator`, `OpenFoodFactsProductLookup` | The real work behind the interfaces: the database on the phone, the call to the AI and the call to Open Food Facts. |

- An `ItemDraft` is an item that is not in a meal yet: a name, its `Nutrition` and a portion. `estimate` returns a list of them for the typed description, each with portion 1; the manual form makes one; a `Product` makes one for the amount eaten (`draftFor`); a `SavedMeal` holds them. `logMeal` turns the checked drafts into a `Meal` with `MealItem`s.
- `AiNutritionEstimator` is the anti-corruption layer: it translates the AI's answer into `ItemDraft`s, or into a `Product` for a label, so nothing else in the app knows the AI's format.
- `estimate` fills in a micronutrient only when the description makes it known, such as a plain food in a clear amount. Otherwise it leaves it empty. An item typed by hand has all twelve empty until one is typed.
- The services list their parameters by name only; their types are the ones shown in the domain classes.
- `findMeal` returns one meal by its id, for the screen that opens a logged meal. It only reads: it calls `findById` on the repository and changes nothing. `findSavedMeal` does the same for a saved meal.
- Calories are a whole number of kcal. Protein, carbs and fat are grams with decimals. A portion is a decimal too: 0.5, 1, 1.5. Micronutrients are decimals as well: fibre, sugar and salt in grams, vitamin D and vitamin B12 in micrograms, the other seven in milligrams.
- `total()` on a `MealItem` and on an `ItemDraft` is what the item counts for: its `Nutrition` times its portion, with the calories rounded to a whole kcal. A known micronutrient is multiplied too; an empty one stays empty. `Meal.total()` is the sum of the `total()` of its items. In a sum, each micronutrient adds up the known amounts. A screen that shows drafts before they are saved, or the items of a saved meal, adds up the same `total()`.
- The portion travels with the name and the numbers: `addItem` and `changeItem` take all three, so one Save in the item sheet is one action. There is no separate action for the portion.
- There is one repository per aggregate root, and none for an entity or a value object.
- `[0..1]` means the value can be missing: a `GoalPeriod` without a target, a day without a goal, a micronutrient that is not known, a `SleepSchedule` without a bedtime, a `Product` without a serving size.
- `micros` on `Nutrition` is always there; only the twelve amounts inside it can be empty. A `Nutrition` of which no micronutrient is known has a `Micronutrients` with twelve empty amounts.
- `GoalPeriodRepository.findByDay` returns the period a day falls in: the last one that starts on or before it, or nothing when there is none.
- `setGoal` asks for the period of today. If that period starts today, it calls `changeTarget`; otherwise it makes a new period that starts today. `removeGoal` works the same way with `removeTarget`. Either way one period is saved. `goalOfDay` returns the target of the period the day falls in, or nothing.
- `saveMeal` reads a `Meal` through `MealRepository` and writes a new `SavedMeal`. Reading a second aggregate is allowed; only one is written.
- `createSavedMeal` writes a new `SavedMeal` from a name and a list of `ItemDraft`s. It reads no `Meal`.
- Logging a saved meal has no method of its own: the screen calls `logMeal` with its items and the time.
- `savedMeals` returns the saved meals sorted by name.
- A `DaySummary` is one day of an overview: the day, its total and its goal when it has one. It is calculated, never stored. `weekOverview` returns seven of them, Monday to Sunday, for the week that holds the given day. That is why `MealService` also reads the `GoalPeriodRepository`.
- `daysOverview` returns one `DaySummary` for each day from the first up to and including the last. It reads the meals of those days in one go (`findByDays`) and every goal period (`findAll`), and works out each day's total and goal from them.
- `findByDays` returns the meals with an `eatenAt` from the first day up to and including the last. `findAll` returns every goal period, sorted by start day.
- `caffeineCurve` returns the caffeine curve around a day. It reads the meals from two days before the day up to and including the day after it in one go (`findByDays`), makes a `CaffeineDose` of every meal with known caffeine above 0, and returns them as one `CaffeineCurve`.
- `levelAt` returns the mg of caffeine left at a moment: every dose taken at or before it, halved once for every 5 hours since. A dose taken after the moment does not count yet. A curve without doses is 0 everywhere.
- `Time` is a time of day without a date, such as 23:00. It is kept as the whole minutes after midnight, from 0 to 1439.
- `SleepScheduleRepository.find` returns the one sleep schedule. When no bedtime was ever saved, it returns a schedule without a bedtime, so it never returns nothing.
- `setBedtime` loads the schedule, calls `changeBedtime` and saves it. `removeBedtime` works the same way with `removeBedtime`. `bedtime` returns the bedtime, or nothing.
- The curve and the bedtime meet in the screen: it asks `caffeineCurve` for the curve and `bedtime` for the bedtime, and then asks the curve for the level at that moment.
- `Barcode` is the identity of a `Product`, as the start day is the identity of a `GoalPeriod`: a product has no id of its own.
- `Unit` says what the values of a product are given per: `GRAM` for 100 g, `MILLILITRE` for 100 ml. The serving size and the amount given to `draftFor` are in the same unit.
- `draftFor` returns the `ItemDraft` for an amount, as section 3 describes under Product: the name with the amount and the unit, `per100` times the amount / 100, and portion 1.
- `ProductRepository.findByBarcode` returns the stored product with that barcode, or nothing. `save` replaces a product with the same barcode. There is no `delete`: a wrong product is corrected, not removed.
- `ProductLookup.find` asks outside the app for a product by its barcode. It returns a product that is not stored yet, or nothing when the barcode is not known. `OpenFoodFactsProductLookup` implements it and is an anti-corruption layer like `AiNutritionEstimator`: it translates the answer of Open Food Facts into a `Product`, so nothing else in the app knows its format.
- `readLabel` on `NutritionEstimator` sends the photo of a label to the AI and returns a `Product` with the given barcode and the name and values the AI read from the nutrition table. That product is not stored yet. `Image` is the photo as the camera took it; it is never stored.
- `findProduct` looks on the device first (`findByBarcode`) and asks `ProductLookup` only when the device does not know the barcode. It saves nothing, and returns nothing when neither knows it. `readLabel` on `ProductService` passes the photo on to the `NutritionEstimator` and saves nothing either.
- `saveProduct` is called when you confirm the product on the screen. It makes the product, or calls `change` on the stored one, and saves it. So a product is only stored once it is used.
- Logging a scanned product has no method of its own, like logging a saved meal: the screen calls `saveProduct`, asks the product for `draftFor(amount)` and calls `logMeal` with that one draft and the time. Two aggregates are written, each saved alone.
- `WeightEntry` has no id of its own: its day is its identity, as the start day is the identity of a `GoalPeriod`. Its weight is a decimal, in kg with one decimal.
- `changeWeight` takes today's date and refuses when the entry is not today's, as `changeTarget` does for a `GoalPeriod`.
- `logWeight` asks for the entry of today (`findByDay`). If there is one, it calls `changeWeight`; otherwise it makes a new entry for today. Either way one entry is saved.
- `WeightEntryRepository.findByDay` returns the entry of that day, or nothing. `findAll` returns every entry, sorted by day. There is no `delete`: an entry is never removed.
- `weightTrend` reads every entry in one go (`findAll`) and returns them as one `WeightTrend`. A screen reads today's weight, the list of days and the line of weights from its entries, and asks it for the trend of each day it draws.
- `trendOn` returns the trend in kg on a day, or nothing for a day before the first entry. It is not rounded; a screen rounds it when it shows it.
- Dependencies point inwards: the domain knows nothing of the database, the AI or Open Food Facts. The screens are not in this diagram; they call the services.
- The arrangement of the Dashboard is a preference of the screen, not part of the model. It has no class and no table; the screen keeps it on the device.

## 5. Actors

| Actor  | Command                                         | Aggregate                                      | Event |
|--------|-------------------------------------------------|------------------------------------------------|-------|
| `User` | `estimate` (typed description)                  | - (only returns `ItemDraft`s, nothing is saved) | -     |
| `User` | `logMeal`                                       | `Meal`                                         | -     |
| `User` | `addItem`, `changeItem`, `removeItem`           | `Meal`                                         | -     |
| `User` | `changeEatenAt`                                 | `Meal`                                         | -     |
| `User` | `deleteMeal`                                    | `Meal`                                         | -     |
| `User` | `setGoal`, `removeGoal`                         | `GoalPeriod`                                   | -     |
| `User` | `saveMeal` (from a logged meal)                 | `SavedMeal`                                    | -     |
| `User` | `createSavedMeal` (from scratch)                | `SavedMeal`                                    | -     |
| `User` | `rename`, `changeItems`                         | `SavedMeal`                                    | -     |
| `User` | `deleteSavedMeal`                               | `SavedMeal`                                    | -     |
| `User` | Log a saved meal (`savedMeals`, then `logMeal`) | `Meal`                                         | -     |
| `User` | Scan a barcode (`findProduct`)                  | - (only reads)                                 | -     |
| `User` | `readLabel` (photo of a label)                  | - (only returns a `Product`, nothing is saved) | -     |
| `User` | Log a scanned product (`saveProduct`, then `logMeal`) | `Product`, then `Meal`                   | -     |
| `User` | `setBedtime`, `removeBedtime`                   | `SleepSchedule`                                | -     |
| `User` | `logWeight`                                     | `WeightEntry`                                  | -     |
| `User` | View the daily log (`mealsOfDay`, `totalOfDay`, `goalOfDay`) | - (only reads)                    | -     |
| `User` | View the week (`weekOverview`)                  | - (only reads)                                 | -     |
| `User` | View the calories trend (`daysOverview`)        | - (only reads)                                 | -     |
| `User` | View the caffeine curve (`caffeineCurve`, `bedtime`) | - (only reads)                            | -     |
| `User` | View the body weight (`weightTrend`)            | - (only reads)                                 | -     |
| `User` | Open a logged meal (`findMeal`)                 | - (only reads)                                 | -     |

There is one actor, the `User`, and no roles: nobody else uses the app. The AI is not an actor: it never starts anything, it only answers when the app asks. Open Food Facts is not an actor either, for the same reason.

## 6. Database (ERD)

```mermaid
erDiagram
    MEAL ||--|{ MEAL_ITEM : contains
    SAVED_MEAL ||--|{ SAVED_MEAL_ITEM : contains
    MEAL {
        uuid id PK
        datetime eaten_at
    }
    MEAL_ITEM {
        uuid id PK
        uuid meal_id FK
        string name
        int calories
        decimal protein
        decimal carbs
        decimal fat
        decimal caffeine "empty when not known"
        decimal fibre "empty when not known"
        decimal sugar "empty when not known"
        decimal salt "empty when not known"
        decimal vitamin_c "empty when not known"
        decimal vitamin_d "empty when not known"
        decimal vitamin_b12 "empty when not known"
        decimal calcium "empty when not known"
        decimal iron "empty when not known"
        decimal magnesium "empty when not known"
        decimal potassium "empty when not known"
        decimal zinc "empty when not known"
        decimal portion
    }
    GOAL_PERIOD {
        date starts_on PK
        int calories "empty when there is no goal"
        decimal protein "empty when there is no goal"
        decimal carbs "empty when there is no goal"
        decimal fat "empty when there is no goal"
    }
    SAVED_MEAL {
        uuid id PK
        string name
    }
    SAVED_MEAL_ITEM {
        uuid saved_meal_id PK, FK
        int position PK
        string name
        int calories
        decimal protein
        decimal carbs
        decimal fat
        decimal caffeine "empty when not known"
        decimal fibre "empty when not known"
        decimal sugar "empty when not known"
        decimal salt "empty when not known"
        decimal vitamin_c "empty when not known"
        decimal vitamin_d "empty when not known"
        decimal vitamin_b12 "empty when not known"
        decimal calcium "empty when not known"
        decimal iron "empty when not known"
        decimal magnesium "empty when not known"
        decimal potassium "empty when not known"
        decimal zinc "empty when not known"
        decimal portion
    }
    SLEEP_SCHEDULE {
        int id PK "always 1"
        time bedtime "empty when not set"
    }
    PRODUCT {
        string barcode PK
        string name
        string unit "GRAM or MILLILITRE"
        decimal serving_size "empty when not known"
        int calories "per 100 g or 100 ml"
        decimal protein "per 100 g or 100 ml"
        decimal carbs "per 100 g or 100 ml"
        decimal fat "per 100 g or 100 ml"
        decimal caffeine "empty when not known"
        decimal fibre "empty when not known"
        decimal sugar "empty when not known"
        decimal salt "empty when not known"
        decimal vitamin_c "empty when not known"
        decimal vitamin_d "empty when not known"
        decimal vitamin_b12 "empty when not known"
        decimal calcium "empty when not known"
        decimal iron "empty when not known"
        decimal magnesium "empty when not known"
        decimal potassium "empty when not known"
        decimal zinc "empty when not known"
    }
    WEIGHT_ENTRY {
        date day PK
        decimal weight "in kg"
    }
```

| Class        | In the database                                                        |
|--------------|------------------------------------------------------------------------|
| `Meal`       | Table `MEAL`; `MealId` is the primary key `id`                         |
| `MealItem`   | Table `MEAL_ITEM`; `MealItemId` is the primary key `id`, `meal_id` points to its `Meal` |
| `GoalPeriod` | Table `GOAL_PERIOD`; the start day is the primary key `starts_on`      |
| `SavedMeal`  | Table `SAVED_MEAL`; `SavedMealId` is the primary key `id`              |
| `Product`    | Table `PRODUCT`; `Barcode` is the primary key `barcode`, and `Unit` is the column `unit` |
| `Nutrition`  | No table: the columns `calories`, `protein`, `carbs` and `fat` of `MEAL_ITEM`, `GOAL_PERIOD`, `SAVED_MEAL_ITEM` and `PRODUCT` |
| `Micronutrients` | No table: the twelve columns from `caffeine` to `zinc` of `MEAL_ITEM`, `SAVED_MEAL_ITEM` and `PRODUCT`. `GOAL_PERIOD` has none, because a target has no micronutrients |
| `ItemDraft`  | In a `SavedMeal`: a row of `SAVED_MEAL_ITEM`. The drafts of an estimate or of a scanned product are not stored |
| `SleepSchedule` | Table `SLEEP_SCHEDULE`, with at most one row                        |
| `WeightEntry` | Table `WEIGHT_ENTRY`; the day is the primary key `day`                |
| `DaySummary` | Not stored                                                             |
| `CaffeineDose`, `CaffeineCurve` | Not stored                                          |
| `WeightTrend` | Not stored                                                            |

- One `MEAL` has one or more `MEAL_ITEM`s; a `MEAL_ITEM` belongs to exactly one `MEAL`. Deleting a meal deletes its items.
- One `SAVED_MEAL` has one or more `SAVED_MEAL_ITEM`s. Deleting a saved meal deletes its items.
- An `ItemDraft` is a value object, so a `SAVED_MEAL_ITEM` has no id of its own. Its key is the saved meal it belongs to plus its `position` in the list.
- `GOAL_PERIOD`, `SLEEP_SCHEDULE`, `PRODUCT` and `WEIGHT_ENTRY` stand alone, and no line runs from `SAVED_MEAL` to `MEAL`: the six aggregates do not refer to each other.
- No line runs from `PRODUCT` to `MEAL_ITEM`: a scanned item is a copy of the numbers for the amount eaten and does not point back to its product.
- The numbers of a `PRODUCT` are per 100 g or per 100 ml, as `unit` says; the numbers of an item are for its whole portion. `barcode` is text, not a number, so a leading 0 is kept.
- `SLEEP_SCHEDULE` holds at most one row, with the fixed key 1, because there is only one sleep schedule. No row yet means the same as an empty `bedtime`: no bedtime.
- `WEIGHT_ENTRY` has one row for each day with a weight. A day without one has no row.
- A `GOAL_PERIOD` without a goal has its four number columns empty.
- A value object has no identity, so `Nutrition` lives in the row of the thing it belongs to.
- The ids are UUIDs that the app makes itself.
- Both item tables have a `portion` column, next to the numbers for the whole portion. An item that was stored before the portion existed has portion 1.
- Both item tables and `PRODUCT` have twelve micronutrient columns. A column is empty when the amount is not known, which is different from 0. An item that was stored before the micronutrients existed has all twelve empty.
- Nothing calculated is stored: no item total, no meal total, no day total, no "kcal left", no week or days overview, no caffeine dose or curve, no weight trend. The typed description and the photo of a label are not stored either.
- The database is SQLite on the device (`expo-sqlite`). The six repositories in the infrastructure layer are the only classes that talk to it.
