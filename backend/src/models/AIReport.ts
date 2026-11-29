import mongoose, { Schema, type Document, Types } from "mongoose";

export type Sentiment = "positive" | "neutral" | "negative" | "mixed";

export interface IResponseSentiment {
  responseId: Types.ObjectId;
  sentiment: Exclude<Sentiment, "mixed">;
}

export interface IAITheme {
  name: string;
  description: string;
  sentiment: Sentiment;
  evidenceResponseIds: Types.ObjectId[];
}

export interface ISentimentCounts {
  positive: number;
  neutral: number;
  negative: number;
}

export interface IAIReport extends Document {
  form: Types.ObjectId;
  summary: string;
  overallSentiment: Sentiment;
  sentimentCounts: ISentimentCounts;
  responseSentiments: IResponseSentiment[];
  themes: IAITheme[];
  responseCount: number;
  modelName: string;
  generatedAt: Date;
}

const responseSentimentSchema = new Schema<IResponseSentiment>(
  {
    responseId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    sentiment: {
      type: String,
      enum: ["positive", "neutral", "negative"],
      required: true,
    },
  },
  { _id: false },
);

const themeSchema = new Schema<IAITheme>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    sentiment: {
      type: String,
      enum: ["positive", "neutral", "negative", "mixed"],
      required: true,
    },
    evidenceResponseIds: {
      type: [Schema.Types.ObjectId],
      required: true,
      validate: {
        validator: (ids: Types.ObjectId[]) => ids.length > 0,
        message: "Every theme must have at least one evidence response",
      },
    },
  },
  { _id: false },
);

const aiReportSchema = new Schema<IAIReport>(
  {
    form: {
      type: Schema.Types.ObjectId,
      ref: "Form",
      required: true,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
    },
    overallSentiment: {
      type: String,
      enum: ["positive", "neutral", "negative", "mixed"],
      required: true,
    },
    sentimentCounts: {
      positive: { type: Number, required: true, min: 0 },
      neutral: { type: Number, required: true, min: 0 },
      negative: { type: Number, required: true, min: 0 },
    },
    responseSentiments: {
      type: [responseSentimentSchema],
      required: true,
    },
    themes: {
      type: [themeSchema],
      required: true,
    },
    responseCount: {
      type: Number,
      required: true,
      min: 1,
    },
    modelName: {
      type: String,
      required: true,
    },
    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

aiReportSchema.index({ form: 1 }, { unique: true });

const AIReport = mongoose.model<IAIReport>("AIReport", aiReportSchema);

export default AIReport;
