const mongoose = require("mongoose");

const ingredientSchema = new mongoose.Schema(
  {
    nom: { type: String, required: true, trim: true },
    quantite: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const recipeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },
    ingredients: {
      type: [ingredientSchema],
      required: true,
      validate: [
        (val) => val.length > 0,
        "At least one ingredient is required",
      ],
    },
    prepTimeMinutes: {
      type: Number,
      required: true,
      min: 0,
    },
    cookTimeMinutes: {
      type: Number,
      required: true,
      min: 0,
    },
    servings: {
      type: Number,
      required: true,
      min: 1,
    },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "easy",
    },
    category: {
      type: String,
      trim: true,
      default: "general",
    },
    tags: {
      type: [String],
      default: [],
    },
    etapes: {
      type: [String],
      default: [],
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

recipeSchema.index({ title: "text", description: "text", tags: "text" });

module.exports = mongoose.model("Recipe", recipeSchema);
