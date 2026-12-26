import { scanReducer, initialScanState, SCAN_TIMING, FACE_TIMEOUT_MESSAGE, CAMERA_ERROR_MESSAGE, type ScanState } from '../src/core/scan';

function run(state: ScanState, events: Parameters<typeof scanReducer>[1][]) {
  return events.reduce(scanReducer, state);
}
const ticks = (n: number, dt = 0.5) => Array.from({ length: n }, () => ({ type: 'TICK' as const, dt }));
/** Answers the still request the moment the machine makes it, like a camera that works. */
function runWithCamera(state: ScanState, n: number, ok = true, dt = 0.5) {
  let s = state;
  for (let i = 0; i < n; i++) {
    s = scanReducer(s, { type: 'TICK', dt });
    if (s.stillStatus === 'requested') s = scanReducer(s, { type: 'STILL_RESULT', ok });
  }
  return s;
}

describe('scan state machine', () => {
  test('face phase waits for a face before advancing, even one found late', () => {
    let s = scanReducer(initialScanState, { type: 'START' });
    s = run(s, ticks(40));
    expect(s.phase).toBe('face');
    s = scanReducer(s, { type: 'FACE_DETECTED', detected: true });
    s = runWithCamera(s, SCAN_TIMING.faceSec * 2);
    expect(s.phase).toBe('finger');
  });

  test('finger timer only advances while covered, and completes at the target', () => {
    let s = scanReducer(initialScanState, { type: 'START' });
    s = scanReducer(s, { type: 'FACE_DETECTED', detected: true });
    s = runWithCamera(s, SCAN_TIMING.faceSec * 2);
    s = run(s, ticks(20));
    expect(s.fingerCovered).toBe(0);
    expect(s.guidance).toBe('fingerPlace');
    s = scanReducer(s, { type: 'FINGER_COVERAGE', covered: true, reason: 'ok' });
    s = scanReducer(s, { type: 'PPG_QUALITY', quality: 0.4 });
    s = run(s, ticks(SCAN_TIMING.fingerTargetSec * 2));
    expect(s.phase).toBe('voice');
    expect(s.totalProgress).toBeGreaterThan(0.84);
  });

  test('the first seconds of a pulse reading are not blamed on movement', () => {
    let s = scanReducer(initialScanState, { type: 'START' });
    s = scanReducer(s, { type: 'FACE_DETECTED', detected: true });
    s = runWithCamera(s, SCAN_TIMING.faceSec * 2);
    s = scanReducer(s, { type: 'FINGER_COVERAGE', covered: true, reason: 'ok' });
    s = run(s, ticks(24)); // 12 s covered, still too few beats for a quality reading
    expect(s.guidance).toBe('fingerHold');
    s = run(s, ticks(8)); // past the grace period with no usable signal
    expect(s.guidance).toBe('fingerSteady');
  });

  test('good quality lets the finger phase finish early', () => {
    let s = scanReducer(initialScanState, { type: 'START' });
    s = scanReducer(s, { type: 'FACE_DETECTED', detected: true });
    s = runWithCamera(s, SCAN_TIMING.faceSec * 2);
    s = scanReducer(s, { type: 'FINGER_COVERAGE', covered: true, reason: 'ok' });
    s = scanReducer(s, { type: 'PPG_QUALITY', quality: 0.85 });
    s = run(s, ticks(SCAN_TIMING.fingerMinSec * 2 + 1));
    expect(s.phase).toBe('voice');
  });

  test('saturated coverage gives press-lighter guidance', () => {
    let s = scanReducer(initialScanState, { type: 'START' });
    s = scanReducer(s, { type: 'FACE_DETECTED', detected: true });
    s = runWithCamera(s, SCAN_TIMING.faceSec * 2);
    s = scanReducer(s, { type: 'FINGER_COVERAGE', covered: false, reason: 'saturated' });
    s = scanReducer(s, { type: 'TICK', dt: 0.5 });
    expect(s.guidance).toBe('fingerPressLighter');
  });

  test('finger phase fails after the wall-clock cap and can be retried', () => {
    let s = scanReducer(initialScanState, { type: 'START' });
    s = scanReducer(s, { type: 'FACE_DETECTED', detected: true });
    s = runWithCamera(s, SCAN_TIMING.faceSec * 2);
    s = run(s, ticks(SCAN_TIMING.fingerMaxWallSec * 2 + 2));
    expect(s.phase).toBe('failed');
    expect(s.guidance).toBe('failedFinger');
    s = scanReducer(s, { type: 'RETRY_PHASE' });
    expect(s.phase).toBe('finger');
    expect(s.fingerWall).toBe(0);
  });

  test('voice phase completes with enough voiced audio and can be skipped', () => {
    let s = scanReducer(initialScanState, { type: 'START' });
    s = scanReducer(s, { type: 'FACE_DETECTED', detected: true });
    s = runWithCamera(s, SCAN_TIMING.faceSec * 2);
    s = scanReducer(s, { type: 'FINGER_COVERAGE', covered: true, reason: 'ok' });
    s = run(s, ticks(SCAN_TIMING.fingerTargetSec * 2));
    expect(s.phase).toBe('voice');
    s = scanReducer(s, { type: 'VOICE_PROGRESS', voicedSec: 3, level: 0.4 });
    s = run(s, ticks(SCAN_TIMING.voiceSec * 2));
    expect(s.phase).toBe('computing');
    s = scanReducer(s, { type: 'COMPUTED' });
    expect(s.phase).toBe('done');
    expect(s.totalProgress).toBe(1);

    let t = scanReducer(initialScanState, { type: 'START' });
    t = scanReducer(t, { type: 'FACE_DETECTED', detected: true });
    t = runWithCamera(t, SCAN_TIMING.faceSec * 2);
    t = scanReducer(t, { type: 'FINGER_COVERAGE', covered: true, reason: 'ok' });
    t = run(t, ticks(SCAN_TIMING.fingerTargetSec * 2));
    t = scanReducer(t, { type: 'SKIP_VOICE' });
    expect(t.phase).toBe('computing');
    expect(t.voiceSkipped).toBe(true);
  });
});

describe('scan failures and repeated events', () => {
  const toComputing = () => {
    let s = scanReducer(initialScanState, { type: 'START' });
    s = scanReducer(s, { type: 'FACE_DETECTED', detected: true });
    s = runWithCamera(s, SCAN_TIMING.faceSec * 2);
    s = scanReducer(s, { type: 'FINGER_COVERAGE', covered: true, reason: 'ok' });
    s = run(s, ticks(SCAN_TIMING.fingerTargetSec * 2));
    s = scanReducer(s, { type: 'VOICE_PROGRESS', voicedSec: 3, level: 0.4 });
    return run(s, ticks(SCAN_TIMING.voiceSec * 2));
  };

  test('a noisy pulse found while composing sends the person back to the pulse step', () => {
    let s = toComputing();
    expect(s.phase).toBe('computing');
    s = scanReducer(s, { type: 'FAIL', reason: 'too noisy' });
    expect(s.guidance).toBe('failedFinger');
    s = scanReducer(s, { type: 'RETRY_PHASE' });
    expect(s.phase).toBe('finger');
    expect(s.faceElapsed).toBeGreaterThanOrEqual(SCAN_TIMING.faceSec);
  });

  test('skipping the voice is not a way past a failed pulse reading', () => {
    let s = scanReducer(initialScanState, { type: 'START' });
    s = scanReducer(s, { type: 'FACE_DETECTED', detected: true });
    s = runWithCamera(s, SCAN_TIMING.faceSec * 2);
    s = scanReducer(s, { type: 'FAIL', reason: 'camera error' });
    expect(s.guidance).toBe('failedFinger');
    expect(scanReducer(s, { type: 'SKIP_VOICE' })).toBe(s);
  });

  test('an unchanged per-frame coverage reading returns the same state object', () => {
    let s = scanReducer(initialScanState, { type: 'START' });
    s = scanReducer(s, { type: 'FACE_DETECTED', detected: true });
    s = runWithCamera(s, SCAN_TIMING.faceSec * 2);
    const a = scanReducer(s, { type: 'FINGER_COVERAGE', covered: true, reason: 'ok' });
    expect(scanReducer(a, { type: 'FINGER_COVERAGE', covered: true, reason: 'ok' })).toBe(a);
  });

  test('a failure after the scan is done is ignored', () => {
    const done = scanReducer(toComputing(), { type: 'COMPUTED' });
    expect(scanReducer(done, { type: 'FAIL', reason: 'backgrounded' })).toBe(done);
  });

  describe('face step limits', () => {
    test('with no face for 25 seconds the step fails with light and framing guidance', () => {
      let s = scanReducer(initialScanState, { type: 'START' });
      s = run(s, ticks(SCAN_TIMING.faceMaxWallSec * 2 - 1));
      expect(s.phase).toBe('face');
      s = run(s, ticks(1));
      expect(s.phase).toBe('failed');
      expect(s.guidance).toBe('failedFace');
      expect(s.failure).toBe(FACE_TIMEOUT_MESSAGE);
      expect(s.failure).toMatch(/light/);
      expect(s.failure).toMatch(/center your face/);
    });

    test('a face timeout can be retried from a fresh face step', () => {
      let s = scanReducer(initialScanState, { type: 'START' });
      s = run(s, ticks(SCAN_TIMING.faceMaxWallSec * 2));
      s = scanReducer(s, { type: 'RETRY_PHASE' });
      expect(s.phase).toBe('face');
      expect(s.faceWall).toBe(0);
      expect(s.stillAttempts).toBe(0);
      expect(s.failure).toBeNull();
    });

    test('a face that only flickers in and out still times out', () => {
      let s = scanReducer(initialScanState, { type: 'START' });
      for (let i = 0; i < SCAN_TIMING.faceMaxWallSec * 2; i++) {
        s = scanReducer(s, { type: 'FACE_DETECTED', detected: i % 6 === 0 });
        s = runWithCamera(s, 1);
      }
      expect(s.phase).toBe('failed');
      expect(s.guidance).toBe('failedFace');
    });

    test('a camera error fails the face step with "Camera unavailable"', () => {
      let s = scanReducer(initialScanState, { type: 'START' });
      s = scanReducer(s, { type: 'CAMERA_ERROR' });
      expect(s.phase).toBe('failed');
      expect(s.guidance).toBe('failedCamera');
      expect(s.failure).toBe(CAMERA_ERROR_MESSAGE);
      s = scanReducer(s, { type: 'RETRY_PHASE' });
      expect(s.phase).toBe('face');
    });

    test('a camera error after the face step is ignored', () => {
      let s = scanReducer(initialScanState, { type: 'START' });
      s = scanReducer(s, { type: 'FACE_DETECTED', detected: true });
      s = runWithCamera(s, SCAN_TIMING.faceSec * 2);
      expect(s.phase).toBe('finger');
      expect(scanReducer(s, { type: 'CAMERA_ERROR' })).toBe(s);
    });
  });

  describe('reference still', () => {
    const framed = () => scanReducer(scanReducer(initialScanState, { type: 'START' }), { type: 'FACE_DETECTED', detected: true });

    test('the still is asked for once the face is steady', () => {
      let s = run(framed(), ticks(SCAN_TIMING.stillAfterSec * 2));
      expect(s.stillStatus).toBe('requested');
      expect(s.stillAttempts).toBe(1);
      s = scanReducer(s, { type: 'STILL_RESULT', ok: true });
      expect(s.stillStatus).toBe('captured');
    });

    test('a failed still is retried once, then the scan goes on without a photo', () => {
      let s = run(framed(), ticks(SCAN_TIMING.stillAfterSec * 2));
      s = scanReducer(s, { type: 'STILL_RESULT', ok: false });
      expect(s.stillStatus).toBe('idle');
      s = run(s, ticks(1));
      expect(s.stillStatus).toBe('requested');
      expect(s.stillAttempts).toBe(2);
      s = scanReducer(s, { type: 'STILL_RESULT', ok: false });
      expect(s.stillStatus).toBe('missing');
      s = run(s, ticks(SCAN_TIMING.faceSec * 2));
      expect(s.phase).toBe('finger');
      expect(s.stillAttempts).toBe(2);
    });

    test('one retry is enough when it works', () => {
      let s = run(framed(), ticks(SCAN_TIMING.stillAfterSec * 2));
      s = scanReducer(s, { type: 'STILL_RESULT', ok: false });
      s = runWithCamera(s, SCAN_TIMING.faceSec * 2);
      expect(s.phase).toBe('finger');
      expect(s.stillStatus).toBe('captured');
      expect(s.stillAttempts).toBe(2);
    });

    test('the face step waits for a still that is still on its way', () => {
      let s = run(framed(), ticks(SCAN_TIMING.faceSec * 2));
      expect(s.stillStatus).toBe('requested');
      expect(s.phase).toBe('face');
      s = scanReducer(s, { type: 'STILL_RESULT', ok: true });
      s = run(s, ticks(1));
      expect(s.phase).toBe('finger');
    });

    test('a still that never answers does not block the scan past the face limit', () => {
      let s = run(framed(), ticks(SCAN_TIMING.faceMaxWallSec * 2));
      expect(s.phase).toBe('finger');
      expect(s.stillStatus).toBe('missing');
    });

    test('a late still result after the face step is ignored', () => {
      let s = runWithCamera(framed(), SCAN_TIMING.faceSec * 2);
      expect(scanReducer(s, { type: 'STILL_RESULT', ok: false })).toBe(s);
    });
  });
});
