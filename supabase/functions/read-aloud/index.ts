import { serve } from "../_shared/setup.ts";
import { createReadAloudHandler } from "../_shared/readAloud.ts";

serve(createReadAloudHandler);
