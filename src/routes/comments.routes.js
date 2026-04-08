const express = require("express");
const { body, param } = require("express-validator");

const asyncHandler = require("../utils/asyncHandler");
const {
  getRecipeComments,
  createRecipeComment,
  updateComment,
  deleteComment,
} = require("../controllers/comment.controller");
const { requireAuth } = require("../middlewares/auth.middleware");
const { validateRequest } = require("../middlewares/validation.middleware");

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * tags:
 *   name: Comments
 *   description: Comments on recipes
 */

/**
 * @swagger
 * /recipes/{recipeId}/comments:
 *   get:
 *     summary: Get comments for a recipe
 *     tags: [Comments]
 *     parameters:
 *       - in: path
 *         name: recipeId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of comments
 */
router.get(
  "/",
  [param("recipeId").isMongoId(), validateRequest],
  asyncHandler(getRecipeComments),
);

/**
 * @swagger
 * /recipes/{recipeId}/comments:
 *   post:
 *     summary: Add a comment to a recipe
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: recipeId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       201:
 *         description: Comment created
 */
router.post(
  "/",
  requireAuth,
  [
    param("recipeId").isMongoId(),
    body("content").isString().isLength({ min: 2, max: 1000 }),
    body("rating").optional().isInt({ min: 1, max: 5 }),
    validateRequest,
  ],
  asyncHandler(createRecipeComment),
);

/**
 * @swagger
 * /comments/{commentId}:
 *   put:
 *     summary: Update a comment
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Comment updated
 */
router.put(
  "/:commentId",
  requireAuth,
  [
    param("commentId").isMongoId(),
    body("content").optional().isString().isLength({ min: 2, max: 1000 }),
    body("rating").optional().isInt({ min: 1, max: 5 }),
    validateRequest,
  ],
  asyncHandler(updateComment),
);

/**
 * @swagger
 * /comments/{commentId}:
 *   delete:
 *     summary: Delete a comment
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Comment deleted
 */
router.delete(
  "/:commentId",
  requireAuth,
  [param("commentId").isMongoId(), validateRequest],
  asyncHandler(deleteComment),
);

module.exports = router;
