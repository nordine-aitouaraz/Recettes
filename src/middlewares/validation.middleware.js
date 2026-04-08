const { validationResult } = require("express-validator");
const ApiError = require("../utils/apiError");

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formattedMessages = errors.array().map((error) => {
      const field = error.path || error.param || "field";
      return `${field}: ${error.msg}`;
    });

    return next(new ApiError(formattedMessages.join(", "), 400));
  }

  return next();
};

module.exports = {
  validateRequest,
};
