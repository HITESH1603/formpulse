
import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import Form from "../models/Form.js";
import Response from "../models/Response.js";

const DEMO_EMAIL = "demo@formpulse.app";
const DEMO_PASSWORD = "FormPulseDemo@2026";
const DEMO_NAME = "FormPulse Demo";

type DemoQuestionType =
  | "short_text"
  | "long_text"
  | "single_choice"
  | "multiple_choice"
  | "rating";

type DemoFormDefinition = {
  title: string;
  description: string;
  responseCount: number;
  questions: {
    label: string;
    type: DemoQuestionType;
    options: string[];
    required: boolean;
    order: number;
  }[];
};

type DemoFormDocument = {
  _id: mongoose.Types.ObjectId;
  questions: {
    _id?: mongoose.Types.ObjectId;
    label: string;
    type: DemoQuestionType;
    options: string[];
  }[];
};

const demoForms: DemoFormDefinition[] = [
  {
    title: "Customer Satisfaction Survey",
    description: "Help us understand your experience and improve our service.",
    responseCount: 80,
    questions: [
      { label: "How satisfied are you with our service?", type: "rating", options: [], required: true, order: 0 },
      { label: "What did you like most?", type: "single_choice", options: ["Customer support", "Ease of use", "Pricing", "Features"], required: true, order: 1 },
      { label: "Which areas should we improve?", type: "multiple_choice", options: ["Support", "Performance", "Design", "Pricing"], required: true, order: 2 },
      { label: "How did you hear about us?", type: "short_text", options: [], required: true, order: 3 },
      { label: "Tell us more about your experience.", type: "long_text", options: [], required: true, order: 4 },
    ],
  },
  {
    title: "Product Feedback Survey",
    description: "Share your thoughts about our latest product experience.",
    responseCount: 45,
    questions: [
      { label: "How would you rate the product?", type: "rating", options: [], required: true, order: 0 },
      { label: "Would you recommend this product?", type: "single_choice", options: ["Definitely", "Probably", "Not sure", "No"], required: true, order: 1 },
      { label: "Which features do you use?", type: "multiple_choice", options: ["Dashboard", "Reports", "Notifications", "Integrations"], required: true, order: 2 },
      { label: "What feature would you like to see next?", type: "short_text", options: [], required: true, order: 3 },
      { label: "What could make this product better?", type: "long_text", options: [], required: true, order: 4 },
    ],
  },
  {
    title: "Event Experience Survey",
    description: "Tell us how we did at our recent event.",
    responseCount: 25,
    questions: [
      { label: "How would you rate the event overall?", type: "rating", options: [], required: true, order: 0 },
      { label: "How did you attend?", type: "single_choice", options: ["In person", "Online"], required: true, order: 1 },
      { label: "Which sessions did you enjoy?", type: "multiple_choice", options: ["Keynote", "Workshop", "Panel discussion", "Networking"], required: true, order: 2 },
      { label: "What was your favourite part?", type: "short_text", options: [], required: true, order: 3 },
      { label: "What should we improve for next time?", type: "long_text", options: [], required: true, order: 4 },
    ],
  },
];

const shortAnswers = [
  "A friend recommended it",
  "Found it through Google",
  "Social media",
  "A colleague suggested it",
  "Online advertisement",
];

const longAnswers = [
  "The overall experience was smooth and easy to understand. I particularly liked how simple everything was to use.",
  "The product has been helpful so far. A few improvements to performance and navigation would make it even better.",
  "I had a positive experience and would recommend it. The team could improve communication and add a few more features.",
  "Everything worked as expected. I would appreciate more customization options and additional documentation.",
  "The experience was good overall. There is room for improvement, but the product provides real value.",
];

const pick = <T,>(items: T[]): T =>
  items[Math.floor(Math.random() * items.length)]!;

const createAnswerValue = (
  question: {
    type: DemoQuestionType;
    options: string[];
  },
): string | string[] | number => {
  switch (question.type) {
    case "short_text":
      return pick(shortAnswers);

    case "long_text":
      return pick(longAnswers);

    case "single_choice":
      return pick(question.options);

    case "multiple_choice": {
      const shuffled = [...question.options].sort(
        () => Math.random() - 0.5,
      );
      return shuffled.slice(0, Math.min(2, shuffled.length));
    }

    case "rating":
      return Math.floor(Math.random() * 5) + 1;
  }
};

const createResponses = async (
  form: DemoFormDocument,
  count: number,
): Promise<void> => {
  const responses = Array.from({ length: count }, () => {
    const answers = form.questions.map((question) => {
      if (!question._id) {
        throw new Error("A form question is missing its ID");
      }

      return {
        questionId: question._id,
        questionLabel: question.label,
        questionType: question.type,
        value: createAnswerValue(question),
      };
    });

    const createdAt = new Date(
      Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000,
    );

    return {
      form: form._id,
      answers,
      createdAt,
      updatedAt: createdAt,
    };
  });

  await Response.insertMany(responses);
};

const seedDemo = async (): Promise<void> => {
  try {
    await connectDB();

    const password = await bcrypt.hash(DEMO_PASSWORD, 12);

    const demoUser = await User.findOneAndUpdate(
      { email: DEMO_EMAIL },
      {
        $set: {
          name: DEMO_NAME,
          email: DEMO_EMAIL,
          password,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      },
    );

    const demoTitles = demoForms.map((form) => form.title);

    const oldForms = await Form.find({
      owner: demoUser._id,
      title: { $in: demoTitles },
    }).select("_id");

    if (oldForms.length > 0) {
      const oldFormIds = oldForms.map((form) => form._id);

      await Response.deleteMany({
        form: { $in: oldFormIds },
      });

      await Form.deleteMany({
        _id: { $in: oldFormIds },
      });
    }

    let totalResponses = 0;

    for (const definition of demoForms) {
      const form = await Form.create({
        owner: demoUser._id,
        title: definition.title,
        description: definition.description,
        questions: definition.questions,
        status: "published",
      });

      await createResponses(form, definition.responseCount);

      totalResponses += definition.responseCount;

      console.log(
        `Created "${definition.title}" with ${definition.responseCount} responses`,
      );
    }

    console.log("\nDemo data created successfully.");
    console.log(`Demo email: ${DEMO_EMAIL}`);
    console.log(`Demo password: ${DEMO_PASSWORD}`);
    console.log(`Total forms: ${demoForms.length}`);
    console.log(`Total responses: ${totalResponses}`);
  } finally {
    await mongoose.disconnect();
  }
};

seedDemo().catch((error: unknown) => {
  console.error("Demo seeding failed:", error);
  process.exitCode = 1;
});
