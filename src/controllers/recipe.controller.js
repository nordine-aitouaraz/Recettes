const Recipe = require("../models/Recipe");
const Comment = require("../models/Comment");
const ApiError = require("../utils/apiError");

const parsePagination = (query) => {
  const page = Math.max(parseInt(query.page || "1", 10), 1);
  const limit = Math.min(Math.max(parseInt(query.limit || "10", 10), 1), 100);
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

const getRecipes = async (req, res) => {
  const {
    q,
    category,
    difficulty,
    author,
    tags,
    maxTotalTime,
    isPublished,
    ingredient,
    sortBy,
  } = req.query;
  const { page, limit, skip } = parsePagination(req.query);

  const filters = {};

  if (q) {
    filters.$text = { $search: q };
  }

  if (category) {
    filters.category = category;
  }

  if (difficulty) {
    filters.difficulty = difficulty;
  }

  if (author) {
    filters.author = author;
  }

  if (tags) {
    const tagList = String(tags)
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    if (tagList.length) {
      filters.tags = { $in: tagList };
    }
  }

  if (ingredient) {
    filters["ingredients.nom"] = { $regex: ingredient, $options: "i" };
  }

  if (typeof isPublished !== "undefined") {
    filters.isPublished = isPublished === "true";
  }

  if (maxTotalTime) {
    const maxTime = parseInt(maxTotalTime, 10);
    if (!Number.isNaN(maxTime)) {
      filters.$expr = {
        $lte: [{ $add: ["$prepTimeMinutes", "$cookTimeMinutes"] }, maxTime],
      };
    }
  }

  if (sortBy === "popularity") {
    const pipeline = [
      { $match: filters },
      {
        $lookup: {
          from: "comments",
          localField: "_id",
          foreignField: "recipe",
          as: "_comments",
        },
      },
      { $addFields: { commentsCount: { $size: "$_comments" } } },
      { $project: { _comments: 0 } },
      {
        $lookup: {
          from: "users",
          localField: "author",
          foreignField: "_id",
          as: "_authorArr",
          pipeline: [{ $project: { username: 1, email: 1 } }],
        },
      },
      { $addFields: { author: { $arrayElemAt: ["$_authorArr", 0] } } },
      { $project: { _authorArr: 0 } },
      { $sort: { commentsCount: -1, createdAt: -1 } },
    ];

    const [recipes, totalResult] = await Promise.all([
      Recipe.aggregate([...pipeline, { $skip: skip }, { $limit: limit }]),
      Recipe.aggregate([...pipeline, { $count: "total" }]),
    ]);

    const total = totalResult[0]?.total || 0;
    return res.status(200).json({
      success: true,
      data: recipes,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  }

  const [recipes, total] = await Promise.all([
    Recipe.find(filters)
      .populate("author", "username email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Recipe.countDocuments(filters),
  ]);

  res.status(200).json({
    success: true,
    data: recipes,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

const getRecipeById = async (req, res) => {
  const recipe = await Recipe.findById(req.params.id).populate(
    "author",
    "username email",
  );

  if (!recipe) {
    throw new ApiError("Recipe not found", 404);
  }

  const commentsCount = await Comment.countDocuments({ recipe: recipe._id });

  res.status(200).json({
    success: true,
    data: {
      ...recipe.toObject(),
      commentsCount,
    },
  });
};

const createRecipe = async (req, res) => {
  const recipe = await Recipe.create({
    ...req.body,
    author: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: "Recipe created successfully",
    data: recipe,
  });
};

const updateRecipe = async (req, res) => {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) {
    throw new ApiError("Recipe not found", 404);
  }

  if (String(recipe.author) !== String(req.user._id)) {
    throw new ApiError("Forbidden: you can only update your own recipes", 403);
  }

  Object.assign(recipe, req.body);
  await recipe.save();

  res.status(200).json({
    success: true,
    message: "Recipe updated successfully",
    data: recipe,
  });
};

const deleteRecipe = async (req, res) => {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) {
    throw new ApiError("Recipe not found", 404);
  }

  if (String(recipe.author) !== String(req.user._id)) {
    throw new ApiError("Forbidden: you can only delete your own recipes", 403);
  }

  await Promise.all([
    Recipe.deleteOne({ _id: recipe._id }),
    Comment.deleteMany({ recipe: recipe._id }),
  ]);

  res.status(200).json({
    success: true,
    message: "Recipe deleted successfully",
  });
};

module.exports = {
  getRecipes,
  getRecipeById,
  createRecipe,
  updateRecipe,
  deleteRecipe,
};
