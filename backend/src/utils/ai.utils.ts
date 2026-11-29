
type IndividualSentiment = "positive" | "neutral" | "negative";
type Sentiment = IndividualSentiment | "mixed";

interface ResponseSentiment {
  responseId: string;
  sentiment: IndividualSentiment;
}

interface ThemeInput {
  name: string;
  description: string;
  evidenceResponseIds: string[];
}

const calculateSentiment = (
  sentiments: IndividualSentiment[],
): Sentiment => {
  if (sentiments.length === 0) {
    return "neutral";
  }

  const counts = {
    positive: 0,
    neutral: 0,
    negative: 0,
  };

  for (const sentiment of sentiments) {
    counts[sentiment]++;
  }

  const highestCount = Math.max(...Object.values(counts));

  const leadingSentiments = Object.entries(counts).filter(
    ([, count]) => count === highestCount,
  );

  if (leadingSentiments.length > 1) {
    return "mixed";
  }

return (leadingSentiments[0]?.[0] as IndividualSentiment) ?? "neutral";
};

export const calculateAIReportMetrics = (
  responseSentiments: ResponseSentiment[],
  themes: ThemeInput[],
) => {
  const sentimentCounts = {
    positive: 0,
    neutral: 0,
    negative: 0,
  };

  const sentimentByResponseId = new Map<string, IndividualSentiment>();

  for (const response of responseSentiments) {
    sentimentCounts[response.sentiment]++;
    sentimentByResponseId.set(response.responseId, response.sentiment);
  }

  const overallSentiment = calculateSentiment(
    responseSentiments.map((response) => response.sentiment),
  );

  const themesWithSentiment = themes.map((theme) => {
    const evidenceSentiments = theme.evidenceResponseIds.map((id) => {
      const sentiment = sentimentByResponseId.get(id);

      if (!sentiment) {
        throw new Error(
          `Missing sentiment for evidence response: ${id}`,
        );
      }

      return sentiment;
    });

    return {
      ...theme,
      sentiment: calculateSentiment(evidenceSentiments),
    };
  });

  return {
    overallSentiment,
    sentimentCounts,
    themes: themesWithSentiment,
  };
};
