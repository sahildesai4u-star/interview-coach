"use client";

/* Records one spoken answer so it can be transcribed on the server when the browser's live captions fail.
   Only used when the server has transcription switched on; otherwise audio never leaves the device. */

function pickType() {
  if (typeof MediaRecorder === "undefined") return "";
  for (const t of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]) {
    if (MediaRecorder.isTypeSupported(t)) return t;
  }
  return "";
}

export class AnswerRecorder {
  private rec: MediaRecorder | null = null;
  private chunks: Blob[] = [];

  start(stream: MediaStream) {
    try {
      const audio = new MediaStream(stream.getAudioTracks());
      const type = pickType();
      this.rec = new MediaRecorder(audio, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 32000 });
      this.chunks = [];
      this.rec.ondataavailable = (e) => {
        if (e.data && e.data.size) this.chunks.push(e.data);
      };
      this.rec.start(1000);
      return true;
    } catch {
      this.rec = null;
      return false;
    }
  }

  /** Stops and returns the recording, or null if nothing usable was captured. */
  stop(): Promise<Blob | null> {
    const rec = this.rec;
    this.rec = null;
    if (!rec || rec.state === "inactive") return Promise.resolve(this.build(rec?.mimeType));
    return new Promise((resolve) => {
      const t = setTimeout(() => resolve(this.build(rec.mimeType)), 1500);
      rec.onstop = () => {
        clearTimeout(t);
        resolve(this.build(rec.mimeType));
      };
      try {
        rec.stop();
      } catch {
        clearTimeout(t);
        resolve(this.build(rec.mimeType));
      }
    });
  }

  private build(type?: string) {
    const blob = new Blob(this.chunks, { type: type || "audio/webm" });
    this.chunks = [];
    return blob.size > 800 ? blob : null;
  }
}
