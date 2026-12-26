import * as QRCode from 'qrcode';
import type { A4DocumentPayload } from './document-engine';
import {
  formatDateBn,
  formatNumberBn,
  formatRefNoBn,
  numberToWordsBengali,
  toBengaliDigits,
  translateCategoryBn,
  translateItemNameToBn,
  translateItemNameToEn,
  translateStatusBn,
  translateUnitBn,
} from './plumbing-catalog';

export interface A4PdfExportOptions {
  filename: string;
  refNo: string;
  checksum: string;
  title?: string;
  language?: 'bn' | 'en';
  verifyUrl?: string;
  scale?: number;
}

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const A4_CSS_WIDTH_PX = 794; // 210mm @ 96 DPI

function escapeHtml(raw: string): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function waitForAssetsReady(root: HTMLElement): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      /* ignore font readiness errors */
    }
  }
  const imgs = Array.from(root.querySelectorAll('img'));
  await Promise.all(
    imgs.map(async (img) => {
      if (!img.complete) {
        await new Promise<void>((resolve) => {
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
          setTimeout(done, 2500);
        });
      }
      if (typeof img.decode === 'function') {
        try {
          await img.decode();
        } catch {
          /* ignore decode issues */
        }
      }
    }),
  );
}

/**
 * Collects safe vertical Y break points (in CSS pixels relative to root)
 * at the bottom/top edges of table rows and [data-pdf-block] sections so
 * multi-page A4 exports never slice text lines in half.
 */
function collectSafeBreakOffsets(root: HTMLElement): number[] {
  const rootRect = root.getBoundingClientRect();
  const breaks = new Set<number>([0]);
  const blocks = root.querySelectorAll('tr, [data-pdf-block]');
  blocks.forEach((node) => {
    const r = node.getBoundingClientRect();
    const top = Math.round(r.top - rootRect.top);
    const bottom = Math.round(r.bottom - rootRect.top);
    if (top > 0) breaks.add(top);
    if (bottom > 0) breaks.add(bottom);
  });
  breaks.add(Math.round(root.scrollHeight));
  return Array.from(breaks).sort((a, b) => a - b);
}

function buildPageSlices(totalHeightPx: number, pageHeightPx: number, safeBreaks: number[]): { startY: number; endY: number }[] {
  if (totalHeightPx <= pageHeightPx + 6) {
    return [{ startY: 0, endY: totalHeightPx }];
  }
  const slices: { startY: number; endY: number }[] = [];
  let cursor = 0;
  let guard = 0;
  while (cursor < totalHeightPx - 4 && guard < 30) {
    guard++;
    const idealEnd = cursor + pageHeightPx;
    if (idealEnd >= totalHeightPx - 4) {
      slices.push({ startY: cursor, endY: totalHeightPx });
      break;
    }
    // Pick the largest safe break inside [cursor + 180, idealEnd]
    let chosen = idealEnd;
    for (let i = safeBreaks.length - 1; i >= 0; i--) {
      const b = safeBreaks[i];
      if (b <= idealEnd && b > cursor + Math.round(pageHeightPx * 0.45)) {
        chosen = b;
        break;
      }
    }
    slices.push({ startY: cursor, endY: chosen });
    cursor = chosen;
  }
  return slices;
}

/**
 * Automated high-resolution print-ready A4 PDF exporter for any `.a4-sheet` DOM node.
 * Preserves 300-DPI capture scale, avoids row splitting across A4 pages, and stamps
 * page security watermarks, verification footer metadata, and QR authenticity data.
 */
export async function exportElementToA4Pdf(el: HTMLElement, opts: A4PdfExportOptions): Promise<void> {
  if (typeof window === 'undefined') return;

  await waitForAssetsReady(el);

  const safeBreaks = collectSafeBreakOffsets(el);
  const rootWidthPx = Math.max(el.scrollWidth || A4_CSS_WIDTH_PX, A4_CSS_WIDTH_PX);
  const rootHeightPx = Math.max(el.scrollHeight, 1122);
  const pageHeightCssPx = Math.floor((rootWidthPx * A4_HEIGHT_MM) / A4_WIDTH_MM);

  const [{ jsPDF }, html2canvasMod] = await Promise.all([import('jspdf'), import('html2canvas')]);
  const html2canvas = html2canvasMod.default;

  const targetScale = opts.scale ?? 3;
  let canvas: HTMLCanvasElement;
  try {
    canvas = await html2canvas(el, {
      scale: targetScale,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: rootWidthPx,
    });
  } catch {
    // Graceful fallback if browser canvas memory is constrained on huge documents
    canvas = await html2canvas(el, {
      scale: 2.25,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: rootWidthPx,
    });
  }

  const pxRatio = canvas.height / rootHeightPx;
  const usablePageHeightCssPx = pageHeightCssPx - 26; // reserve 7mm bottom vector security bar on multi-page
  const slices =
    rootHeightPx <= pageHeightCssPx + 8
      ? [{ startY: 0, endY: rootHeightPx }]
      : buildPageSlices(rootHeightPx, usablePageHeightCssPx, safeBreaks);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
    precision: 16,
  });

  pdf.setProperties({
    title: opts.title || `SOHEL ENTERPRISE - ${opts.refNo}`,
    subject: `Official Authenticated A4 Document (${opts.refNo})`,
    author: 'SOHEL ENTERPRISE (মেসার্স সোহেল এন্টারপ্রাইজ)',
    keywords: `SOHEL ENTERPRISE, ${opts.refNo}, ${opts.checksum}, A4, QR Verified`,
    creator: 'SOHEL ENTERPRISE ERP Automated A4 Exporter',
  });

  const verifyUrl = opts.verifyUrl || `${window.location.origin}/verify?ref=${encodeURIComponent(opts.refNo)}`;
  let miniQrDataUrl = '';
  if (slices.length > 1) {
    try {
      miniQrDataUrl = await QRCode.toDataURL(verifyUrl, { width: 180, margin: 1, errorCorrectionLevel: 'M' });
    } catch {
      miniQrDataUrl = '';
    }
  }

  const sliceCanvas = document.createElement('canvas');
  const sliceCtx = sliceCanvas.getContext('2d');

  slices.forEach((slice, idx) => {
    if (idx > 0) pdf.addPage('a4', 'portrait');

    const srcY = Math.max(0, Math.round(slice.startY * pxRatio));
    const srcH = Math.max(1, Math.min(canvas.height - srcY, Math.round((slice.endY - slice.startY) * pxRatio)));

    if (slices.length === 1 && idx === 0) {
      const imgData = canvas.toDataURL('image/png');
      const renderedH = Math.min(A4_HEIGHT_MM, (canvas.height * A4_WIDTH_MM) / canvas.width);
      pdf.addImage(imgData, 'PNG', 0, 0, A4_WIDTH_MM, renderedH, undefined, 'FAST');
    } else if (sliceCtx) {
      sliceCanvas.width = canvas.width;
      sliceCanvas.height = srcH;
      sliceCtx.fillStyle = '#ffffff';
      sliceCtx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
      sliceCtx.drawImage(canvas, 0, srcY, canvas.width, srcH, 0, 0, canvas.width, srcH);
      const sliceData = sliceCanvas.toDataURL('image/png');
      const renderedH = Math.min(A4_HEIGHT_MM - 10, (srcH * A4_WIDTH_MM) / canvas.width);
      pdf.addImage(sliceData, 'PNG', 0, 0, A4_WIDTH_MM, renderedH, undefined, 'FAST');

      // Vector security watermark & verification footer on every split A4 page
      pdf.saveGraphicsState();
      pdf.setTextColor(15, 23, 42);
      pdf.setFontSize(8);
      pdf.text(
        `SOHEL ENTERPRISE · REF: ${opts.refNo} · CHECKSUM: ${opts.checksum} · Page ${idx + 1} of ${slices.length}`,
        14,
        A4_HEIGHT_MM - 5.5,
      );
      if (miniQrDataUrl) {
        pdf.addImage(miniQrDataUrl, 'PNG', A4_WIDTH_MM - 22, A4_HEIGHT_MM - 12, 9, 9, undefined, 'FAST');
      }
      pdf.restoreGraphicsState();
    }
  });

  pdf.save(opts.filename);
}

/**
 * Automated 1-click export script that formats the current sheet payload
 * (e.g. Finishing Materials Checklist / BOQ / Estimate) into a crisp, high-resolution,
 * print-ready 210x297mm A4 sheet with diagonal security watermark, verification QR code,
 * contractor profile, and 3 signature blocks, then saves it as a PDF.
 */
export async function exportChecklistSheetToA4Pdf(
  doc: A4DocumentPayload,
  options?: { language?: 'bn' | 'en'; filename?: string; headerQrMode?: 'maps' | 'phone' | 'verify' },
): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const isBn = (options?.language ?? doc.language ?? 'bn') === 'bn';
  const qrMode = options?.headerQrMode ?? doc.headerQrMode ?? 'maps';
  const verifyUrl = `${window.location.origin}/verify?ref=${encodeURIComponent(doc.refNo)}`;
  const mapQuery = encodeURIComponent(
    doc.companyMapQuery || doc.companyAddress || 'SOHEL ENTERPRISE, Faridpur Sadar Upazila, Faridpur, Bangladesh',
  );
  const telUrl = `tel:${(doc.companyPhone || '+8801721645608').replace(/[^+\d]/g, '') || '+8801721645608'}`;
  const headerQrUrl =
    qrMode === 'maps'
      ? `https://www.google.com/maps/search/?api=1&query=${mapQuery}`
      : qrMode === 'phone'
        ? telUrl
        : verifyUrl;
  const headerQrCaption =
    qrMode === 'maps'
      ? isBn ? 'গুগল ম্যাপ' : 'Google Maps'
      : qrMode === 'phone'
        ? isBn ? 'সরাসরি কল' : 'Tap to Call'
        : isBn ? 'নথি যাচাই' : 'Verify Doc';

  const [qrDataUrl, headerQrDataUrl] = await Promise.all([
    QRCode.toDataURL(verifyUrl, { width: 300, margin: 1, errorCorrectionLevel: 'M' }).catch(() => ''),
    QRCode.toDataURL(headerQrUrl, { width: 220, margin: 1, errorCorrectionLevel: 'M' }).catch(() => ''),
  ]);

  const refDisplay = isBn ? formatRefNoBn(doc.refNo) : doc.refNo;
  const dateDisplay = isBn ? formatDateBn(doc.issuedAt) : doc.issuedAt;
  const statusDisplay = isBn ? translateStatusBn(doc.status) : doc.status;
  const fmtMoney = (n: number) =>
    isBn ? formatNumberBn(n) : new Intl.NumberFormat('en-IN').format(Math.round(Number(n) || 0));
  const bnDigits = (v: string | number) => (isBn ? toBengaliDigits(v) : String(v));

  const selectedCount = doc.rows.filter(
    (r) => r.checkStatus === 'Selected' || r.checkStatus === 'Installed',
  ).length;
  const amountWords = isBn
    ? numberToWordsBengali(doc.grandTotal || 0)
    : `${new Intl.NumberFormat('en-IN').format(Math.round(doc.grandTotal || 0))} BDT Only`;

  const rowsHtml = doc.rows
    .map((row, idx) => {
      const label = isBn ? translateItemNameToBn(row.label) : translateItemNameToEn(row.label);
      const category = row.category ? (isBn ? translateCategoryBn(row.category) : row.category) : '—';
      const qtyText =
        typeof row.qty === 'number'
          ? fmtMoney(row.qty)
          : row.qty !== undefined
            ? bnDigits(row.qty)
            : '—';
      const unitText = row.unit ? (isBn ? translateUnitBn(row.unit) : row.unit) : '—';
      const rateText = typeof row.rate === 'number' ? `৳${fmtMoney(row.rate)}` : '—';
      const totalText = typeof row.total === 'number' ? `৳${fmtMoney(row.total)}` : '—';
      const remarksText = row.remarks || '—';
      const isSelected = row.checkStatus === 'Selected' || row.checkStatus === 'Installed';
      const checkSymbol = isSelected ? '✓' : '○';
      const rowBg = idx % 2 === 1 ? '#f8fafc' : '#ffffff';
      const statusBadgeColor = row.remarks?.includes('ঘাটতি') || row.remarks?.includes('Short')
        ? '#be123c'
        : row.remarks?.includes('কম') || row.remarks?.includes('Low')
          ? '#b45309'
          : '#0f172a';

      return `
        <tr style="background:${rowBg};border-bottom:1px solid #cbd5e1;break-inside:avoid;">
          <td style="padding:5.5px 6px;text-align:center;color:#475569;font-size:10px;">${bnDigits(idx + 1)}</td>
          <td style="padding:5.5px 6px;text-align:center;font-weight:800;font-size:11px;color:${isSelected ? '#047857' : '#94a3b8'};">${checkSymbol}</td>
          <td style="padding:5.5px 8px;color:#0f172a;">
            <div style="font-weight:600;font-size:10.5px;line-height:1.3;">${escapeHtml(label)}</div>
            <div style="font-size:9px;color:#64748b;">${escapeHtml(category)}</div>
          </td>
          <td style="padding:5.5px 6px;text-align:right;font-weight:600;font-size:10.5px;">${escapeHtml(qtyText)} ${escapeHtml(unitText)}</td>
          <td style="padding:5.5px 6px;text-align:right;font-size:10.5px;color:#334155;">${escapeHtml(rateText)}</td>
          <td style="padding:5.5px 8px;text-align:right;font-weight:700;font-size:10.5px;color:#0f172a;">${escapeHtml(totalText)}</td>
          <td style="padding:5.5px 6px;font-size:9.2px;font-weight:600;color:${statusBadgeColor};">${escapeHtml(remarksText)}</td>
        </tr>
      `;
    })
    .join('');

  const host = document.createElement('div');
  host.style.cssText =
    'position:fixed;left:-99999px;top:0;width:210mm;background:#ffffff;z-index:-1;pointer-events:none;';

  host.innerHTML = `
    <div id="se-auto-a4-sheet" style="width:210mm;min-height:297mm;background:#ffffff;color:#0f172a;position:relative;box-sizing:border-box;padding:13mm 13mm 16mm 13mm;font-family:'Hind Siliguri','Plus Jakarta Sans',sans-serif;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">
      <div style="position:absolute;top:0;left:0;right:0;height:5px;background:linear-gradient(90deg,#0f172a,#b89728,#0f172a);"></div>

      <!-- Security Diagonal Watermark (Repeating Double-Seal) -->
      <div style="pointer-events:none;position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:space-around;opacity:0.055;z-index:1;">
        <div style="transform:rotate(-32deg);text-align:center;white-space:nowrap;">
          <div style="font-size:44px;font-weight:900;letter-spacing:0.1em;color:#0f172a;">${isBn ? 'মেসার্স সোহেল এন্টারপ্রাইজ' : 'SOHEL ENTERPRISE'}</div>
          <div style="font-size:15px;font-weight:700;letter-spacing:0.2em;color:#1e293b;margin-top:4px;">SECURITY SEAL · ${escapeHtml(refDisplay)} · ${escapeHtml(doc.checksum)}</div>
        </div>
        <div style="transform:rotate(-32deg);text-align:center;white-space:nowrap;">
          <div style="font-size:38px;font-weight:900;letter-spacing:0.1em;color:#0f172a;">${isBn ? 'প্রত্যয়িত দাপ্তরিক নথি' : 'AUTHENTICATED RECORD'}</div>
          <div style="font-size:13px;font-weight:700;letter-spacing:0.18em;color:#1e293b;margin-top:4px;">QR VERIFIED · ${escapeHtml(doc.refNo)}</div>
        </div>
      </div>

      <div style="position:relative;z-index:10;">
        <!-- Letterhead -->
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;border-bottom:2px solid #0f172a;padding-bottom:12px;margin-bottom:12px;">
          <div>
            <div style="display:flex;align-items:center;gap:10px;">
              <div style="width:48px;height:48px;border-radius:10px;background:#041126;border:1px solid #b89728;padding:4px;display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0;">
                <img src="/sohel-logo.jpg" alt="Logo" style="width:100%;height:100%;object-fit:contain;border-radius:6px;" />
              </div>
              <div>
                <div style="font-size:18px;font-weight:900;color:#0f172a;line-height:1.2;">${isBn ? 'মেসার্স সোহেল এন্টারপ্রাইজ' : 'SOHEL ENTERPRISE'}</div>
                <div style="font-size:10px;font-weight:700;color:#7c6111;">${isBn ? 'সকল প্রকার প্লাম্বিং ও স্যানিটারি ঠিকাদার প্রতিষ্ঠান' : 'Plumbing, Sanitary & Pipeline Contractor'}</div>
                <div style="font-size:9px;color:#64748b;font-weight:700;letter-spacing:0.06em;">SOHEL ENTERPRISE · LICENSED CONTRACTOR</div>
              </div>
            </div>
            <div style="font-size:10px;color:#475569;margin-top:6px;">${isBn ? 'ঠিকানা:' : 'Address:'} ${escapeHtml(doc.companyAddress || 'ফরিদপুর সদর উপজেলা, ফরিদপুর, বাংলাদেশ')}</div>
            <div style="font-size:10px;color:#334155;font-weight:600;margin-top:2px;">${isBn ? 'মুঠোফোন:' : 'Phone:'} ${escapeHtml(bnDigits(doc.companyPhone || '+880 1721-645608'))} · <strong>${isBn ? 'প্রোপাইটার: মোঃ সোহেল রানা' : 'Proprietor: Md. Sohel Rana'}</strong></div>
          </div>
          <div style="display:flex;align-items:flex-start;gap:10px;flex-shrink:0;">
            <div style="text-align:right;">
              <div style="font-size:9px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#9e7d19;">${isBn ? 'দাপ্তরিক প্রত্যয়িত নথি' : 'Official Authenticated Record'}</div>
              <div style="font-size:18px;font-weight:900;color:#0f172a;margin-top:2px;">${isBn ? 'স্যানিটারি ফিনিশিং চেকলিস্ট' : 'Sanitary Finishing Checklist'}</div>
              <div style="font-size:10.5px;font-weight:700;color:#0f172a;margin-top:3px;">${isBn ? 'স্মারক নং:' : 'REF:'} ${escapeHtml(refDisplay)}</div>
              <div style="font-size:10px;color:#475569;">${isBn ? 'তারিখ:' : 'Date:'} ${escapeHtml(dateDisplay)}</div>
              <span style="display:inline-block;margin-top:4px;padding:2px 8px;font-size:9px;font-weight:700;border-radius:4px;border:1px solid #b89728;background:#fdf9ec;color:#7c6111;">${escapeHtml(statusDisplay)}</span>
            </div>
            ${headerQrDataUrl ? `<div style="display:flex;flex-direction:column;align-items:center;border:1px solid #b89728;background:#ffffff;border-radius:5px;padding:4px;"><img src="${headerQrDataUrl}" alt="${escapeHtml(headerQrCaption)}" style="width:52px;height:52px;" /><span style="font-size:7.5px;font-weight:800;color:#0f172a;margin-top:2px;white-space:nowrap;">${escapeHtml(headerQrCaption)}</span></div>` : ''}
          </div>
        </div>

        <!-- Profile & Summary Banner -->
        <div data-pdf-block="true" style="border:1px solid rgba(184,151,40,0.55);background:linear-gradient(135deg,#fdfbf3,#ffffff,#f4f8fc);border-radius:8px;padding:10px 12px;margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(184,151,40,0.25);padding-bottom:6px;margin-bottom:8px;">
            <div>
              <div style="font-size:12.5px;font-weight:800;color:#0f172a;">${isBn ? 'স্যানিটারি ফিনিশিং মালামাল, স্টক যাচাই ও প্রাক্কলন শিট' : 'Finishing Materials List, Stock Audit & Estimate Sheet'}</div>
              <div style="font-size:9.5px;color:#475569;">${escapeHtml(doc.notes || '')}</div>
            </div>
            <div style="font-size:10px;font-weight:700;color:#065f46;background:#ecfdf5;border:1px solid #6ee7b7;padding:2px 8px;border-radius:4px;white-space:nowrap;">
              ${isBn ? `নির্বাচিত: ${bnDigits(selectedCount)} / ${bnDigits(doc.rows.length)}` : `Selected: ${selectedCount} / ${doc.rows.length}`}
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:10px;">
            <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:6px;padding:7px 9px;">
              <div style="font-size:9px;font-weight:700;color:#9e7d19;text-transform:uppercase;">${isBn ? 'ঠিকাদার ও প্রত্যয়নকারী' : 'Contractor Profile'}</div>
              <div style="font-weight:700;font-size:11.5px;color:#0f172a;margin-top:2px;">${escapeHtml(doc.ownerName || 'মোঃ সোহেল রানা')}</div>
              <div style="color:#475569;">${escapeHtml(doc.ownerTitle || 'প্রোপাইটার · মেসার্স সোহেল এন্টারপ্রাইজ')}</div>
            </div>
            <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:6px;padding:7px 9px;">
              <div style="font-size:9px;font-weight:700;color:#9e7d19;text-transform:uppercase;">${isBn ? 'গ্রাহক ও সাইট তথ্য' : 'Client & Site Info'}</div>
              <div style="font-weight:700;font-size:11.5px;color:#0f172a;margin-top:2px;">${escapeHtml(doc.partyName || 'সম্মানিত সাইট মালিক ও সুপারভাইজার')}</div>
              <div style="color:#475569;">${escapeHtml(doc.partyAddress || 'সাইট লোকেশন · ফরিদপুর সদর')}</div>
            </div>
          </div>
        </div>

        <!-- Materials Sheet Table -->
        <table style="width:100%;border-collapse:collapse;border:1px solid #cbd5e1;font-size:10.5px;">
          <thead>
            <tr style="background:#0f172a;color:#ffffff;font-size:10px;">
              <th style="padding:6px;width:28px;text-align:center;">#</th>
              <th style="padding:6px;width:30px;text-align:center;">✓</th>
              <th style="padding:6px 8px;text-align:left;">${isBn ? 'মালামালের বিবরণ ও ক্যাটাগরি' : 'Item Description & Category'}</th>
              <th style="padding:6px;text-align:right;width:72px;">${isBn ? 'পরিমাণ' : 'Qty'}</th>
              <th style="padding:6px;text-align:right;width:68px;">${isBn ? 'একক দর' : 'Rate'}</th>
              <th style="padding:6px 8px;text-align:right;width:82px;">${isBn ? 'মোট টাকা' : 'Total'}</th>
              <th style="padding:6px;text-align:left;width:112px;">${isBn ? 'স্টক ও মন্তব্য' : 'Stock / Remarks'}</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <!-- Grand Total Box -->
        <div data-pdf-block="true" style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin-top:12px;">
          <div style="flex:1;border:1px solid #cbd5e1;background:#f8fafc;border-radius:6px;padding:8px 10px;font-size:10px;">
            <span style="font-weight:700;color:#0f172a;">${isBn ? 'কথায় সর্বমোট:' : 'Amount in Words:'}</span>
            <span style="color:#334155;"> ${escapeHtml(amountWords)}</span>
          </div>
          <div style="width:240px;border:1px solid #0f172a;border-radius:6px;overflow:hidden;">
            <div style="display:flex;justify-content:space-between;padding:7px 10px;background:#0f172a;color:#ffffff;font-weight:700;font-size:12px;">
              <span>${isBn ? 'সর্বমোট প্রদেয়' : 'Grand Total'}</span>
              <span style="color:#f4dc82;">৳${escapeHtml(fmtMoney(doc.grandTotal || 0))}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Digital Delivery Signatures + Security QR Code Footer -->
      <div data-pdf-block="true" style="position:relative;z-index:10;padding-top:14px;margin-top:16px;border-top:1px solid #cbd5e1;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;font-size:10px;color:#1e293b;margin-bottom:12px;">
          <div style="border:1px solid #cbd5e1;background:#f8fafc;border-radius:6px;padding:10px 12px;">
            <div style="font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#7c6111;margin-bottom:4px;">
              ${isBn ? 'স্টোর ম্যানেজার (সরবরাহকারী)' : 'Store Manager (Dispatched By)'}
            </div>
            <div style="height:52px;border-bottom:1px solid #1e293b;display:flex;align-items:flex-end;justify-content:center;padding-bottom:3px;">
              ${doc.deliverySignatures?.storeManager?.dataUrl ? `<img src="${escapeHtml(doc.deliverySignatures.storeManager.dataUrl)}" alt="Store Manager Signature" style="max-height:46px;max-width:100%;object-fit:contain;" />` : ''}
            </div>
            <div style="display:flex;justify-content:space-between;gap:8px;margin-top:5px;font-size:9.5px;">
              <span style="font-weight:600;">${isBn ? 'নাম:' : 'Name:'} ${escapeHtml(doc.deliverySignatures?.storeManager?.name || '__________________')}</span>
              <span style="font-family:monospace;color:#475569;">${isBn ? 'তারিখ:' : 'Date:'} ${escapeHtml(doc.deliverySignatures?.storeManager?.date || '___/___/___')}</span>
            </div>
          </div>
          <div style="border:1px solid #cbd5e1;background:#f8fafc;border-radius:6px;padding:10px 12px;">
            <div style="font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#7c6111;margin-bottom:4px;">
              ${escapeHtml(doc.deliverySignatures?.receiver?.roleLabel || (isBn ? 'গ্রাহক / টেকনিশিয়ান (গ্রহণকারী)' : 'Customer / Technician (Received By)'))}
            </div>
            <div style="height:52px;border-bottom:1px solid #1e293b;display:flex;align-items:flex-end;justify-content:center;padding-bottom:3px;">
              ${doc.deliverySignatures?.receiver?.dataUrl ? `<img src="${escapeHtml(doc.deliverySignatures.receiver.dataUrl)}" alt="Receiver Signature" style="max-height:46px;max-width:100%;object-fit:contain;" />` : ''}
            </div>
            <div style="display:flex;justify-content:space-between;gap:8px;margin-top:5px;font-size:9.5px;">
              <span style="font-weight:600;">${isBn ? 'নাম:' : 'Name:'} ${escapeHtml(doc.deliverySignatures?.receiver?.name || '__________________')}</span>
              <span style="font-family:monospace;color:#475569;">${isBn ? 'তারিখ:' : 'Date:'} ${escapeHtml(doc.deliverySignatures?.receiver?.date || '___/___/___')}</span>
            </div>
          </div>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;padding:8px 10px;">
          <div style="font-size:9.2px;color:#475569;line-height:1.45;">
            <div style="font-weight:800;color:#0f172a;text-transform:uppercase;letter-spacing:0.06em;">
              ${isBn ? 'ডিজিটাল নিরাপত্তা ওয়্যারমার্ক ও QR যাচাই · স্ক্যান করুন' : 'Security Watermark & QR Authenticity · Scan to Verify'}
            </div>
            <div>
              ${isBn ? 'স্মারক নং:' : 'Ref:'} <strong style="color:#0f172a;">${escapeHtml(refDisplay)}</strong>
              · ${isBn ? 'সিকিউরিটি চেকসাম:' : 'Checksum:'} <strong style="color:#7c6111;font-family:monospace;">${escapeHtml(doc.checksum)}</strong>
            </div>
            <div style="font-size:8.5px;color:#64748b;word-break:break-all;">${escapeHtml(verifyUrl)}</div>
          </div>
          ${qrDataUrl ? `<img src="${qrDataUrl}" alt="Verification QR" style="width:62px;height:62px;border:1px solid #cbd5e1;background:#ffffff;padding:3px;border-radius:4px;flex-shrink:0;" />` : ''}
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(host);
  try {
    const sheetEl = host.querySelector('#se-auto-a4-sheet') as HTMLElement | null;
    if (!sheetEl) throw new Error('Failed to mount print sheet');
    const filename =
      options?.filename || `${doc.refNo}${isBn ? '-স্যানিটারি-চেকলিস্ট' : '-checklist'}.pdf`;
    await exportElementToA4Pdf(sheetEl, {
      filename,
      refNo: doc.refNo,
      checksum: doc.checksum,
      title: doc.title,
      language: isBn ? 'bn' : 'en',
      verifyUrl,
      scale: 3,
    });
  } finally {
    host.remove();
  }
}
