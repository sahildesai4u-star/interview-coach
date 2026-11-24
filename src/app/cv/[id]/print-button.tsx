"use client";

export default function PrintButton() {
  return (
    <button className="btn-ghost" onClick={() => window.print()}>
      Save as PDF
    </button>
  );
}
