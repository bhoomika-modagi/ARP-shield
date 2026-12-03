import { describe, it, expect, vi, beforeEach } from 'vitest';
import { speechNarrator, speak, cancelSpeech } from './speech';

describe('speech utility', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('handles missing window.speechSynthesis gracefully', () => {
    // In jsdom without speechSynthesis, it should not throw
    expect(() => speak('Test message')).not.toThrow();
    expect(() => cancelSpeech()).not.toThrow();
  });

  it('calls cancel and speak when window.speechSynthesis is supported', () => {
    const mockCancel = vi.fn();
    const mockSpeak = vi.fn();
    const mockResume = vi.fn();

    class MockUtterance {
      text: string;
      rate: number = 1;
      pitch: number = 1;
      voice: any = null;
      onend: any = null;
      onerror: any = null;
      constructor(text: string) {
        this.text = text;
      }
    }

    vi.stubGlobal('SpeechSynthesisUtterance', MockUtterance);
    vi.stubGlobal('speechSynthesis', {
      cancel: mockCancel,
      speak: mockSpeak,
      resume: mockResume,
      paused: false,
      getVoices: () => [{ lang: 'en-US', name: 'Google US English' }],
    });

    expect(speechNarrator.isSupported()).toBe(true);

    speak('Warning. ARP storm detected.', 1.1);

    expect(mockCancel).toHaveBeenCalled();
    expect(mockSpeak).toHaveBeenCalledTimes(1);

    const callArg = mockSpeak.mock.calls[0][0];
    expect(callArg.text).toBe('Warning. ARP storm detected.');
    expect(callArg.rate).toBe(1.1);

    cancelSpeech();
    expect(mockCancel).toHaveBeenCalledTimes(2);

    vi.unstubAllGlobals();
  });
});
