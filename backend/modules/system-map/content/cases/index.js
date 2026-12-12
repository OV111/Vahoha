import software from "./software.js";
import dataStorage from "./dataStorage.js";
import dataAi from "./dataAi.js";
import security from "./security.js";
import infrastructure from "./infrastructure.js";

export { CASE_PRINCIPLES } from "./principles.js";

export const CASES = [...software, ...dataStorage, ...dataAi, ...security, ...infrastructure];
