const express = require("express");
const { body, param, query } = require("express-validator");

const asyncHandler = require("../utils/asyncHandler");
const {
  getRecipes,
  getRecipeById,
  createRecipe,
  updateRecipe,
  deleteRecipe,
} = require("../controllers/recipe.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const { validateRequest } = require("../middlewares/validation.middleware");

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Recipes
 *   description: Recipe management
 */

/**
 * @swagger
 * /recipes:
 *   get:
 *     summary: Get all recipes with filters
 *     tags: [Recipes]
 *     parameters:
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *       - in: query
 *         name: difficulty
 *         schema:
 *           type: string
 *       - in: query
 *         name: tags
 *         schema:
 *           type: string
 *         description: comma-separated values
 *       - in: query
 *         name: ingredient
 *         schema:
 *           type: string
 *         description: filter by ingredient name (partial match)
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [date, popularity]
 *         description: sort by date (default) or popularity (comment count)
 *       - in: query
 *         name: maxTotalTime
 *         schema:
 *           type: number
 *       - in: query
 *         name: page
 *         schema:
 *           type: number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: number
 *     responses:
 *       200:
 *         description: List of recipes
 */
router.get(
  "/",
  [
    query("difficulty").optional().isIn(["easy", "medium", "hard"]),
    query("sortBy").optional().isIn(["date", "popularity"]),
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 100 }),
    validateRequest,
  ],
  asyncHandler(getRecipes),
);

/**
 * @swagger
 * /recipes/{id}:
 *   get:
 *     summary: Get recipe by id
 *     tags: [Recipes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Recipe details
 *       404:
 *         description: Recipe not found
 */
router.get(
  "/:id",
  [param("id").isMongoId(), validateRequest],
  asyncHandler(getRecipeById),
);

/**
 * @swagger
 * /recipes:
 *   post:
 *     summary: Create a recipe
 *     tags: [Recipes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, description, ingredients, prepTimeMinutes, cookTimeMinutes, servings]
 *     responses:
 *       201:
 *         description: Recipe created
 */
router.post(
  "/",
  requireAuth,
  [
    body("title")
      .isString()
      .withMessage("must be a string")
      .isLength({ min: 3, max: 120 })
      .withMessage("must contain between 3 and 120 characters"),
    body("description")
      .isString()
      .withMessage("must be a string")
      .isLength({ min: 10, max: 3000 })
      .withMessage("must contain between 10 and 3000 characters"),
    body("ingredients")
      .isArray({ min: 1 })
      .withMessage("must be an array with at least 1 ingredient"),
    body("ingredients.*.nom").isString().withMessage("must be a string"),
    body("ingredients.*.nom")
      .trim()
      .notEmpty()
      .withMessage("must not be empty"),
    body("ingredients.*.quantite").isString().withMessage("must be a string"),
    body("ingredients.*.quantite")
      .trim()
      .notEmpty()
      .withMessage("must not be empty"),
    body("prepTimeMinutes")
      .isInt({ min: 0 })
      .withMessage("must be an integer greater than or equal to 0"),
    body("cookTimeMinutes")
      .isInt({ min: 0 })
      .withMessage("must be an integer greater than or equal to 0"),
    body("servings")
      .isInt({ min: 1 })
      .withMessage("must be an integer greater than or equal to 1"),
    body("difficulty")
      .optional()
      .isIn(["easy", "medium", "hard"])
      .withMessage("must be one of: easy, medium, hard"),
    body("category").optional().isString().withMessage("must be a string"),
    body("tags").optional().isArray().withMessage("must be an array"),
    body("etapes")
      .isArray({ min: 1 })
      .withMessage("must be an array with at least 1 step"),
    body("etapes.*")
      .isString()
      .trim()
      .notEmpty()
      .withMessage("each step must be a non-empty string"),
    body("isPublished").optional().isBoolean().withMessage("must be a boolean"),
    validateRequest,
  ],
  asyncHandler(createRecipe),
);

/**
 * @swagger
 * /recipes/{id}:
 *   put:
 *     summary: Update a recipe
 *     tags: [Recipes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Recipe updated
 */
router.put(
  "/:id",
  requireAuth,
  [param("id").isMongoId(), validateRequest],
  asyncHandler(updateRecipe),
);

/**
 * @swagger
 * /recipes/{id}:
 *   delete:
 *     summary: Delete a recipe
 *     tags: [Recipes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Recipe deleted
 */
router.delete(
  "/:id",
  requireAuth,
  [param("id").isMongoId(), validateRequest],
  asyncHandler(deleteRecipe),
);

module.exports = router;
