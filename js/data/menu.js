// =============================================================================
// PrepPal menu: "8 rotating favorites". SINGLE SOURCE OF TRUTH for meals.
// The menu page, the box builder, the order history, and Prep all read this file.
//
// Macros are ILLUSTRATIVE estimates from the team's "Live Macro Calculator"
// proposal (assumed recipes, USDA comparators). They are not PrepPal nutrition
// facts. Show CONFIG.labels.nutritionDisclaimer wherever they appear.
//
// proteinAddOn: the extra 2 oz portion (+$3) a meal allows. Macros are per 2 oz
// (half of the proposal's 4 oz figures). Adding meat to a vegetarian base removes
// its Vegetarian tag, as in the old site.
//
// art: segments for the top-down bowl illustration (js/meal-art.js).
// Each segment = [texture, share]. Shares add up to 1.
// =============================================================================

const CHICKEN = { id: "chicken", label: "chicken", kcal: 94, protein: 17.6, carbs: 0, fat: 2.1 };
const BEEF = { id: "beef", label: "sirloin", kcal: 100, protein: 17.5, carbs: 0, fat: 2.9 };

export const MENU = [
  {
    id: "burrito-bowl",
    name: "Chicken Burrito Bowl",
    description: "Grilled chicken over white rice with black beans, fajita veggies, fresh salsa, and a little cheese.",
    macros: { kcal: 612, protein: 50, carbs: 64, fat: 17, fiber: 10.5 },
    tags: ["High-Protein", "High-Fiber"],
    proteinAddOn: [{ id: "chicken", label: "chicken", kcal: 90, protein: 16, carbs: 0, fat: 3.5 }],
    backdrop: "peach",
    art: [["rice", 0.28], ["beans", 0.22], ["salsa", 0.22], ["chicken", 0.28]],
  },
  {
    id: "teriyaki-salmon",
    name: "Teriyaki Salmon with Rice",
    description: "Wild salmon glazed in teriyaki over white rice, finished with toasted sesame seeds.",
    macros: { kcal: 391, protein: 32, carbs: 37, fat: 11, fiber: 0.8 },
    tags: ["Pescatarian"],
    proteinAddOn: [{ id: "salmon", label: "salmon", kcal: 103, protein: 14.4, carbs: 0, fat: 4.6 }],
    backdrop: "sage",
    art: [["rice", 0.5], ["salmon", 0.38], ["greens", 0.12]],
    sesame: true,
  },
  {
    id: "turkey-meatballs",
    name: "Turkey Meatballs with Pasta",
    description: "Turkey meatballs on spaghetti with marinara and melty mozzarella.",
    macros: { kcal: 537, protein: 35, carbs: 62, fat: 20, fiber: 6.7 },
    tags: ["High-Protein", "Comfort"],
    proteinAddOn: [{ id: "meatballs", label: "turkey meatballs", kcal: 94, protein: 9.4, carbs: 4, fat: 6 }],
    backdrop: "peach",
    art: [["noodles", 0.55], ["meatballs", 0.45]],
  },
  {
    id: "tofu-stir-fry",
    name: "Veggie Tofu Stir-Fry",
    description: "Tofu, broccoli, carrot, and red pepper in a soy–sesame glaze over white rice.",
    macros: { kcal: 384, protein: 23, carbs: 42, fat: 15, fiber: 4.4 },
    tags: ["Vegetarian"],
    proteinAddOn: [{ id: "tofu", label: "tofu", kcal: 79, protein: 8.8, carbs: 1.7, fat: 4.8 }],
    backdrop: "sage",
    art: [["rice", 0.34], ["tofu", 0.26], ["broccoli", 0.2], ["veg-mix", 0.2]],
  },
  {
    id: "bean-sweet-potato",
    name: "Black Bean & Sweet Potato Bowl",
    description: "Black beans, roasted sweet potato, brown rice, and salsa. Add chicken or beef if you like.",
    macros: { kcal: 395, protein: 16, carbs: 81, fat: 2, fiber: 16.8 },
    tags: ["Vegetarian", "High-Fiber"],
    vegetarianBase: true,
    proteinAddOn: [CHICKEN, BEEF],
    backdrop: "peach",
    art: [["beans", 0.3], ["sweet-potato", 0.3], ["brown-rice", 0.25], ["salsa", 0.15]],
  },
  {
    id: "beef-broccoli",
    name: "Beef & Broccoli with Rice",
    description: "Seared sirloin and broccoli in a savory soy–sesame sauce over white rice.",
    macros: { kcal: 433, protein: 43, carbs: 39, fat: 11, fiber: 4 },
    tags: ["High-Protein"],
    proteinAddOn: [BEEF],
    backdrop: "sage",
    art: [["rice", 0.4], ["beef", 0.35], ["broccoli", 0.25]],
    sesame: true,
  },
  {
    id: "margherita-bake",
    name: "Margherita Pasta Bake",
    description: "Baked pasta with marinara, mozzarella, and basil. Add chicken for extra protein.",
    macros: { kcal: 364, protein: 16, carbs: 51, fat: 11, fiber: 2.8 }, // TODO-BRAND: vegetarian base per newer deck
    tags: ["Vegetarian", "Comfort"],
    vegetarianBase: true,
    proteinAddOn: [CHICKEN],
    backdrop: "peach",
    art: [["pasta-bake", 1]],
  },
  {
    id: "peanut-noodles",
    name: "Peanut Chicken Noodles",
    description: "Chicken and noodles tossed in a peanut–soy sauce with crunchy carrot and cabbage.",
    macros: { kcal: 577, protein: 49, carbs: 56, fat: 18, fiber: 5.9 },
    tags: ["High-Protein"],
    proteinAddOn: [CHICKEN],
    backdrop: "sage",
    art: [["noodles", 0.5], ["chicken", 0.25], ["slaw", 0.25]],
    sesame: true,
  },
];

export const MEAL_TAGS = ["High-Protein", "Vegetarian", "Pescatarian", "High-Fiber", "Comfort"];

export function mealById(id) {
  return MENU.find((m) => m.id === id) || null;
}

/** Find a meal by a loose name ("burrito bowl", "salmon") for Prep. */
export function findMeal(text) {
  const t = String(text || "").toLowerCase();
  return (
    MENU.find((m) => t.includes(m.name.toLowerCase())) ||
    MENU.find((m) => m.name.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 4).some((w) => t.includes(w))) ||
    null
  );
}

/** Tags shown for a meal, given whether a meat add-on was chosen. */
export function tagsFor(meal, addOnId) {
  if (meal.vegetarianBase && addOnId && addOnId !== "tofu") {
    return meal.tags.filter((t) => t !== "Vegetarian");
  }
  return meal.tags;
}
