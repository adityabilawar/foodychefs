/**
 * Ingredient parsing and diffing for recipe videos.
 * Extracts ingredients from video descriptions and computes
 * which additional ingredients the user needs beyond what they have.
 */

const COMMON_INGREDIENTS = new Set([
  // Proteins
  "chicken", "beef", "pork", "lamb", "turkey", "duck", "salmon", "tuna",
  "shrimp", "prawns", "crab", "lobster", "fish", "tofu", "tempeh", "seitan",
  "bacon", "sausage", "ham", "steak", "meatball", "ground beef", "ground turkey",
  "chicken breast", "chicken thigh", "chicken wing",
  // Dairy & Eggs
  "egg", "eggs", "butter", "milk", "cream", "cheese", "yogurt", "sour cream",
  "cream cheese", "parmesan", "mozzarella", "cheddar", "feta", "ricotta",
  "heavy cream", "whipping cream", "buttermilk", "ghee",
  // Vegetables
  "onion", "garlic", "tomato", "potato", "carrot", "celery", "bell pepper",
  "broccoli", "cauliflower", "spinach", "kale", "lettuce", "cucumber",
  "zucchini", "eggplant", "mushroom", "corn", "peas", "green beans",
  "asparagus", "cabbage", "sweet potato", "avocado", "jalapeno",
  "green onion", "scallion", "shallot", "leek", "beet", "radish",
  "artichoke", "brussels sprouts", "bok choy",
  // Fruits
  "lemon", "lime", "orange", "apple", "banana", "mango", "pineapple",
  "strawberry", "blueberry", "raspberry", "coconut", "grape", "peach",
  "pear", "watermelon", "cherry", "cranberry", "pomegranate",
  // Grains & Pasta
  "rice", "pasta", "noodles", "bread", "flour", "oats", "quinoa",
  "couscous", "tortilla", "pita", "spaghetti", "penne", "fettuccine",
  "ramen", "udon", "rice noodles", "breadcrumbs", "panko",
  // Legumes & Nuts
  "beans", "lentils", "chickpeas", "black beans", "kidney beans",
  "peanut", "almond", "walnut", "cashew", "pecan", "pistachio",
  "pine nuts", "sesame seeds", "sunflower seeds", "peanut butter",
  // Herbs & Spices
  "basil", "oregano", "thyme", "rosemary", "cilantro", "parsley",
  "mint", "dill", "chives", "bay leaf", "sage", "tarragon",
  "cumin", "paprika", "turmeric", "cinnamon", "nutmeg", "ginger",
  "cayenne", "chili powder", "curry powder", "coriander", "cardamom",
  "cloves", "fennel", "star anise", "saffron", "red pepper flakes",
  // Sauces & Condiments
  "soy sauce", "vinegar", "ketchup", "mustard", "mayonnaise",
  "hot sauce", "sriracha", "teriyaki", "fish sauce", "oyster sauce",
  "hoisin sauce", "worcestershire", "tahini", "salsa", "pesto",
  "tomato sauce", "tomato paste", "bbq sauce", "ranch",
  // Oils & Fats
  "olive oil", "vegetable oil", "coconut oil", "sesame oil",
  // Baking
  "sugar", "brown sugar", "honey", "maple syrup", "vanilla",
  "baking powder", "baking soda", "yeast", "cornstarch",
  "cocoa powder", "chocolate", "chocolate chips",
  // Other
  "broth", "stock", "chicken broth", "beef broth", "vegetable broth",
  "wine", "white wine", "red wine", "beer", "coconut milk",
  "condensed milk", "evaporated milk",
]);

// Ingredients so common they shouldn't be listed as "additional needed"
const PANTRY_STAPLES = new Set([
  "salt", "pepper", "black pepper", "water", "ice", "oil",
  "cooking spray", "nonstick spray",
]);

// Units to strip from ingredient lines
const UNITS_PATTERN =
  /\b(cups?|tbsps?|tsps?|tablespoons?|teaspoons?|oz|ounces?|lbs?|pounds?|grams?|g|kg|kilograms?|ml|liters?|litres?|cans?|bunch|bunches|head|heads?|cloves?|slices?|pieces?|pinch|pinches|dash|dashes|handful|handfuls|sprigs?|stalks?|sticks?|packages?|packs?|boxes?|jars?|bottles?|bags?)\b/gi;

// Quantity patterns (numbers, fractions, ranges)
const QUANTITY_PATTERN =
  /^[\d\s\/\.\,\-\u00BC-\u00BE\u2150-\u215E½¼¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]+/;

// Prep/modifier words to strip
const MODIFIERS_PATTERN =
  /\b(fresh|freshly|chopped|diced|minced|sliced|grated|crushed|ground|dried|frozen|melted|softened|room temperature|to taste|optional|finely|roughly|thinly|coarsely|peeled|deveined|deboned|boneless|skinless|large|medium|small|extra|whole|half|ripe|uncooked|cooked|raw|canned|packed|divided|plus more|for (garnish|serving|topping|drizzling|dipping))\b/gi;

/**
 * Parse ingredients from a video description or title text.
 * Uses structured parsing first, falls back to keyword matching.
 */
export function parseIngredientsFromText(text: string): string[] {
  if (!text) return [];

  // Pass 1: Look for a structured ingredients section
  const structured = parseStructuredIngredients(text);
  if (structured.length >= 2) {
    return structured;
  }

  // Pass 2: Keyword fallback — scan for known ingredients
  return parseByKeywordMatch(text);
}

function parseStructuredIngredients(text: string): string[] {
  // Find the "Ingredients" heading and capture the list that follows
  const sectionMatch = text.match(
    /(?:ingredients|what you(?:'ll| will) need|you(?:'ll| will) need|shopping list)[:\s]*\n([\s\S]*?)(?:\n\s*(?:instructions|directions|method|steps|preparation|procedure|how to|notes|cooking instructions|subscribe|stay connected|follow)[:\s]*\n|\n\s*\n\s*\n|$)/i
  );

  if (!sectionMatch) return [];

  const section = sectionMatch[1];
  const lines = section.split("\n");
  const ingredients: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Stop parsing if we hit a section that's clearly not ingredients
    if (/^(process|instructions|directions|method|steps|how to|preparation|procedure|cooking instructions|substitut|tips|notes|serving|nutrition|subscribe|stay connected|follow|#)/i.test(trimmed)) break;
    if (/^_{3,}/.test(trimmed)) break; // Divider lines like ___

    // Skip lines that are clearly not ingredients
    if (trimmed.length > 80) continue;
    if (/https?:\/\//.test(trimmed)) continue;
    if (/^(garnish|serve|enjoy|cook|bake|fry|stir|mix|heat|preheat|add|pour|place|remove|combine|simmer|when|let|mince|chop|on low|on medium|on high)/i.test(trimmed)) continue;
    if (/^(no\s+\w+\?|use\s+\w+)/i.test(trimmed)) continue; // Substitution tips

    // Remove list markers (-, *, •, numbers, checkboxes)
    const cleaned = trimmed
      .replace(/^[\-\*\•\●\◦\▪\►]\s*/, "")
      .replace(/^\d+[\.\)]\s*/, "")
      .replace(/^☐\s*/, "")
      .trim();

    if (!cleaned || cleaned.length < 2) continue;

    const ingredient = extractCoreName(cleaned);
    if (ingredient && ingredient.length >= 2 && ingredient.length <= 40) {
      ingredients.push(ingredient);
    }
  }

  return dedupe(ingredients);
}

function parseByKeywordMatch(text: string): string[] {
  const lower = text.toLowerCase();
  const found: string[] = [];

  // Check multi-word ingredients first (longer matches take priority)
  const sorted = [...COMMON_INGREDIENTS].sort((a, b) => b.length - a.length);

  for (const ingredient of sorted) {
    if (PANTRY_STAPLES.has(ingredient)) continue;

    // Word-boundary matching using regex
    const escaped = ingredient.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`\\b${escaped}s?\\b`, "i");
    if (re.test(lower)) {
      // Avoid adding if a longer ingredient already covers this
      const alreadyCovered = found.some(
        (f) => f.includes(ingredient) && f !== ingredient
      );
      if (!alreadyCovered) {
        found.push(ingredient);
      }
    }
  }

  return found;
}

/**
 * Strip quantities, units, and modifiers from an ingredient line
 * to get the core ingredient name.
 * e.g. "2 cups chopped fresh basil leaves" → "basil leaves"
 */
function extractCoreName(line: string): string {
  let s = line.toLowerCase();

  // Handle "ingredient - quantity" format (e.g., "oil - 2 tbsp")
  // Take the part before the dash if there's a quantity after it
  const dashSplit = s.match(/^(.+?)\s*-\s*[\d½¼¾⅓⅔]/);
  if (dashSplit) {
    s = dashSplit[1];
  }

  // Remove parenthetical notes like "(optional)" or "(about 1 cup)"
  s = s.replace(/\(.*?\)/g, "");

  // Remove quantities
  s = s.replace(QUANTITY_PATTERN, "");

  // Remove units
  s = s.replace(UNITS_PATTERN, "");

  // Remove modifiers
  s = s.replace(MODIFIERS_PATTERN, "");

  // Remove "of" that often follows units ("2 cups of flour")
  s = s.replace(/^\s*of\s+/, "");

  // Remove trailing comma-separated notes ("garlic, minced")
  s = s.replace(/,.*$/, "");

  // Clean up whitespace
  s = s.replace(/\s+/g, " ").trim();

  return s;
}

/**
 * Normalize an ingredient name for comparison:
 * lowercase, trim, basic de-pluralization.
 */
function normalize(name: string): string {
  let s = name.toLowerCase().trim();
  // Basic de-pluralize (handles "tomatoes" → "tomato", "eggs" → "egg")
  if (s.endsWith("oes")) s = s.slice(0, -2);
  else if (s.endsWith("ies")) s = s.slice(0, -3) + "y";
  else if (s.endsWith("ves")) s = s.slice(0, -3) + "f";
  else if (s.endsWith("es") && !s.endsWith("ches") && !s.endsWith("shes") && !s.endsWith("sses"))
    s = s.slice(0, -2);
  else if (s.endsWith("s") && !s.endsWith("ss") && !s.endsWith("us"))
    s = s.slice(0, -1);
  return s;
}

/**
 * Compute which recipe ingredients the user doesn't have.
 * Uses substring matching so "chicken" covers "chicken breast".
 */
export function computeAdditionalIngredients(
  recipeIngredients: string[],
  userIngredients: string[]
): string[] {
  const userNorm = userIngredients.map(normalize);

  return recipeIngredients.filter((ri) => {
    const riNorm = normalize(ri);

    // Skip pantry staples
    if (PANTRY_STAPLES.has(riNorm) || PANTRY_STAPLES.has(ri.toLowerCase().trim())) {
      return false;
    }

    // Check if any user ingredient covers this recipe ingredient
    return !userNorm.some((ui) => {
      return ui === riNorm || riNorm.includes(ui) || ui.includes(riNorm);
    });
  });
}

function dedupe(items: string[]): string[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const norm = normalize(item);
    if (seen.has(norm)) return false;
    seen.add(norm);
    return true;
  });
}
