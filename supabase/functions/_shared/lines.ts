import type { LocalText } from "../../../packages/types/src/index.ts";

// Fixed replies. Add a language only after a fluent speaker has checked it.
export const LINES = {
  notHeard: {
    "en-IN": "I could not hear you. Can you say that again?",
    "hi-IN": "मुझे सुनाई नहीं दिया। ज़रा फिर से बोलिए?",
    "kn-IN": "ನನಗೆ ಕೇಳಿಸಲಿಲ್ಲ. ಇನ್ನೊಮ್ಮೆ ಹೇಳ್ತೀರಾ?",
  },
  goodnight: {
    "en-IN": "Thank you for telling me. Good night! See you in the next pages.",
    "hi-IN": "बताने के लिए शुक्रिया। शुभ रात्रि! अगले पन्नों में मिलते हैं।",
    "kn-IN": "ಹೇಳಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದ. ಶುಭ ರಾತ್ರಿ! ಮುಂದಿನ ಪುಟಗಳಲ್ಲಿ ಸಿಗೋಣ.",
  },
  trustedAdult: {
    "en-IN": "Thank you for telling me. That sounds important. Please talk to a grown-up you trust about it now.",
    "hi-IN": "मुझे बताने के लिए शुक्रिया। यह ज़रूरी बात लगती है। इसके बारे में अभी किसी ऐसे बड़े से बात कीजिए जिस पर आपको भरोसा हो।",
    "kn-IN": "ನನಗೆ ಹೇಳಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದ. ಇದು ಮುಖ್ಯವಾದ ವಿಷಯ ಅನಿಸುತ್ತೆ. ನೀವು ನಂಬುವ ದೊಡ್ಡವರ ಹತ್ತಿರ ಈಗಲೇ ಇದರ ಬಗ್ಗೆ ಮಾತಾಡಿ.",
  },
} satisfies Record<string, LocalText>;

// Kept apart from LINES, so a language can be ready for talking before it is ready for word help.
export const UNKNOWN_WORD: LocalText = { "en-IN": "I do not know that word. Can you ask someone near you?" };
