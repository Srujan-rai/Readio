import { serve } from "../_shared/setup.ts";
import { createWordHelpHandler } from "../_shared/wordHelp.ts";

serve(createWordHelpHandler);
