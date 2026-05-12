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
  pattern: string;
  icon: string;
  fontTitle: string;
  dark?: boolean;
}> = {
  full_stack: {
    label: 'Full Stack Development',
    primary: '#0f3d2e',
    secondary: '#16a34a',
    accent: '#facc15',
    bg: 'linear-gradient(135deg,#0a1f17 0%,#103a2a 50%,#0a1f17 100%)',
    pattern: `<text x='30' y='80' fill='%23ffffff' opacity='0.04' font-family='monospace' font-size='14'>&lt;/&gt; const skills = [</text>`,
    icon: '⌨️',
    fontTitle: "'Playfair Display', Georgia, serif",
    dark: true,
  },
  mca: {
    label: 'Master of Computer Applications',
    primary: '#0d3b66',
    secondary: '#1976d2',
    accent: '#c9a626',
    bg: 'linear-gradient(135deg,#fdfcfb 0%,#e9eef5 100%)',
    pattern: '',
    icon: '🎓',
    fontTitle: "'Playfair Display', Georgia, serif",
  },
  data_science: {
    label: 'Data Science & Analytics',
    primary: '#7c2d12',
    secondary: '#f59e0b',
    accent: '#fef3c7',
    bg: 'linear-gradient(135deg,#1a1108 0%,#3b1e0a 50%,#1a1108 100%)',
    pattern: '',
    icon: '📊',
    fontTitle: "'Playfair Display', Georgia, serif",
    dark: true,
  },
  startup_classic: {
    label: 'Startup Classic',
    primary: '#3b0764',
    secondary: '#a855f7',
    accent: '#fde047',
    bg: 'linear-gradient(135deg,#0f0220 0%,#2d0b4d 50%,#0f0220 100%)',
    pattern: '',
    icon: '✨',
    fontTitle: "'Playfair Display', Georgia, serif",
    dark: true,
  },
  general: {
    label: 'Professional Excellence',
    primary: '#1a237e',
    secondary: '#3949ab',
    accent: '#c9a626',
    bg: 'linear-gradient(135deg,#fdfcfb 0%,#eaeefc 100%)',
    pattern: '',
    icon: '🏆',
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

function buildCertificateHtml(data: CertificateData): { html: string; theme: typeof THEMES[string] } {
  const theme = THEMES[data.batch || 'general'] || THEMES.general;
  const grade = gradeFor(data.totalScore);
  const certId = makeCertId(data.bookingId);
  const dateLabel = new Date(data.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  const text = theme.dark ? '#ffffff' : '#1a1a1a';
  const subtext = theme.dark ? 'rgba(255,255,255,0.78)' : '#374151';
  const muted = theme.dark ? 'rgba(255,255,255,0.55)' : '#6b7280';

  const html = `
  <div id="fct-cert-root" style="width:1123px;height:794px;background:${theme.bg};font-family:'Inter',Arial,sans-serif;color:${text};position:relative;padding:50px;box-sizing:border-box;overflow:hidden;">
    <!-- Decorative corners -->
    <div style="position:absolute;top:18px;left:18px;width:120px;height:120px;border-top:3px solid ${theme.accent};border-left:3px solid ${theme.accent};border-radius:6px 0 0 0;"></div>
    <div style="position:absolute;top:18px;right:18px;width:120px;height:120px;border-top:3px solid ${theme.accent};border-right:3px solid ${theme.accent};border-radius:0 6px 0 0;"></div>
    <div style="position:absolute;bottom:18px;left:18px;width:120px;height:120px;border-bottom:3px solid ${theme.accent};border-left:3px solid ${theme.accent};border-radius:0 0 0 6px;"></div>
    <div style="position:absolute;bottom:18px;right:18px;width:120px;height:120px;border-bottom:3px solid ${theme.accent};border-right:3px solid ${theme.accent};border-radius:0 0 6px 0;"></div>

    <!-- Outer ring -->
    <div style="position:absolute;inset:35px;border:1px solid ${theme.dark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.08)'};border-radius:8px;pointer-events:none;"></div>

    <!-- Header -->
    <div style="text-align:center;margin-top:18px;position:relative;z-index:2;">
      <div style="font-size:46px;line-height:1;">${theme.icon}</div>
      <div style="margin-top:8px;font-size:13px;letter-spacing:6px;color:${theme.accent};font-weight:700;text-transform:uppercase;">Fortune Cloud Technologies</div>
      <div style="margin-top:4px;font-size:11px;letter-spacing:3px;color:${muted};text-transform:uppercase;">${theme.label} Program</div>
    </div>

    <!-- Title -->
    <div style="text-align:center;margin-top:28px;position:relative;z-index:2;">
      <div style="font-family:${theme.fontTitle};font-size:54px;line-height:1.05;font-weight:700;letter-spacing:1px;">Certificate</div>
      <div style="font-family:${theme.fontTitle};font-size:22px;font-style:italic;color:${theme.accent};margin-top:4px;">of Excellence</div>
    </div>

    <!-- Recipient -->
    <div style="text-align:center;margin-top:28px;position:relative;z-index:2;">
      <div style="font-size:13px;color:${subtext};letter-spacing:2px;text-transform:uppercase;">This is proudly presented to</div>
      <div style="font-family:${theme.fontTitle};font-size:48px;font-weight:700;margin-top:10px;color:${text};border-bottom:2px dashed ${theme.accent};display:inline-block;padding:0 30px 8px;">${data.studentName}</div>
    </div>

    <!-- Body -->
    <div style="text-align:center;margin-top:22px;font-size:15px;color:${subtext};max-width:820px;margin-left:auto;margin-right:auto;line-height:1.6;position:relative;z-index:2;">
      For successfully completing the interview evaluation in
      <strong style="color:${text};"> ${data.courseName} </strong>
      and demonstrating outstanding performance and professionalism.
    </div>

    <!-- Grade badge + score row -->
    <div style="display:flex;justify-content:center;align-items:center;gap:48px;margin-top:30px;position:relative;z-index:2;">
      <div style="text-align:center;">
        <div style="font-size:11px;letter-spacing:2px;color:${muted};text-transform:uppercase;">Total Score</div>
        <div style="font-family:${theme.fontTitle};font-size:30px;font-weight:700;color:${text};">${data.totalScore} / 25</div>
      </div>
      <div style="background:${theme.accent};color:#1a1a1a;padding:14px 34px;border-radius:999px;font-weight:900;font-size:24px;letter-spacing:3px;box-shadow:0 8px 24px rgba(0,0,0,0.25);border:3px solid #fff;">
        GRADE ${grade}
      </div>
      <div style="text-align:center;">
        <div style="font-size:11px;letter-spacing:2px;color:${muted};text-transform:uppercase;">Award</div>
        <div style="font-family:${theme.fontTitle};font-size:22px;font-weight:700;color:${text};">${data.award.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase())}</div>
      </div>
    </div>

    <!-- Footer: signature, id, date -->
    <div style="position:absolute;left:80px;right:80px;bottom:70px;display:flex;justify-content:space-between;align-items:flex-end;z-index:2;">
      <div style="text-align:center;min-width:200px;">
        <div style="font-family:${theme.fontTitle};font-style:italic;font-size:22px;color:${text};">Interview Board</div>
        <div style="border-top:1px solid ${theme.dark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)'};margin-top:4px;padding-top:6px;font-size:11px;letter-spacing:2px;color:${muted};text-transform:uppercase;">Authorized Signatory</div>
      </div>
      <div style="text-align:center;">
        <div style="width:64px;height:64px;border-radius:50%;background:${theme.accent};display:inline-flex;align-items:center;justify-content:center;font-size:26px;color:#1a1a1a;font-weight:900;border:3px solid ${theme.dark ? '#fff' : theme.primary};">FCT</div>
        <div style="margin-top:6px;font-size:10px;letter-spacing:2px;color:${muted};text-transform:uppercase;">Official Seal</div>
      </div>
      <div style="text-align:center;min-width:200px;">
        <div style="font-family:${theme.fontTitle};font-size:18px;color:${text};">${dateLabel}</div>
        <div style="border-top:1px solid ${theme.dark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)'};margin-top:4px;padding-top:6px;font-size:11px;letter-spacing:2px;color:${muted};text-transform:uppercase;">Date of Issue</div>
      </div>
    </div>

    <!-- Certificate ID -->
    <div style="position:absolute;bottom:32px;left:0;right:0;text-align:center;font-size:10px;letter-spacing:3px;color:${muted};text-transform:uppercase;z-index:2;">
      Certificate ID: <strong style="color:${theme.accent};">${certId}</strong>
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
