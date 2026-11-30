const API_BASE_URL = "/api";

type ApiError = {
  success: false;
  message: string;
};

export const apiRequest = async <T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> => {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw error;
    }

    throw new Error(
      "Unable to connect to the server. Please check your connection and try again.",
    );
  }

  let data: unknown = null;

  try {
    const responseText = await response.text();
    data = responseText ? JSON.parse(responseText) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    if ([502, 503, 504].includes(response.status)) {
      throw new Error("Server is waking up, try again in a moment.");
    }

    const error = data as Partial<ApiError> | null;

    throw new Error(error?.message || "Something went wrong");
  }

  if (data === null) {
    throw new Error("Unexpected response from the server.");
  }

  return data as T;
};
