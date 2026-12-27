export type Recording = { name: string; read: () => Promise<Blob>; remove: () => void };

// One opened microphone. `close` always turns it off.
export type Microphone = { record: () => void; close: () => Promise<Recording | null> };

type Options = { open: () => Promise<Microphone>; shortestMs: number; now?: () => number };

// Starts and stops run one after the other, so quick taps can never leave a microphone on.
export function createHoldToRecord({ open, shortestMs, now = Date.now }: Options) {
  let last: Promise<unknown> = Promise.resolve();
  let active: { microphone: Microphone; since: number } | null = null;
  let isHeld = false;

  const inTurn = <Result>(task: () => Promise<Result>): Promise<Result> => {
    const result = last.then(task);
    last = result.catch(() => {});
    return result;
  };

  const close = async (): Promise<Recording | null> => {
    if (!active) return null;
    const { microphone, since } = active;
    active = null;
    const recording = await microphone.close();
    if (recording && now() - since < shortestMs) {
      recording.remove();
      return null;
    }
    return recording;
  };

  const stop = () => {
    isHeld = false;
    return inTurn(close);
  };

  return {
    start(): Promise<void> {
      isHeld = true;
      return inTurn(async () => {
        if (active || !isHeld) return;
        const microphone = await open();
        if (!isHeld) {
          (await microphone.close())?.remove();
          return;
        }
        microphone.record();
        active = { microphone, since: now() };
      });
    },
    // Null when the button was only tapped.
    stop,
    async discard(): Promise<void> {
      (await stop())?.remove();
    },
  };
}
