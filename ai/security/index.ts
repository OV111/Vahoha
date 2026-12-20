import type { OrchestrationMiddleware } from "@/orchestration/core/middleware/middleware.types.js";
import { createSecurityGuard } from "@/security/guard.js";

export { fence, neutralizeBlockMarkers, neutralizeFileMarkers, stripInvisible, unfence } from "@/security/fence.js";
export { redactContactDetails } from "@/security/pii.js";
export { redactSecrets, SECRET_MARKER } from "@/security/secrets.js";
export { createSecurityGuard } from "@/security/guard.js";

/** The security middleware. Goes before monitoring, so a blocked run is still logged. */
export function createSecurity(): OrchestrationMiddleware[] {
  return [createSecurityGuard()];
}
