import type { AnyCapability } from "@/capabilities/capability.types.js";
import { CAPABILITIES } from "@/capabilities/registry.js";

const byName = new Map<string, AnyCapability>(CAPABILITIES.map((capability) => [capability.name, capability]));

export const getCapability = (name: string): AnyCapability | null => byName.get(name) ?? null;
