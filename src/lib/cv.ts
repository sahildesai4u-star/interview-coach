import "server-only";
import { Unzip, UnzipInflate } from "fflate";

/** CVs are short: read at most this many PDF pages, and refuse Word files that expand beyond this size. */
const MAX_PDF_PAGES = 15;
const MAX_DOCX_UNZIPPED_BYTES = 25 * 1024 * 1024;
const MAX_TEXT_CHARS = 60_000;

const isPdf = (b: Uint8Array) => {
  // "%PDF-" must appear within the first 1 KB.
  const head = Buffer.from(b.subarray(0, 1024)).toString("latin1");
  return head.includes("%PDF-");
};
const isZip = (b: Uint8Array) => b.length > 4 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04;

/** Throws if the .docx (a zip) would expand past the limit. Stops inflating as soon as the limit is crossed. */
function assertDocxSize(buf: Uint8Array) {
  let total = 0;
  const unzip = new Unzip((file) => {
    file.ondata = (err, data) => {
      if (err) throw err;
      total += data.length;
      if (total > MAX_DOCX_UNZIPPED_BYTES) throw new Error("This Word file is too large to read. Please save it as a PDF and upload again.");
    };
    file.start();
  });
  unzip.register(UnzipInflate);
  unzip.push(buf, true);
}

/** Pulls plain text out of a PDF or Word CV. Checks the real file type (not just the name) before parsing. */
export async function extractCvText(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  const buf = new Uint8Array(await file.arrayBuffer());

  if (name.endsWith(".pdf")) {
    if (!isPdf(buf)) throw new Error("This file isn't a valid PDF. Please upload your CV as a PDF or Word (.docx) file.");
    try {
      const { getDocumentProxy } = await import("unpdf");
      const pdf = await getDocumentProxy(buf);
      const pages = Math.min(pdf.numPages, MAX_PDF_PAGES);
      let text = "";
      for (let i = 1; i <= pages && text.length < MAX_TEXT_CHARS; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        text += content.items.map((it) => ("str" in it ? it.str : "")).join(" ") + "\n";
      }
      return clean(text).slice(0, MAX_TEXT_CHARS);
    } catch {
      throw new Error("We couldn't open this PDF. If it is password-protected or damaged, save it again and upload.");
    }
  }

  if (name.endsWith(".docx")) {
    if (!isZip(buf)) throw new Error("This file isn't a valid Word (.docx) file. Please upload your CV as a PDF or Word (.docx) file.");
    try {
      assertDocxSize(buf);
    } catch (e) {
      const msg = (e as Error).message || "";
      throw new Error(msg.startsWith("This Word file") ? msg : "We couldn't open this Word file. Please save it again or upload a PDF.");
    }
    try {
      const mammoth = await import("mammoth");
      const { value } = await mammoth.extractRawText({ buffer: Buffer.from(buf) });
      return clean(value).slice(0, MAX_TEXT_CHARS);
    } catch {
      throw new Error("We couldn't open this Word file. Please save it again or upload a PDF.");
    }
  }

  throw new Error("Please upload your CV as a PDF or Word (.docx) file.");
}

function clean(t: string) {
  return t.replace(/\u0000/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}
