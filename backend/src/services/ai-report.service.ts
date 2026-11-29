import mongoose from "mongoose";
import Form from "../models/Form.js";
import Response from "../models/Response.js";
import AIReport from "../models/AIReport.js";
import { generateAIInsights } from "./ai.service.js";
import { calculateAIReportMetrics } from "../utils/ai.utils.js";

const validateFormId = (formId: string): void => {
  if (!mongoose.isValidObjectId(formId)) {
    throw new Error("INVALID_FORM_ID");
  }
};

export const generateAIReport = async (userId: string, formId: string) => {
  validateFormId(formId);

  const form = await Form.findOne({
    _id: formId,
    owner: userId,
  });

  if (!form) {
    throw new Error("FORM_NOT_FOUND");
  }

  const responses = await Response.find({
    form: form._id,
  }).sort({ createdAt: 1 });

  if (responses.length === 0) {
    throw new Error("NO_RESPONSES_FOR_AI_ANALYSIS");
  }

  const insights = await generateAIInsights(responses);

  const metrics = calculateAIReportMetrics(
    insights.responseSentiments,
    insights.themes,
  );

  const reportData = {
    form: form._id,
    summary: insights.summary,
    overallSentiment: metrics.overallSentiment,
    sentimentCounts: metrics.sentimentCounts,
    responseSentiments: insights.responseSentiments.map((item) => ({
      responseId: new mongoose.Types.ObjectId(item.responseId),
      sentiment: item.sentiment,
    })),
    themes: metrics.themes.map((theme) => ({
      name: theme.name,
      description: theme.description,
      sentiment: theme.sentiment,
      evidenceResponseIds: theme.evidenceResponseIds.map(
        (id) => new mongoose.Types.ObjectId(id),
      ),
    })),
    responseCount: responses.length,
    modelName: insights.modelName,
    generatedAt: new Date(),
  };

  const report = await AIReport.findOneAndUpdate(
    { form: form._id },
    { $set: reportData },
    {
      new: true,
      upsert: true,
      runValidators: true,
    },
  );

  return report;
};

export const getAIReport = async (userId: string, formId: string) => {
  validateFormId(formId);

  const form = await Form.findOne({
    _id: formId,
    owner: userId,
  });

  if (!form) {
    throw new Error("FORM_NOT_FOUND");
  }

  const report = await AIReport.findOne({
    form: form._id,
  });

  if (!report) {
    return null;
  }

  const currentResponseCount = await Response.countDocuments({
    form: form._id,
  });

  return {
    report,
    isStale: report.responseCount !== currentResponseCount,
  };
};
