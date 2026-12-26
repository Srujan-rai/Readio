import { serve } from "../_shared/setup.ts";
import { createTalkHandler } from "../_shared/talk.ts";

serve(createTalkHandler);
