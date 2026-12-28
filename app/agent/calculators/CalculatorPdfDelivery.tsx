"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type PdfDocument = { blob: Blob; filename: string };
type PdfMessage = { type?: string; blob?: unknown; filename?: unknown };

const MAX_PDF_BYTES = 80 * 1024 * 1024;

function safePdfFilename(raw: string): string {
  const cleaned = raw.replace(/[\/\\:*?"<>|\u0000-\u001f]/g, "-").slice(0, 190);
  return cleaned.toLowerCase().endsWith(".pdf") ? cleaned : cleaned + ".pdf";
}

function proposalPdfFilename(raw: string, reportTitle = "", now = new Date()): string {
  // Date from the PDF-generation timestamp, displayed in Bangkok time.
  const timestamp = raw.match(/-(\d{13})\.pdf$/i);
  const generatedAt = timestamp ? new Date(Number(timestamp[1])) : now;
  const date = Number.isFinite(generatedAt.getTime()) ? generatedAt : now;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(date);
  const part = (type: string) => parts.find(p => p.type === type)?.value || "";
  const day = [part("year"), part("month"), part("day")].join("-");

  // Match only the known product prefix; never copy customer names or versions.
  const prefixes: Record<string, string> = {
    "paylife-plus": "20Pay Life Plus",
    "20paylife": "20Pay Life",
    "pay20happy": "20PL + Health Happy",
    "pay20saver": "20PL + Health Saver",
    "ci-procare": "CI ProCare",
    "ci-supercare": "CI SuperCare",
    "excellent": "Excellent",
    "pay25": "15 Pay 25",
    "5pay10": "AIA 5Pay10",
    "saving-sure": "Saving Sure",
    "annuityfix": "Annuity Fix",
    "annuitysure": "Annuity Sure",
    "legacy-prestige-plus": "AIA Legacy Prestige Plus",
  };
  const normalized = raw.toLowerCase();
  let plan = Object.entries(prefixes).find(([prefix]) =>
    normalized.startsWith("royal-partner-" + prefix + "-")
  )?.[1] || "ใบข้อเสนอแบบประกัน";

  // The old filenames omit these variants. Read the actual rendered report title.
  if (normalized.startsWith("royal-partner-term-")) {
    const duration = reportTitle.match(/\bTerm\s+(5|10|15|20)\b/i)?.[1];
    plan = duration ? `AIA Term ${duration}` : "AIA Term";
  } else if (normalized.startsWith("royal-partner-plus-health-")) {
    const health = reportTitle.match(/Health\s+(Happy|Saver)/i)?.[1]?.toLowerCase();
    plan = health === "happy" ? "20Pay Life Plus + Health Happy"
      : health === "saver" ? "20Pay Life Plus + Health Saver" : "20Pay Life Plus + Health";
  }
  return safePdfFilename(`${plan}_${day}.pdf`);
}

export default function CalculatorPdfDelivery({savingSureEducation=false,savingSureEducationVisible=false}:{savingSureEducation?:boolean,savingSureEducationVisible?:boolean} = {}) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const urlRef = useRef<string | null>(null);
  const [document, setDocument] = useState<PdfDocument | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [isLineBrowser, setIsLineBrowser] = useState(false);
  const [copyNotice, setCopyNotice] = useState("");

  useEffect(() => {
    setIsLineBrowser(/(?:^|\W)LINE\//i.test(navigator.userAgent));
  }, []);

  async function copyPageLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopyNotice("คัดลอกลิงก์แล้ว เปิด Safari แล้ววางลิงก์เพื่อใช้งาน");
    } catch {
      setCopyNotice("คัดลอกอัตโนมัติไม่ได้ กรุณาใช้เมนูแชร์ของ LINE เพื่อคัดลอกลิงก์");
    }
  }

  const pdfUrl = useCallback((blob: Blob) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    const url = URL.createObjectURL(blob);
    urlRef.current = url;
    return url;
  }, []);

  useEffect(() => {
    const receivePdf = (event: MessageEvent<PdfMessage>) => {
      if (event.origin !== window.location.origin ||
          event.source !== frameRef.current?.contentWindow) return;

      const data = event.data;
      if (!data || data.type !== "royal-partner:pdf-ready") return;

      const blob = data.blob;
      if (!(blob instanceof Blob) || blob.type !== "application/pdf" ||
          blob.size === 0 || blob.size > MAX_PDF_BYTES ||
          typeof data.filename !== "string") {
        setNotice("ไฟล์ PDF ไม่ถูกต้อง กรุณาลองสร้างใบสรุปอีกครั้ง");
        return;
      }

      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current);
        urlRef.current = null;
      }
      // The iframe is same-origin and already contains the generated report.
      // Read only its plan title for legacy filenames missing the plan variant.
      let reportTitle = "";
      try {
        reportTitle = frameRef.current?.contentDocument
          ?.querySelector(".rp-preview-pdf-source .rp-report-title")?.textContent || "";
      } catch {
        // Fall back to the known original filename prefix.
      }
      setDocument({ blob, filename: proposalPdfFilename(data.filename, reportTitle) });
      setNotice("");
      setBusy(false);
    };

    window.addEventListener("message", receivePdf);
    return () => {
      window.removeEventListener("message", receivePdf);
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    };
  }, []);

  function closeDialog() {
    setDocument(null);
    setNotice("");
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
  }

  function downloadPdf() {
    if (!document) return;
    try {
      // iOS Safari sometimes opens a PDF Blob in a viewer instead of downloading it.
      // Only the download copy uses octet-stream; the original PDF remains intact
      // for LINE/Mail file sharing and keeps the .pdf filename.
      const appleTouch =
        /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const downloadBlob = appleTouch
        ? new Blob([document.blob], { type: "application/octet-stream" })
        : document.blob;
      const url = pdfUrl(downloadBlob);
      const anchor = window.document.createElement("a");
      anchor.href = url;
      anchor.download = document.filename;
      anchor.style.display = "none";
      window.document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setNotice("");
    } catch (error) {
      console.error("PDF download error:", error);
      setNotice("ดาวน์โหลดไม่สำเร็จ กรุณาลองใหม่ หรือส่งไฟล์ผ่าน LINE / อีเมล");
    }
  }

  async function sharePdf() {
    if (!document || busy) return;
    if (!navigator.share || typeof File === "undefined") {
      setNotice("อุปกรณ์นี้ไม่มีเมนูแชร์ไฟล์ กรุณาใช้ “ดาวน์โหลด PDF” แล้วส่งผ่าน LINE หรืออีเมลจากแอปโดยตรง");
      return;
    }

    const file = new File([document.blob], document.filename, { type: "application/pdf" });
    if (navigator.canShare && !navigator.canShare({ files: [file] })) {
      setNotice("เบราว์เซอร์นี้ไม่รองรับการแชร์ไฟล์ PDF กรุณาใช้ “ดาวน์โหลด PDF” แทน");
      return;
    }

    setBusy(true);
    setNotice("");
    try {
      // Attach a human-readable message alongside the actual PDF file.
      // The receiving app (including LINE) controls whether it displays
      // the text; iPad/LINE device-level verification is still required.
      await navigator.share({
        files: [file],
        title: "ใบสรุปกรมธรรม์",
        text: "ใบข้อเสนอแบบประกัน",
      });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setNotice("เมนูแชร์ไม่พร้อมใช้งาน กรุณาใช้ “ดาวน์โหลด PDF” แล้วแชร์ไฟล์จากอุปกรณ์แทน");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {isLineBrowser && (
        <aside role="note" style={{ border: "1px solid #D9B96B", background: "#FFF8E7", color: "#302A1D", borderRadius: 10, padding: 16, marginBottom: 14, fontFamily: "system-ui, sans-serif", lineHeight: 1.6 }}>
          <strong>คุณกำลังเปิดเว็บไซต์ผ่าน LINE</strong>
          <p style={{ margin: "6px 0 10px", fontSize: 14 }}>เบราว์เซอร์ใน LINE อาจดาวน์โหลดหรือแชร์ PDF ไม่สำเร็จ แนะนำให้เปิดเว็บไซต์ใน Safari หรือ Chrome แทน</p>
          <p style={{ margin: "0 0 10px", fontSize: 13 }}>วิธีใช้งาน: คัดลอกลิงก์ → เปิด Safari หรือ Chrome → วางลิงก์แล้วเข้าใช้งาน</p>
          <button type="button" onClick={copyPageLink} style={{ ...secondaryButton, padding: "9px 14px", background: "#FFFFFF" }}>คัดลอกลิงก์เว็บไซต์</button>
          {copyNotice && <p role="status" style={{ margin: "8px 0 0", fontSize: 13 }}>{copyNotice}</p>}
        </aside>
      )}
      <iframe
        ref={frameRef}
        title="เครื่องมือคำนวณและจัดทำใบสรุปประกอบการเสนอขาย"
        src={savingSureEducation ? "/illustrations/royal_partners_illustration_tool.html?savingSureEducation=1&v=saving-sure-menu-20261228" : savingSureEducationVisible ? "/illustrations/royal_partners_illustration_tool.html?savingSureEducation=locked&v=saving-sure-menu-20261228" : "/illustrations/royal_partners_illustration_tool.html"}
        sandbox="allow-scripts allow-downloads allow-same-origin allow-modals allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="no-referrer"
        style={{
          display: "block", width: "100%", maxWidth: "100%", boxSizing: "border-box",
          height: "max(1100px, 90dvh)", border: "1px solid #D9D2BF", background: "#FFFDF8"
        }}
      />

      {document && (
        <div
          role="presentation"
          style={{
            position: "fixed", inset: 0, zIndex: 2000, background: "rgba(10,20,35,.65)",
            display: "flex", justifyContent: "center", alignItems: "center", padding: 16
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="บันทึกหรือแชร์ PDF"
            style={{
              width: "100%", maxWidth: 440, borderRadius: 12, padding: 22,
              background: "#FFFDF8", color: "#0F1B2E", boxShadow: "0 18px 70px #0005",
              fontFamily: "system-ui, sans-serif"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <h2 style={{ fontSize: 20, margin: 0 }}>ไฟล์ PDF พร้อมใช้งาน</h2>
              <button type="button" onClick={closeDialog} aria-label="ปิด" style={{
                border: "1px solid #D9D2BF", borderRadius: 8, background: "transparent",
                cursor: "pointer", padding: "8px 12px"
              }}>ปิด</button>
            </div>
            <p style={{ overflowWrap: "anywhere", fontSize: 12, color: "#5D6470" }}>{document.filename}</p>
            {isLineBrowser && <p role="note" style={{ padding: 10, borderRadius: 8, background: "#FFF1D5", fontSize: 13, lineHeight: 1.5 }}>เปิดผ่าน LINE อาจดาวน์โหลด PDF ไม่ได้ กรุณาคัดลอกลิงก์จากคำแนะนำด้านบนแล้วเปิดใน Safari หรือ Chrome</p>}
            <div style={{ display: "grid", gap: 10 }}>
              <div style={{ display: "grid", gap: 4 }}>
                <button type="button" onClick={downloadPdf} style={primaryButton}>
                  ดาวน์โหลด PDF
                </button>
                <p style={actionHint}>บันทึกใบสรุปเป็นไฟล์ PDF ลงในอุปกรณ์</p>
              </div>
              <div style={{ display: "grid", gap: 4 }}>
                <button type="button" onClick={sharePdf} disabled={busy} style={secondaryButton}>
                  {busy ? "กำลังเปิดเมนูแชร์..." : "ส่งผ่าน LINE / อีเมล"}
                </button>
                <p style={actionHint}>ส่งไฟล์ PDF พร้อมข้อความให้ลูกค้าผ่าน LINE หรืออีเมล</p>
              </div>
            </div>
            <p style={{ fontSize: 12, color: "#5D6470", marginBottom: 0, lineHeight: 1.6 }}>
              <strong>หมายเหตุสำหรับอีเมล:</strong> ก่อนกดส่ง กรุณาตั้งหัวข้ออีเมลให้ชัดเจน
              เช่น “ใบสรุปข้อเสนอแบบประกัน — Royal Partner” และตรวจสอบว่าแนบไฟล์ PDF แล้ว
            </p>
            {notice && <p role="status" style={{ fontSize: 12, color: "#7A2E2E", lineHeight: 1.6 }}>{notice}</p>}
          </section>
        </div>
      )}
    </>
  );
}

const primaryButton = {
  border: 0, borderRadius: 8, background: "#B8985A", color: "#0F1B2E",
  fontSize: 15, padding: "13px 16px", fontWeight: 700, cursor: "pointer"
} as const;

const secondaryButton = {
  border: "1px solid #B8985A", borderRadius: 8, background: "#FFFDF8", color: "#0F1B2E",
  fontSize: 15, padding: "13px 16px", fontWeight: 600, cursor: "pointer"
} as const;

const actionHint = {
  margin: 0, fontSize: 12, lineHeight: 1.5, color: "#5D6470", textAlign: "center"
} as const;
