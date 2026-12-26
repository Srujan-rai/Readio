import { serve } from "../_shared/setup.ts";
import { createPagePhotoHandler } from "../_shared/pagePhoto.ts";

serve(createPagePhotoHandler);
