var express = require('express');
var router = express.Router();
const bcrypt = require('bcrypt');
const User = require('../models/usermodel');
const jwt = require('jsonwebtoken');
const Recipe = require('../models/reciepemodel');


// route for signup

router.post('/signupapi', (req, res) => {
    const { email, password, password_confirmation,name } = req.body;
 console.log(req.body);
    // Check if the password and confirm password match
    if (password !== password_confirmation) {
      return res.status(400).json({ message: 'Password and Confirm Password do not match' });
    }
 
    // Check all fields are not empty
    const user = new User({ email, password ,name});
    const validationError = user.validateSync();
 
    if (validationError) {
      return res.status(400).json({ error: validationError.errors });
    }
 
    // Check if the email is already taken
    User.findOne({ email })
      .then(existingUser => {
        if (existingUser) {
           res.status(400).json({ message: 'Email already taken' });
           return
        }
        // Hash the password using bcrypt
        return bcrypt.hash(password, 10);
      })
      .then(hashedPassword => {
        if (!hashedPassword) return;
        // Create a new user in MongoDB
        const newUser = new User({ email, password: hashedPassword ,name});
        return newUser.save();
      })
      .then(savedUser  => {
        if (!savedUser) return; // Prevents sending multiple responses
        // Respond with success
        res.status(201).json({ message: 'Account created successfully' });
      })
      .catch(error => {
        console.error(error);
        res.status(500).json({ message: 'Internal Server Error' });
        
      });
  });


//  LOGIN API

router.post('/loginapi', async (req, res) => {
  try {
    const { email, password } = req.body;
console.log(req.body);
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    console.log('user id:', user._id);

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
  // coonsole the userid
    res.status(200).json({ token, userId: user._id });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});



// for verifying token for protected route


const verifyToken = (req, res, next) => {
    const token = req.headers.authorization;
 
    if (!token) {
      return res.status(401).json({ message: 'Unauthorized - Missing token' });
    }
 
    jwt.verify(token.split(' ')[1], process.env.JWT_SECRET , (err, decoded) => {
      if (err) {
        return res.status(401).json({ message: 'Unauthorized - Invalid token' });
      }
 
      req.userId = decoded.userId;
      next();
    });
  };
// add recipe
router.post('/addrecipe', verifyToken, async (req, res) => {
  try {
    const { title, image, ingredients, steps, cookingTime, difficultyLevel, creator } = req.body;
    console.log(req.body);
    const recipe = new Recipe({
      title,
      image,
      ingredients,
      steps,
      cookingTime,
      difficultyLevel,
      creator
      
    });
    await recipe.save();
    res.status(201).json({ message: 'Recipe added successfully' });
  } catch (error) {
    res.status(500).json({
      message: "Error adding recipe",
      error: error.message
    });
  }
});


    // Recipe get api
router.get("/all", verifyToken,async (req, res) => {
  try {
    const recipes = await Recipe.find().populate("creator", "name");
      

    res.status(200).json({
      message: "Recipes fetched successfully",
      data: recipes
    });

  } catch (error) {
    res.status(500).json({
      message: "Error fetching recipes",
      error: error.message
    });
  }
});

// single recipe get api

router.get("/singlerecipe/:id",verifyToken, async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);
    console.log("id:", req.params.id);

    if (!recipe) {
      return res.status(404).json({ message: "Recipe not found" });
    }
  console.log(recipe);
    res.json(recipe);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

  // edit recipe api
    router.put("/editrecipe/:id", verifyToken, async (req, res) => {
      try {
        const { title, image, ingredients, steps, cookingTime, difficultyLevel } = req.body; 
        const recipe = await Recipe.findByIdAndUpdate(
          req.params.id,
          { title, image, ingredients, steps, cookingTime, difficultyLevel },
          { new: true }
        );

        if (!recipe) {
          return res.status(404).json({ message: "Recipe not found" });
        }

        res.json({
          message: "Recipe updated successfully",
          data: recipe
        });
      } catch (error) {
        res.status(500).json({ message: error.message });
      }
    }
    )

    // delete recipe api
    router.delete("/deleterecipe/:id", verifyToken, async (req, res) => {
      try {
        const recipe = await Recipe.findByIdAndDelete(req.params.id);

        if (!recipe) {
          return res.status(404).json({ message: "Recipe not found" });
        }

        res.json({ message: "Recipe deleted successfully" });
      } catch (error) {
        res.status(500).json({ message: error.message });
      }
    }); 

    // password reset api
    router.post("/resetpassword", verifyToken, async (req, res) => {
      try {
        const { userId, newPassword } = req.body;
        console.log(req.body);
        const user = await User.findById(userId);  
        if (!user) {
          return res.status(404).json({ message: "User not found" });
        }
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;
        await user.save();
        res.json({ message: "Password reset successfully" });
      } catch (error) {
        res.status(500).json({ message: error.message });
      }
    });



    // myrecipe get api
    router.get("/myrecipes/:creator", verifyToken,  async (req, res) => {
      try {
        const recipes = await Recipe.find({ creator: req.params.creator }); // fetch all documents

        res.status(200).json({
          message: "Recipes fetched successfully",
          data: recipes
        });

      } catch (error) {
        res.status(500).json({
          message: "Error fetching recipes",
          error: error.message
        });
      }
    });


router.get("/profile", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password'); // Exclude password from the response

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;

