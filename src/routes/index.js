const express = require("express");
const swaggerUi = require("swagger-ui-express");

const authRoutes = require("./auth.routes");
const recipesRoutes = require("./recipes.routes");
const commentsRoutes = require("./comments.routes");
const swaggerSpec = require("../config/swagger");

const router = express.Router();

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "API is running",
  });
});

router.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
router.use("/auth", authRoutes);
router.use("/recipes", recipesRoutes);
router.use("/recipes/:recipeId/comments", commentsRoutes);
router.use("/comments", commentsRoutes);

module.exports = router;
