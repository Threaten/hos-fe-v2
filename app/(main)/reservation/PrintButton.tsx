"use client";

/** Saves the confirmation letter as a PDF or prints it (the browser's print dialog) */
export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="text-[0.875rem] tracking-[0.08em] uppercase px-[18px] py-2.5 border cursor-pointer"
      style={{ background: "var(--letter-pen)", borderColor: "var(--letter-pen)", color: "var(--paper)" }}
    >
      Save or print / <span lang="vi">Lưu hoặc in</span>
    </button>
  );
}
