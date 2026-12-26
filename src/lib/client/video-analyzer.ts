"use client";

/* Body-language analysis on the device with MediaPipe. Video never leaves the browser — only numbers are sent. */

import type { FaceLandmarker, PoseLandmarker } from "@mediapipe/tasks-vision";

const WASM = "/mediapipe";
const FACE_MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const POSE_MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

let models: Promise<{ face: FaceLandmarker; pose: PoseLandmarker | null }> | null = null;

export function loadVisionModels() {
  if (!models) {
    models = (async () => {
      const vision = await import("@mediapipe/tasks-vision");
      const files = await vision.FilesetResolver.forVisionTasks(WASM);
      // Try the phone's GPU first; fall back to CPU on devices that don't support it.
      const withFallback = async <T,>(make: (delegate: "GPU" | "CPU") => Promise<T>) => {
        try {
          return await make("GPU");
        } catch {
          return await make("CPU");
        }
      };
      const face = await withFallback((delegate) =>
        vision.FaceLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: FACE_MODEL, delegate },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFaceBlendshapes: true,
        }),
      );
      let pose: PoseLandmarker | null = null;
      try {
        pose = await withFallback((delegate) =>
          vision.PoseLandmarker.createFromOptions(files, {
            baseOptions: { modelAssetPath: POSE_MODEL, delegate },
            runningMode: "VIDEO",
            numPoses: 1,
          }),
        );
      } catch (e) {
        console.warn("Pose model unavailable", e);
      }
      return { face, pose };
    })();
    models.catch(() => {
      models = null;
    });
  }
  return models;
}

type P = { x: number; y: number; visibility?: number };

export class VideoAnalyzer {
  private timer: ReturnType<typeof setInterval> | null = null;
  private frames = 0;
  private faceFrames = 0;
  private eyeFrames = 0;
  private smileFrames = 0;
  private blinks = 0;
  private blinking = false;
  private headMoves: number[] = [];
  private lastNose: P | null = null;
  private poseFrames = 0;
  private uprightFrames = 0;
  private tilts: number[] = [];
  private handFrames = 0;
  private wristMoves: number[] = [];
  private lastWrists: (P | null)[] = [null, null];
  private t0 = 0;
  private lastTs = 0;
  private stopped = false;
  public live = { eyeContact: true, upright: true, face: true };

  constructor(private video: HTMLVideoElement) {}

  async start() {
    const { face, pose } = await loadVisionModels();
    if (this.stopped) return; // the files arrived after this answer was already finished
    this.t0 = performance.now();
    this.timer = setInterval(() => {
      const v = this.video;
      if (v.readyState < 2 || !v.videoWidth) return;
      let ts = performance.now();
      if (ts <= this.lastTs) ts = this.lastTs + 1;
      this.lastTs = ts;
      this.frames++;
      try {
        this.onFace(face.detectForVideo(v, ts));
        if (pose && this.frames % 2 === 0) this.onPose(pose.detectForVideo(v, ts).landmarks?.[0] as P[] | undefined);
      } catch {
        /* skip frame */
      }
    }, 160);
  }

  private onFace(res: ReturnType<FaceLandmarker["detectForVideo"]>) {
    const lm = res.faceLandmarks?.[0] as P[] | undefined;
    if (!lm) {
      this.live.face = false;
      this.live.eyeContact = false;
      return;
    }
    this.faceFrames++;
    this.live.face = true;
    const bs: Record<string, number> = {};
    for (const c of res.faceBlendshapes?.[0]?.categories || []) bs[c.categoryName] = c.score;

    const nose = lm[1];
    const le = lm[33];
    const re = lm[263];
    const eyeDist = Math.hypot(re.x - le.x, re.y - le.y) || 0.0001;
    const mid = { x: (le.x + re.x) / 2, y: (le.y + re.y) / 2 };
    const yaw = (nose.x - mid.x) / eyeDist; // ~0 when facing camera
    const pitch = (nose.y - mid.y) / eyeDist; // ~0.5-0.8 when level
    const gazeAway = Math.max(
      bs.eyeLookOutLeft || 0, bs.eyeLookOutRight || 0, bs.eyeLookInLeft || 0, bs.eyeLookInRight || 0,
      bs.eyeLookUpLeft || 0, bs.eyeLookUpRight || 0,
    );
    const lookDown = Math.max(bs.eyeLookDownLeft || 0, bs.eyeLookDownRight || 0);
    const looking = Math.abs(yaw) < 0.22 && pitch > 0.3 && pitch < 1.05 && gazeAway < 0.55 && lookDown < 0.6;
    if (looking) this.eyeFrames++;
    this.live.eyeContact = looking;

    if (((bs.mouthSmileLeft || 0) + (bs.mouthSmileRight || 0)) / 2 > 0.35) this.smileFrames++;

    const blink = ((bs.eyeBlinkLeft || 0) + (bs.eyeBlinkRight || 0)) / 2 > 0.5;
    if (blink && !this.blinking) this.blinks++;
    this.blinking = blink;

    if (this.lastNose) this.headMoves.push(Math.hypot(nose.x - this.lastNose.x, nose.y - this.lastNose.y) / eyeDist);
    this.lastNose = nose;
  }

  private onPose(lm?: P[]) {
    if (!lm) return;
    const ls = lm[11];
    const rs = lm[12];
    const nose = lm[0];
    if ((ls.visibility ?? 1) < 0.5 || (rs.visibility ?? 1) < 0.5) return;
    this.poseFrames++;
    const width = Math.hypot(rs.x - ls.x, rs.y - ls.y) || 0.0001;
    const tilt = Math.abs((Math.atan2(rs.y - ls.y, rs.x - ls.x) * 180) / Math.PI);
    const tiltDeg = Math.min(tilt, Math.abs(180 - tilt));
    this.tilts.push(tiltDeg);
    const lift = ((ls.y + rs.y) / 2 - nose.y) / width; // head height above shoulders
    const upright = lift > 0.38 && tiltDeg < 8;
    if (upright) this.uprightFrames++;
    this.live.upright = upright;

    const wrists = [lm[15], lm[16]];
    let visible = false;
    wrists.forEach((w, i) => {
      const ok = (w.visibility ?? 0) > 0.5 && w.y < 1 && w.y > 0;
      if (ok) {
        visible = true;
        const last = this.lastWrists[i];
        if (last) this.wristMoves.push(Math.hypot(w.x - last.x, w.y - last.y) / width);
        this.lastWrists[i] = w;
      } else this.lastWrists[i] = null;
    });
    if (visible) this.handFrames++;
  }

  stop(): Record<string, number> {
    this.stopped = true;
    if (this.timer) clearInterval(this.timer);
    if (this.frames < 5) return {}; // nothing was measured, so report nothing rather than zeros
    const mins = (performance.now() - this.t0) / 60000;
    const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
    const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
    const r = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
    const out: Record<string, number> = {
      face_visible_pct: pct(this.faceFrames, this.frames),
      eye_contact_pct: pct(this.eyeFrames, this.faceFrames),
      smile_pct: pct(this.smileFrames, this.faceFrames),
      blink_rate_per_min: Math.round(this.blinks / Math.max(mins, 0.1)),
      head_movement: r(Math.min(1, avg(this.headMoves) / 0.08)),
    };
    if (this.poseFrames > 3) {
      out.upright_pct = pct(this.uprightFrames, this.poseFrames);
      out.shoulder_tilt_deg = r(avg(this.tilts), 1);
      out.hand_visible_pct = pct(this.handFrames, this.poseFrames);
      out.gesture_activity = r(Math.min(1, avg(this.wristMoves) / 0.1));
    }
    return out;
  }
}
