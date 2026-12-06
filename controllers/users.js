const User = require("../models/user");

function getSafeRedirectUrl(url) {
    if (
        typeof url === "string" &&
        url.startsWith("/") &&
        !url.startsWith("//") &&
        url !== "/undefined" &&
        url !== "/null"
    ) {
        return url;
    }
    return "/listings";
}

module.exports.renderSignupForm = (req,res) => {
    res.render("users/signup.ejs");
}


module.exports.signup = async(req,res,next) => {
    try{
        let { username, email, password } = req.body;
        const newUser = new User({email,username});
        const registeredUser = await User.register(newUser, password);
        console.log(registeredUser);

        req.login(registeredUser, (err) => {
            if(err){
                return next(err);
            }
            if(req.session){
                delete req.session.redirectUrl;
            }
            req.flash("success", "Welcome to Heavenly!");
            res.redirect("/listings");
        });
    }  catch(err){
        req.flash("error", err.message);
        res.redirect("/signup");
    }
};

module.exports.renderLoginForm = (req,res) =>{
    res.render("users/login.ejs");
};

module.exports.login = async (req, res) => {
    req.flash("success", "Welcome back to Heavenly! You are logged in!");
    const redirectUrl = getSafeRedirectUrl(res.locals.redirectUrl);
    if(req.session){
        delete req.session.redirectUrl;
    }
    res.redirect(redirectUrl);
};

module.exports.logout = (req,res,next) => {
    req.logout((err) => {
        if(err){
            return next(err);
        }
        req.flash("success", "you are logged out");
        res.redirect("/listings");
    });
}