// @base44/error-capture-server v0.0.1
// Base44 managed file: server-side error capture stubs. Base44 replaces this with
// a version that posts errors to the platform. Keep this file at this path.
// All three functions must NOT throw — they log and return so the caller can re-throw.

export function recordFunctionError(error, serverFnMeta) {
  try {
    console.error("[error-capture] server function error", {
      fn: serverFnMeta?.functionId ?? serverFnMeta?.id ?? "(unknown)",
      message: error?.message,
      stack: error?.stack,
    });
  } catch {
    // ignore logging failures
  }
}

export function recordRequestError(request, error) {
  try {
    console.error("[error-capture] request error", {
      url: request?.url,
      method: request?.method,
      message: error?.message,
      stack: error?.stack,
    });
  } catch {
    // ignore logging failures
  }
}

export function recordErrorResponse(request, result) {
  try {
    if (result instanceof Response && result.status >= 500) {
      console.error("[error-capture] 5xx response", {
        url: request?.url,
        method: request?.method,
        status: result.status,
      });
    }
  } catch {
    // ignore logging failures
  }
}
