import { serve } from "../_shared/setup.ts";
import { createPickCardHandler } from "../_shared/pickCard.ts";

serve(createPickCardHandler);
