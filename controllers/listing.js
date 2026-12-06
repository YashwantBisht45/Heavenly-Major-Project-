const Listing = require("../models/listing");
const {
    LISTING_CATEGORIES,
    normalizeCategoryFilter,
    normalizeCategories,
} = require("../utils/categories.js");

function escapeRegex(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getAverageRating(reviews) {
    if (!Array.isArray(reviews) || reviews.length === 0) {
        return 0;
    }
    const total = reviews.reduce((sum, review) => sum + (Number(review.rating) || 0), 0);
    return total / reviews.length;
}

module.exports.index = async (req,res) => {
    const selectedCategory = normalizeCategoryFilter(req.query.category);
    const searchQuery = typeof req.query.q === "string" ? req.query.q.trim() : "";

    const filter = {};
    if (searchQuery) {
        const regex = new RegExp(escapeRegex(searchQuery), "i");
        filter.$or = [
            { title: regex },
            { location: regex },
            { country: regex },
            { description: regex },
        ];
    }

    if (selectedCategory && selectedCategory !== "Trending") {
        filter.categories = selectedCategory;
    }

    let allListings;
    if (selectedCategory === "Trending") {
        const candidates = await Listing.find(filter)
            .populate("reviews", "rating")
            .lean();

        candidates.sort((a, b) => {
            const aCount = Array.isArray(a.reviews) ? a.reviews.length : 0;
            const bCount = Array.isArray(b.reviews) ? b.reviews.length : 0;
            if (bCount !== aCount) {
                return bCount - aCount;
            }
            const ratingDiff = getAverageRating(b.reviews) - getAverageRating(a.reviews);
            if (ratingDiff !== 0) {
                return ratingDiff;
            }
            return String(b._id).localeCompare(String(a._id));
        });

        const reviewedOnly = candidates.filter(
            (item) => Array.isArray(item.reviews) && item.reviews.length > 0
        );
        allListings =
            reviewedOnly.length >= 6
                ? reviewedOnly
                : candidates.slice(0, Math.min(6, candidates.length));
    } else {
        allListings = await Listing.find(filter).lean();
    }

    if (req.get("X-Requested-With") === "fetch" || req.query.format === "json") {
        return res.json({
            listings: allListings,
            selectedCategory,
            searchQuery,
        });
    }

    res.render("listings/index", {
        allListings,
        selectedCategory,
        searchQuery,
    });
}

module.exports.renderNewForm =  (req,res) => {
    res.render("listings/new.ejs", { categoriesList: LISTING_CATEGORIES });
};

module.exports.showListing = async(req, res) => {
    let {id} = req.params;
    const listing = await Listing.findById(id).populate({
        path: "reviews", populate: {
            path: "author",
        }
    }).populate("owner");  //Object id ke sath uski details show karne ke liye populate use karte hai
    if(!listing){
        req.flash("error", "Listing you requested for does not exist! ");
        return res.redirect("/listings")
    }
    console.log(listing);
    res.render("listings/show.ejs", {listing});
};

module.exports.createListing = async(req,res) => {
    //let {title, description, image, price, country, location}
    // if(!req.body.listing){
    //     throw new ExpressError(400, "Send valid data for listing");
    // }

    let url = req.file.path;
    let filename = req.file.filename;
    console.log(url, "...", filename);

    const listingData = { ...req.body.listing };
    listingData.categories = normalizeCategories(listingData.categories);

    const newListing = new Listing(listingData);
    newListing.owner = req.user._id;
    newListing.image = {url, filename};
    await newListing.save();
    req.flash("success", "New Listing Created!");
    res.redirect("/listings");
    
};

module.exports.renderEditForm = async (req,res) => {
    let {id} = req.params;
    const listing = await Listing.findById(id);
    if(!listing){
        req.flash("error", "Listing you requested for does not exist! ");
        return res.redirect("/listings")
    }

    let originalImageUrl = listing.image.url;
    originalImageUrl = originalImageUrl.replace("/upload", "/upload/w_250");

    res.render("listings/edit.ejs", {
        listing,
        originalImageUrl,
        categoriesList: LISTING_CATEGORIES,
    });
};

module.exports.updateListing = async (req,res) => {
    // if(!req.body.listing){
    //     throw new ExpressError(400, "Send valid data for listing");
    // }
    let { id } = req.params;
    const listingData = { ...req.body.listing };
    listingData.categories = normalizeCategories(listingData.categories);
    let listing = await Listing.findByIdAndUpdate(id, listingData);

    if(typeof req.file !== "undefined"){
        let url = req.file.path;
        let filename = req.file.filename;
        listing.image = {url, filename};
        await listing.save();
    }

    req.flash("success", "Listing Updated!");
    res.redirect(`/listings/${id}`);
};


module.exports.destroyListing = async(req,res) => {
    let { id } = req.params;
    let deletedListing = await Listing.findByIdAndDelete(id);
    console.log(deletedListing);
    req.flash("success", "Listing Deleted!");
    res.redirect("/listings");
};

