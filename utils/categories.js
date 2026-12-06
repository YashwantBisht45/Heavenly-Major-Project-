const LISTING_CATEGORIES = [
    "Rooms",
    "Mountains",
    "Iconic Cities",
    "Castles",
    "Amazing Pools",
    "Camping",
    "Farms",
    "Arctic",
    "Domes",
    "Boats",
];

const FILTER_CATEGORIES = ["Trending", ...LISTING_CATEGORIES];

const CATEGORY_MAP = new Map(
    FILTER_CATEGORIES.map((category) => [category.toLowerCase(), category])
);

function normalizeCategoryFilter(value) {
    if (typeof value !== "string") {
        return "";
    }
    return CATEGORY_MAP.get(value.trim().toLowerCase()) || "";
}

function normalizeCategories(input) {
    if (!input) {
        return [];
    }
    const items = Array.isArray(input) ? input : [input];
    const seen = new Set();
    const result = [];

    for (const item of items) {
        if (typeof item !== "string") {
            continue;
        }
        const canonical = CATEGORY_MAP.get(item.trim().toLowerCase());
        if (canonical && canonical !== "Trending" && !seen.has(canonical)) {
            seen.add(canonical);
            result.push(canonical);
        }
    }
    return result;
}

function inferCategoriesFromListing(listing) {
    const text = [
        listing.title,
        listing.description,
        listing.location,
        listing.country,
    ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

    const matched = [];
    const rules = [
        ["Arctic", /\b(arctic|svalbard|polar|glacier|snow|ice|igloo)\b/],
        ["Mountains", /\b(mountain|himalaya|shimla|kasauli|mussoorie|kasol|dharamshala|ooty|nainital|hill|valley)\b/],
        ["Iconic Cities", /\b(mumbai|delhi|new delhi|bangalore|bengaluru|hyderabad|pune|jaipur|udaipur|urban|metro station)\b/],
        ["Castles", /\b(castle|palace|fort|heritage)\b/],
        ["Amazing Pools", /\b(pool|swimming)\b/],
        ["Camping", /\b(camp|tent|bonfire|desert)\b/],
        ["Farms", /\b(farm|farmstay|farmhouse|cottage|cottages)\b/],
        ["Domes", /\b(dome|geodesic|igloo)\b/],
        ["Boats", /\b(boat|houseboat|yacht|backwater)\b/],
        ["Rooms", /\b(room|rooms|hotel|resort|residency|studio|apartment|loft|villa|retreat|cabin|stay|nest|haven|beachfront|palace|leela|vivanta)\b/],
    ];

    for (const [category, pattern] of rules) {
        if (pattern.test(text)) {
            matched.push(category);
        }
    }

    if (matched.length === 0) {
        matched.push("Rooms");
    }

    return matched;
}

module.exports = {
    LISTING_CATEGORIES,
    FILTER_CATEGORIES,
    normalizeCategoryFilter,
    normalizeCategories,
    inferCategoriesFromListing,
};
