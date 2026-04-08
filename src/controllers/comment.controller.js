const Comment = require("../models/Comment");
const Recipe = require("../models/Recipe");
const ApiError = require("../utils/apiError");

const getRecipeComments = async (req, res) => {
  const { recipeId } = req.params;

  const recipeExists = await Recipe.exists({ _id: recipeId });
  if (!recipeExists) {
    throw new ApiError("Recipe not found", 404);
  }

  const comments = await Comment.find({ recipe: recipeId })
    .populate("author", "username email")
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    data: comments,
  });
};

const createRecipeComment = async (req, res) => {
  const { recipeId } = req.params;

  const recipeExists = await Recipe.exists({ _id: recipeId });
  if (!recipeExists) {
    throw new ApiError("Recipe not found", 404);
  }

  const comment = await Comment.create({
    content: req.body.content,
    rating: req.body.rating,
    recipe: recipeId,
    author: req.user._id,
  });

  const populatedComment = await comment.populate("author", "username email");

  res.status(201).json({
    success: true,
    message: "Comment created successfully",
    data: populatedComment,
  });
};

const updateComment = async (req, res) => {
  const comment = await Comment.findById(req.params.commentId);

  if (!comment) {
    throw new ApiError("Comment not found", 404);
  }

  if (String(comment.author) !== String(req.user._id)) {
    throw new ApiError("Forbidden: you can only update your own comments", 403);
  }

  if (typeof req.body.content !== "undefined") {
    comment.content = req.body.content;
  }

  if (typeof req.body.rating !== "undefined") {
    comment.rating = req.body.rating;
  }

  await comment.save();

  res.status(200).json({
    success: true,
    message: "Comment updated successfully",
    data: comment,
  });
};

const deleteComment = async (req, res) => {
  const comment = await Comment.findById(req.params.commentId);

  if (!comment) {
    throw new ApiError("Comment not found", 404);
  }

  if (String(comment.author) !== String(req.user._id)) {
    throw new ApiError("Forbidden: you can only delete your own comments", 403);
  }

  await Comment.deleteOne({ _id: comment._id });

  res.status(200).json({
    success: true,
    message: "Comment deleted successfully",
  });
};

module.exports = {
  getRecipeComments,
  createRecipeComment,
  updateComment,
  deleteComment,
};
