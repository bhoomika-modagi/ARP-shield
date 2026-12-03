/**
 * Browser Speech Synthesis (Web Speech API) helper for Voice Narration.
 * Prevents audio overlap and handles Chromium garbage collection quirks.
 */

let activeUtterance: SpeechSynthesisUtterance | null = null;

export const speechNarrator = {
  isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    );
  },

  /**
   * Cancels any ongoing speech immediately.
   */
  cancel(): void {
    if (this.isSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Safe fallback in non-standard environments
      }
    }
    activeUtterance = null;
  },

  /**
   * Speaks the provided text with the specified speech rate.
   * Cancels any ongoing speech first to ensure messages never overlap.
   */
  speak(text: string, rate: number = 1.1): void {
    if (!this.isSupported() || !text) {
      return;
    }

    try {
      this.cancel();

      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = rate;
      utterance.pitch = 1.0;

      // Select an English voice if available
      const voices = window.speechSynthesis.getVoices?.() || [];
      const englishVoice =
        voices.find(
          (v) =>
            v.lang.startsWith('en') &&
            (v.name.includes('Natural') ||
              v.name.includes('Google') ||
              v.name.includes('Samantha') ||
              v.name.includes('Daniel') ||
              v.default)
        ) || voices.find((v) => v.lang.startsWith('en'));

      if (englishVoice) {
        utterance.voice = englishVoice;
      }

      // Store reference to prevent Chromium garbage collection from cutting speech short
      activeUtterance = utterance;
      utterance.onend = () => {
        if (activeUtterance === utterance) {
          activeUtterance = null;
        }
      };
      utterance.onerror = () => {
        if (activeUtterance === utterance) {
          activeUtterance = null;
        }
      };

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('Speech synthesis failed:', err);
    }
  },
};

export const speak = (text: string, rate: number = 1.1): void => {
  speechNarrator.speak(text, rate);
};

export const cancelSpeech = (): void => {
  speechNarrator.cancel();
};
