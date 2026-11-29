import type { ErrorRequestHandler, RequestHandler } from "express";

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof Error) {
    if (error.message === "NO_RESPONSES_FOR_AI_ANALYSIS") {
      res.status(400).json({
        success: false,
        message: "Add some responses before generating AI insights",
      });
      return;
    }

    if (error.message === "GEMINI_API_KEY is not configured") {
      res.status(503).json({
        success: false,
        message: "AI insights are currently unavailable",
      });
      return;
    }

    if (
      error.message === "Gemini returned an empty response" ||
      error.message === "Gemini returned invalid JSON" ||
      error.message === "Gemini returned an invalid insights structure" ||
      error.message ===
        "Gemini returned invalid response sentiment references" ||
      error.message === "Gemini returned invalid evidence references"
    ) {
      res.status(502).json({
        success: false,
        message: "AI could not produce valid insights. Please try again.",
      });
      return;
    }

    const errorDetails = error as Error & {
      status?: number;
      statusCode?: number;
      code?: string;
    };

    const errorMessage = error.message.toLowerCase();
    const status = errorDetails.status ?? errorDetails.statusCode;

    if (
      status === 429 ||
      errorDetails.code === "RESOURCE_EXHAUSTED" ||
      errorMessage.includes("resource_exhausted") ||
      errorMessage.includes("quota") ||
      errorMessage.includes("rate limit")
    ) {
      res.status(429).json({
        success: false,
        message: "AI usage limit reached. Please try again later.",
      });
      return;
    }

    if (
      status === 503 ||
      status === 502 ||
      status === 504 ||
      errorDetails.code === "UNAVAILABLE" ||
      errorMessage.includes("service unavailable")
    ) {
      res.status(503).json({
        success: false,
        message:
          "AI service is temporarily unavailable. Please try again later.",
      });
      return;
    }

    if (error.message === "INVALID_QUESTION_ID") {
      res.status(400).json({
        success: false,
        message: "Invalid question ID",
      });
      return;
    }

    if (error.message === "FORM_NOT_FOUND") {
      res.status(404).json({
        success: false,
        message: "Form not found",
      });
      return;
    }

    if (error.message === "INVALID_FORM_ID") {
      res.status(400).json({
        success: false,
        message: "Invalid form ID",
      });
      return;
    }

    if (error.message === "PUBLIC_FORM_NOT_FOUND") {
      res.status(404).json({
        success: false,
        message: "Form not found",
      });
      return;
    }

    if (error.message === "FORM_CANNOT_BE_PUBLISHED") {
      res.status(400).json({
        success: false,
        message: "A form must have at least one question before publishing",
      });
      return;
    }

    if (error.message === "FORM_CANNOT_BE_CLOSED") {
      res.status(409).json({
        success: false,
        message: "Only published forms can be closed",
      });
      return;
    }

    if (error.message === "INVALID_RESPONSE_QUESTION") {
      res.status(400).json({
        success: false,
        message: "Invalid question in response",
      });
      return;
    }

    if (error.message === "INVALID_ANSWER_TYPE") {
      res.status(400).json({
        success: false,
        message: "Answer type does not match the question type",
      });
      return;
    }

    if (error.message === "REQUIRED_QUESTION_MISSING") {
      res.status(400).json({
        success: false,
        message: "A required question is missing or unanswered",
      });
      return;
    }

    if (error.message === "INVALID_CHOICE_OPTION") {
      res.status(400).json({
        success: false,
        message: "Invalid choice option",
      });
      return;
    }

    if (error.message === "DUPLICATE_CHOICE_OPTION") {
      res.status(400).json({
        success: false,
        message: "Duplicate choice options are not allowed",
      });
      return;
    }

    if (error.message === "INVALID_RATING") {
      res.status(400).json({
        success: false,
        message: "Rating must be an integer between 1 and 5",
      });
      return;
    }

    if (error.message === "FORM_QUESTIONS_LOCKED") {
      res.status(409).json({
        success: false,
        message:
          "Questions cannot be structurally changed after responses have been submitted",
      });
      return;
    }

    if (error.message === "PUBLISHED_FORM_REQUIRES_QUESTIONS") {
      res.status(400).json({
        success: false,
        message: "A published form must have at least one question",
      });
      return;
    }
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    error.type === "entity.parse.failed"
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid JSON",
    });
    return;
  }

  console.error("Unhandled error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};
