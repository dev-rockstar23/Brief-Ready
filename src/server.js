import { createStart } from "@tanstack/react-start";
import { errorCaptureFunctionMiddleware, errorCaptureRequestMiddleware } from "@/lib/error-capture";
import { addSecurityHeaders, SECURITY_HEADERS } from "@/lib/security";

export const startInstance = createStart(() => ({
  requestMiddleware: [
    errorCaptureRequestMiddleware,
    // Add security headers to all responses
    async ({ next }) => {
      const response = await next();
      return addSecurityHeaders(response);
    },
  ],
  functionMiddleware: [errorCaptureFunctionMiddleware],
}));

// Also export for direct use if needed
export { SECURITY_HEADERS, addSecurityHeaders };