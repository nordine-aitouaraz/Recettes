const express = require("express");
const { body } = require("express-validator");

const asyncHandler = require("../utils/asyncHandler");
const { register, login, me } = require("../controllers/auth.controller");
const { validateRequest } = require("../middlewares/validation.middleware");
const { requireAuth } = require("../middlewares/auth.middleware");

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication endpoints
 */

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username, email, password]
 *             properties:
 *               username:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *               bio:
 *                 type: string
 *     responses:
 *       201:
 *         description: User registered
 */
router.post(
  "/register",
  [
    body("username").isString().isLength({ min: 3, max: 30 }),
    body("email").isEmail(),
    body("password").isString().isLength({ min: 6 }),
    body("bio").optional().isString().isLength({ max: 500 }),
    validateRequest,
  ],
  asyncHandler(register),
);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login a user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 */
router.post(
  "/login",
  [
    body("email").isEmail(),
    body("password").isString().isLength({ min: 6 }),
    validateRequest,
  ],
  asyncHandler(login),
);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get current authenticated user
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current user profile
 */
router.get("/me", requireAuth, asyncHandler(me));

module.exports = router;
