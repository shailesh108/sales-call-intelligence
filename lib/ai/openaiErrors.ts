import { APIError, RateLimitError } from "openai";

const BILLING_URL = "https://platform.openai.com/account/billing";
const ERRORS_DOC = "https://platform.openai.com/docs/guides/error-codes/api-errors";

/**
 * Maps OpenAI SDK errors to a safe client message and HTTP status.
 * See: https://platform.openai.com/docs/guides/error-codes/api-errors
 */
export function formatOpenAIPipelineError(err: unknown): {
  message: string;
  status: number;
} {
  if (err instanceof APIError) {
    const msg = err.message ?? "";
    const code = err.code ?? "";

    if (
      code === "insufficient_quota" ||
      /exceeded your current quota|insufficient[_\s]quota|billing details/i.test(
        msg
      )
    ) {
      return {
        message: `OpenAI quota or billing limit reached. Add a payment method or credits: ${BILLING_URL} — ${ERRORS_DOC}`,
        status: 503,
      };
    }

    if (
      err instanceof RateLimitError ||
      code === "rate_limit_exceeded" ||
      err.status === 429
    ) {
      return {
        message:
          "OpenAI rate limit reached. Wait a minute and try again, or upgrade limits in your OpenAI account.",
        status: 429,
      };
    }

    if (err.status === 401) {
      return {
        message:
          "OpenAI rejected the API key (401). Check OPENAI_API_KEY in .env.local.",
        status: 502,
      };
    }

    return {
      message: msg || "OpenAI request failed",
      status: err.status === 429 ? 429 : 502,
    };
  }

  if (err instanceof Error) {
    if (/quota|billing|exceeded your current quota/i.test(err.message)) {
      return {
        message: `OpenAI billing or quota issue. See ${BILLING_URL}`,
        status: 503,
      };
    }
    return { message: err.message, status: 500 };
  }

  return { message: "Processing failed", status: 500 };
}
