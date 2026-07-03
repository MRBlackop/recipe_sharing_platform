var express = require('express');
var router = express.Router();
var User = require('../models/usermodel');
var Recipe = require('../models/reciepemodel');


/* GET home page. */



router.get('/', function(req, res, next) {
res.render('adminlogin');
});

router.post('/', async function(req, res) {
  const { email, password } = req.body;
  console.log(req.body);

  const user = await User.findOne({ email: email });

  if (!user) {
    console.log("User not found");
    return res.render('adminlogin', { error: "User not found" });
  }

  if (user.password !== password) {
    console.log("Invalid password");
    return res.render('adminlogin', { error: "Invalid password" });
  }

  if (user.isAdmin !== true) {
    console.log("Not an admin");
    return res.render('adminlogin', { error: "Not an admin" });
  }

  res.redirect('/home/homepage');
});


router.get('/homepage', function(req, res, next) {

  Recipe.find().populate("creator", "name").then(data => {
    console.log(data);
    res.render('adminhome', { data: data });

  }).catch(error => {

    console.error(error);
    
  });

});


router.get('/viewrecipe/:id', function(req, res, next) {
  const recipeId = req.params.id;
  Recipe.findById(recipeId).then(recipe => {
    res.render('recipe', { recipe: recipe });
  }).catch(error => {
    console.error(error);
    res.status(500).send("Error retrieving recipe");
  });
});



router.get('/viewusers', function(req, res, next) {

  User.find().then(data => {
    console.log(data);
    res.render('viewusers', { data: data });

  }).catch(error => {

    console.error(error);
    
  });

});


router.get('/userprofile/:id', function (req, res, next) {
  const userId = req.params.id;

  Recipe.find({ creator: userId })
    .then(recipeList => {
      console.log(recipeList);
      res.render('usersprofile', { recipe: recipeList });
    })
    .catch(error => {
      console.error(error);
      res.status(500).send("Error retrieving user profile");
    });
});


router.get('/mostViewed', function(req, res, next) {

  Recipe.find().sort({ views: -1 }).limit(5).populate('creator').then(data => {
    console.log("most viewed data:", data);
    res.render('mostViewed', { data: data });
  }).catch(error => {

    console.error(error);
    res.status(500).send("Error retrieving most viewed recipes");
  });
});


module.exports = router;
