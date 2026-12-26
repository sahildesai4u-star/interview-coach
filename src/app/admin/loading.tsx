/** Shown only when a page takes a moment: the outline of a page, so nothing jumps when it arrives. */
export default function Loading() {
  return <div className="wait" aria-busy="true" aria-label="Loading"><i style={{ width: "38%", height: 40 }} /><i style={{ height: 150 }} /><i style={{ height: 260 }} /></div>;
}
