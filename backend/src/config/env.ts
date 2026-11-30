const requiredEnvVariables = ["MONGODB_URI", "JWT_SECRET", "CLIENT_URL"];

const validateEnv = (): void => {
  const missingVariables = requiredEnvVariables.filter(
    (variable) => !process.env[variable],
  );

  if (missingVariables.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missingVariables.join(", ")}`,
    );
  }

  if (process.env.JWT_SECRET!.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters long");
  }

  try {
    const clientUrl = new URL(process.env.CLIENT_URL!);

    if (
      !["http:", "https:"].includes(clientUrl.protocol) ||
      clientUrl.origin !== process.env.CLIENT_URL
    ) {
      throw new Error();
    }
  } catch {
    throw new Error(
      "CLIENT_URL must be a valid origin without a trailing slash, path, query, or hash",
    );
  }
};

export default validateEnv;
