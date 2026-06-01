/**
 * Validation Schemas using Joi
 * Centralized input validation
 */

const Joi = require("joi");

/**
 * User registration validation schema
 */
const registerSchema = Joi.object({
  email: Joi.string().email().required().messages({
    "string.email": "Please provide a valid email",
    "any.required": "Email is required",
  }),
  password: Joi.string().min(8).required().messages({
    "string.min": "Password must be at least 8 characters long",
    "any.required": "Password is required",
  }),
  role: Joi.string().valid("admin", "developer").default("developer").messages({
    "any.only": "Role must be either admin or developer",
  }),
});

/**
 * User login validation schema
 */
const loginSchema = Joi.object({
  email: Joi.string().email().required().messages({
    "string.email": "Please provide a valid email",
    "any.required": "Email is required",
  }),
  password: Joi.string().required().messages({
    "any.required": "Password is required",
  }),
});

/**
 * Scan creation validation schema
 */
const createScanSchema = Joi.object({
  imageName: Joi.string()
    .required()
    .trim()
    .max(255)
    .pattern(/^[a-zA-Z0-9:\/\.\-_]+$/)
    .messages({
      "any.required": "Image name is required",
      "string.max": "Image name cannot exceed 255 characters",
      "string.pattern.base": "Invalid image name format",
    }),
});

/**
 * Email report sending validation schema
 */
const sendReportEmailSchema = Joi.object({
  email: Joi.string().email().required().messages({
    "string.email": "Please provide a valid recipient email address",
    "any.required": "Recipient email is required",
  }),
  reportId: Joi.string()
    .required()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .messages({
      "any.required": "Report ID is required",
      "string.pattern.base": "Invalid report ID format",
    }),
  message: Joi.string().allow("").max(2000).optional().messages({
    "string.max": "Message cannot exceed 2000 characters",
  }),
});

/**
 * Validation middleware factory
 * @param {Object} schema - Joi schema
 * @param {string} source - Source of data ('body', 'params', 'query')
 * @returns {Function} Middleware function
 */
const validate = (schema, source = "body") => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const messages = error.details.map((detail) => detail.message).join("; ");

      return res.status(400).json({
        status: 400,
        message: "Validation Error",
        details: messages,
        timestamp: new Date().toISOString(),
      });
    }

    req[source] = value;
    next();
  };
};

module.exports = {
  registerSchema,
  loginSchema,
  createScanSchema,
  sendReportEmailSchema,
  validate,
};
