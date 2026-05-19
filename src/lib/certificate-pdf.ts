import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { supabase } from '@/integrations/supabase/client';

export interface CertificateData {
  bookingId: string;
  studentName: string;
  courseName: string;          // interview title
  batch: string | null | undefined;
  date: string;                // interview date YYYY-MM-DD
  totalScore: number;
  award: string;
  feedback?: string | null;
}

const THEMES: Record<string, {
  label: string;
  primary: string;
  secondary: string;
  accent: string;
  bg: string;
  fontTitle: string;
  dark?: boolean;
}> = {
  full_stack: {
    label: 'Full Stack Development',
    primary: '#0f3d2e',
    secondary: '#16a34a',
    accent: '#d4af37',
    bg: 'linear-gradient(135deg,#0a1f17 0%,#103a2a 50%,#0a1f17 100%)',
    fontTitle: "'Playfair Display', Georgia, serif",
    dark: true,
  },
  mca: {
    label: 'MCA (AWS Devops)',
    primary: '#0d3b66',
    secondary: '#1976d2',
    accent: '#b8860b',
    bg: 'linear-gradient(135deg,#fdfcfb 0%,#e9eef5 100%)',
    fontTitle: "'Playfair Display', Georgia, serif",
  },
  data_science: {
    label: 'Data Science & Data Analytics',
    primary: '#7c2d12',
    secondary: '#f59e0b',
    accent: '#fcd34d',
    bg: 'linear-gradient(135deg,#1a1108 0%,#3b1e0a 50%,#1a1108 100%)',
    fontTitle: "'Playfair Display', Georgia, serif",
    dark: true,
  },
  software_testing: {
    label: 'Software Testing',
    primary: '#1e3a5f',
    secondary: '#0ea5e9',
    accent: '#fbbf24',
    bg: 'linear-gradient(135deg,#fdfcfb 0%,#e6f1fa 100%)',
    fontTitle: "'Playfair Display', Georgia, serif",
  },
  cyber_security: {
    label: 'Cyber Security',
    primary: '#0a0a23',
    secondary: '#22c55e',
    accent: '#34d399',
    bg: 'linear-gradient(135deg,#03040a 0%,#0a1024 50%,#03040a 100%)',
    fontTitle: "'Playfair Display', Georgia, serif",
    dark: true,
  },
  general: {
    label: 'Professional Excellence',
    primary: '#1a237e',
    secondary: '#3949ab',
    accent: '#b8860b',
    bg: 'linear-gradient(135deg,#fdfcfb 0%,#eaeefc 100%)',
    fontTitle: "'Playfair Display', Georgia, serif",
  },
};

function gradeFor(score: number): string {
  if (score >= 23) return 'A1+++';
  if (score >= 20) return 'A++';
  if (score >= 17) return 'A+';
  if (score >= 14) return 'A';
  return 'Participation';
}

function makeCertId(bookingId: string): string {
  return `FCT-${bookingId.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
}

/** Decorative SVG corner ornament — Art Nouveau scrollwork. Rotates per corner. */
function cornerOrnament(color: string, rotate: number): string {
  return `<svg width="110" height="110" viewBox="0 0 110 110" xmlns="http://www.w3.org/2000/svg" style="transform:rotate(${rotate}deg);">
    <g fill="none" stroke="${color}" stroke-width="1.4" stroke-linecap="round">
      <path d="M5 5 L95 5" stroke-width="2"/>
      <path d="M5 5 L5 95" stroke-width="2"/>
      <path d="M12 12 L70 12" opacity="0.55"/>
      <path d="M12 12 L12 70" opacity="0.55"/>
      <path d="M5 5 Q40 8 55 28 Q70 48 80 55" opacity="0.75"/>
      <path d="M5 5 Q8 40 28 55 Q48 70 55 80" opacity="0.75"/>
      <circle cx="55" cy="28" r="2.2" fill="${color}"/>
      <circle cx="28" cy="55" r="2.2" fill="${color}"/>
      <circle cx="80" cy="55" r="1.6" fill="${color}" opacity="0.7"/>
      <circle cx="55" cy="80" r="1.6" fill="${color}" opacity="0.7"/>
      <path d="M22 22 Q34 30 38 42" opacity="0.5"/>
      <path d="M22 22 Q30 34 42 38" opacity="0.5"/>
    </g>
  </svg>`;
}

function buildCertificateHtml(data: CertificateData): { html: string; theme: typeof THEMES[string] } {
  const baseTheme = (data.batch && THEMES[data.batch]) || THEMES.general;
  const theme = data.batch && !THEMES[data.batch]
    ? { ...baseTheme, label: data.batch }
    : baseTheme;
  const grade = gradeFor(data.totalScore);
  const certId = makeCertId(data.bookingId);
  const dateLabel = new Date(data.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  const text = theme.dark ? '#f5f5f0' : '#1a1a1a';
  const subtext = theme.dark ? 'rgba(245,245,240,0.82)' : '#374151';
  const muted = theme.dark ? 'rgba(245,245,240,0.6)' : '#6b7280';
  const ringColor = theme.dark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.12)';

  const html = `
  <div id="fct-cert-root" style="width:1123px;height:794px;background:${theme.bg};font-family:'Inter','Helvetica Neue',Arial,sans-serif;color:${text};position:relative;padding:60px;box-sizing:border-box;overflow:hidden;">

    <!-- Outer + inner double frame -->
    <div style="position:absolute;inset:30px;border:2px solid ${theme.accent};border-radius:6px;pointer-events:none;"></div>
    <div style="position:absolute;inset:40px;border:1px solid ${ringColor};border-radius:4px;pointer-events:none;"></div>

    <!-- Decorative SVG corner ornaments -->
    <div style="position:absolute;top:46px;left:46px;">${cornerOrnament(theme.accent, 0)}</div>
    <div style="position:absolute;top:46px;right:46px;">${cornerOrnament(theme.accent, 90)}</div>
    <div style="position:absolute;bottom:46px;right:46px;">${cornerOrnament(theme.accent, 180)}</div>
    <div style="position:absolute;bottom:46px;left:46px;">${cornerOrnament(theme.accent, 270)}</div>

    <!-- Header -->
    <div style="text-align:center;margin-top:36px;position:relative;z-index:2;">
      <div style="display:inline-block;padding:6px 22px;border:1px solid ${theme.accent};border-radius:2px;">
        <div style="font-size:12px;letter-spacing:8px;color:${theme.accent};font-weight:700;text-transform:uppercase;">Fortune Cloud Technologies</div>
      </div>
      <div style="margin-top:10px;font-size:11px;letter-spacing:4px;color:${muted};text-transform:uppercase;">${theme.label}</div>
    </div>

    <!-- Title -->
    <div style="text-align:center;margin-top:24px;position:relative;z-index:2;">
      <div style="font-family:${theme.fontTitle};font-size:58px;line-height:1;font-weight:700;letter-spacing:2px;">Certificate</div>
      <div style="display:flex;align-items:center;justify-content:center;gap:14px;margin-top:6px;">
        <div style="height:1px;width:60px;background:${theme.accent};"></div>
        <div style="font-family:${theme.fontTitle};font-size:20px;font-style:italic;color:${theme.accent};letter-spacing:1px;">of Excellence</div>
        <div style="height:1px;width:60px;background:${theme.accent};"></div>
      </div>
    </div>

    <!-- Recipient -->
    <div style="text-align:center;margin-top:32px;position:relative;z-index:2;">
      <div style="font-size:12px;color:${subtext};letter-spacing:3px;text-transform:uppercase;">This is proudly presented to</div>
      <div style="font-family:${theme.fontTitle};font-size:50px;font-weight:700;margin-top:12px;color:${text};letter-spacing:1px;padding:0 40px 6px;display:inline-block;">${data.studentName}</div>
      <div style="margin:4px auto 0;height:2px;width:380px;background:linear-gradient(90deg,transparent,${theme.accent},transparent);"></div>
    </div>

    <!-- Body -->
    <div style="text-align:center;margin-top:22px;font-size:15px;color:${subtext};max-width:800px;margin-left:auto;margin-right:auto;line-height:1.65;position:relative;z-index:2;">
      For successfully completing the interview evaluation in
      <strong style="color:${text};"> ${data.courseName} </strong>
      and demonstrating outstanding performance, professionalism, and dedication.
    </div>

    <!-- Score / Grade / Award row -->
    <div style="display:flex;justify-content:center;align-items:center;gap:60px;margin-top:34px;position:relative;z-index:2;">
      <div style="text-align:center;min-width:140px;">
        <div style="font-size:10px;letter-spacing:3px;color:${muted};text-transform:uppercase;">Total Score</div>
        <div style="font-family:${theme.fontTitle};font-size:30px;font-weight:700;color:${text};margin-top:4px;">${data.totalScore} / 25</div>
      </div>
      <div style="text-align:center;background:${theme.accent};color:#1a1a1a;padding:14px 38px;border-radius:4px;font-weight:900;font-size:24px;letter-spacing:4px;box-shadow:0 6px 18px rgba(0,0,0,0.25);border:1px solid rgba(0,0,0,0.1);">
        GRADE&nbsp;${grade}
      </div>
      <div style="text-align:center;min-width:140px;">
        <div style="font-size:10px;letter-spacing:3px;color:${muted};text-transform:uppercase;">Award</div>
        <div style="font-family:${theme.fontTitle};font-size:20px;font-weight:700;color:${text};margin-top:4px;">${data.award.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase())}</div>
      </div>
    </div>

    <!-- Footer: signature, seal, date -->
    <div style="position:absolute;left:120px;right:120px;bottom:90px;display:flex;justify-content:space-between;align-items:flex-end;z-index:2;">
      <div style="text-align:center;min-width:220px;">
        <div style="font-family:${theme.fontTitle};font-style:italic;font-size:22px;color:${text};">${data.batch === 'mca' ? 'Trupti Mane' : 'Interview Board'}</div>
        <div style="border-top:1px solid ${theme.dark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'};margin-top:4px;padding-top:6px;font-size:10px;letter-spacing:3px;color:${muted};text-transform:uppercase;">${data.batch === 'mca' ? 'Sr. DevOps &amp; Cloud Trainer' : 'Authorized Signatory'}</div>
      </div>
      <div style="text-align:center;">
        <div style="width:72px;height:72px;border-radius:50%;background:transparent;border:2px solid ${theme.accent};display:inline-flex;align-items:center;justify-content:center;font-family:${theme.fontTitle};font-size:18px;color:${theme.accent};font-weight:900;letter-spacing:2px;position:relative;">
          <span>FCT</span>
        </div>
        <div style="margin-top:6px;font-size:9px;letter-spacing:3px;color:${muted};text-transform:uppercase;">Official Seal</div>
      </div>
      <div style="text-align:center;min-width:200px;">
        <div style="font-family:${theme.fontTitle};font-size:18px;color:${text};">${dateLabel}</div>
        <div style="border-top:1px solid ${theme.dark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'};margin-top:4px;padding-top:6px;font-size:10px;letter-spacing:3px;color:${muted};text-transform:uppercase;">Date of Issue</div>
      </div>
    </div>

    <!-- Certificate ID -->
    <div style="position:absolute;bottom:46px;left:0;right:0;text-align:center;font-size:10px;letter-spacing:4px;color:${muted};text-transform:uppercase;z-index:2;">
      Certificate ID&nbsp;&middot;&nbsp;<strong style="color:${theme.accent};letter-spacing:2px;">${certId}</strong>
    </div>
  </div>`;
  return { html, theme };
}

async function renderToCanvas(data: CertificateData): Promise<HTMLCanvasElement> {
  const { html } = buildCertificateHtml(data);
  const wrapper = document.createElement('div');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-10000px';
  wrapper.style.top = '0';
  wrapper.innerHTML = html;
  document.body.appendChild(wrapper);
  try {
    const node = wrapper.querySelector('#fct-cert-root') as HTMLElement;
    const canvas = await html2canvas(node, { scale: 2, backgroundColor: null, useCORS: true, logging: false });
    return canvas;
  } finally {
    wrapper.remove();
  }
}

/** Generate PDF Blob (A4 landscape) for the given booking data. */
export async function generateCertificatePdfBlob(data: CertificateData): Promise<Blob> {
  const canvas = await renderToCanvas(data);
  const imgData = canvas.toDataURL('image/jpeg', 0.95);
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const w = pdf.internal.pageSize.getWidth();
  const h = pdf.internal.pageSize.getHeight();
  pdf.addImage(imgData, 'JPEG', 0, 0, w, h);
  return pdf.output('blob');
}

/** Open the certificate PDF in a new browser tab (view-only — used by admin). */
export async function viewCertificatePdfInNewTab(data: CertificateData): Promise<void> {
  const blob = await generateCertificatePdfBlob(data);
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener,noreferrer');
  // Revoke after a delay so the new tab has time to load it.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Trigger a browser download of the certificate PDF. */
export async function downloadCertificatePdf(data: CertificateData): Promise<void> {
  const blob = await generateCertificatePdfBlob(data);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${data.studentName.replace(/[^a-z0-9]+/gi, '_')}_Certificate.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Generate PDF and upload to Supabase 'certificates' bucket. Returns public URL. */
export async function generateAndUploadCertificate(data: CertificateData): Promise<string | null> {
  try {
    const blob = await generateCertificatePdfBlob(data);
    const path = `${data.bookingId}/${makeCertId(data.bookingId)}.pdf`;
    const { error } = await supabase.storage
      .from('certificates')
      .upload(path, blob, { contentType: 'application/pdf', upsert: true });
    if (error) {
      console.error('Cert upload error:', error);
      return null;
    }
    const { data: pub } = supabase.storage.from('certificates').getPublicUrl(path);
    return pub.publicUrl;
  } catch (err) {
    console.error('Certificate generation failed:', err);
    return null;
  }
}
