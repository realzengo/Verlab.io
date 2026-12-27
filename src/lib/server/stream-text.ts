import "server-only";
import { streamText } from "ai";

/**
 * streamText, but a failed call throws. On its own `textStream` ends quietly
 * when the provider refuses (no balance, rate limit), which looks like an
 * empty answer: the caller would keep the credits and never try the next model.
 */
export async function* streamTextOrThrow(options: Parameters<typeof streamText>[0]): AsyncGenerator<string> {
  let failure: unknown = null;
  let wrote = false;
  const result = streamText({
    ...options,
    onError: ({ error }) => {
      failure = error ?? new Error("The model stream failed");
    },
  } as Parameters<typeof streamText>[0]);
  for await (const chunk of result.textStream) {
    if (chunk) wrote = true;
    yield chunk;
  }
  if (failure) throw failure;
  if (!wrote) throw new Error("The model returned no text");
}
