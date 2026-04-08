const jwt = require("jsonwebtoken");

const User = require("../models/User");
const ApiError = require("../utils/apiError");

const createToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

const sanitizeUser = (user) => ({
  id: user._id,
  username: user.username,
  email: user.email,
  bio: user.bio,
  createdAt: user.createdAt,
});

const register = async (req, res) => {
  const { username, email, password, bio } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError("Email already in use", 409);
  }

  const user = await User.create({ username, email, password, bio });
  const token = createToken(user._id);

  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: {
      token,
      user: sanitizeUser(user),
    },
  });
};

const login = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    throw new ApiError("Invalid credentials", 401);
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError("Invalid credentials", 401);
  }

  const token = createToken(user._id);

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: {
      token,
      user: sanitizeUser(user),
    },
  });
};

const me = async (req, res) => {
  res.status(200).json({
    success: true,
    data: sanitizeUser(req.user),
  });
};

module.exports = {
  register,
  login,
  me,
};
