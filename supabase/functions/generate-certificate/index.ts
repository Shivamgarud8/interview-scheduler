import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface CertificateRequest {
  booking_id: string;
  student_name: string;
  interview_title: string;
  interview_date: string;
  award: string;
  total_score: number;
  communication_skills: number;
  technical_knowledge: number;
  problem_solving: number;
  attitude_behavior: number;
  confidence_body_language: number;
  send_email: boolean;
  feedback?: string;
  batch?: string | null;
  certificate_url?: string | null;
}

const BATCH_INFO: Record<string, { label: string; from: string; to: string; accent: string }> = {
  data_science: { label: 'Data Science & Data Analytics', from: '#f57f17', to: '#fbc02d', accent: '#fff59d' },
  full_stack: { label: 'Full Stack', from: '#1b5e20', to: '#43a047', accent: '#a5d6a7' },
  software_testing: { label: 'Software Testing', from: '#0d3b66', to: '#0ea5e9', accent: '#bae6fd' },
  mca: { label: 'MCA (AWS Devops)', from: '#0d47a1', to: '#1976d2', accent: '#90caf9' },
  cyber_security: { label: 'Cyber Security', from: '#052e16', to: '#16a34a', accent: '#86efac' },
};

function gradeFor(score: number): string {
  if (score >= 23) return 'A1+++';
  if (score >= 20) return 'A++';
  if (score >= 17) return 'A+';
  if (score >= 14) return 'A';
  return 'Participation';
}

function buildBadgeHtml(name: string, batchKey: string | null | undefined, grade: string): string {
  const b = (batchKey && BATCH_INFO[batchKey]) || { label: batchKey || 'General', from: '#1a237e', to: '#3949ab', accent: '#c5cae9' };
  return `
  <div style="margin: 24px auto; max-width: 460px; background: linear-gradient(135deg, ${b.from}, ${b.to}); border-radius: 12px; padding: 30px 24px; color: #fff; text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,0.2); border: 1px solid #c9a626; position: relative; overflow: hidden;">
    <div style="position:absolute; top:-30px; right:-30px; width:120px; height:120px; border-radius:50%; background: rgba(255,255,255,0.08);"></div>
    <div style="position:absolute; bottom:-40px; left:-30px; width:140px; height:140px; border-radius:50%; background: rgba(255,255,255,0.05);"></div>
    <div style="position: relative; z-index: 1;">
      <div style="font-size: 12px; letter-spacing: 4px; color: #c9a626; font-weight: bold; text-transform: uppercase;">Fortune Cloud Technologies</div>
      <div style="height: 1px; background: rgba(255,255,255,0.3); margin: 14px auto; width: 60%;"></div>
      <div style="font-size: 24px; font-weight: bold; margin: 8px 0; font-family: Georgia, serif;">${name}</div>
      <div style="font-size: 12px; color: ${b.accent}; letter-spacing: 2px; text-transform: uppercase; margin-bottom: 18px;">${b.label} Batch</div>
      <div style="display: inline-block; background: #c9a626; color: #1a1f47; padding: 10px 26px; border-radius: 4px; font-size: 22px; font-weight: 900; letter-spacing: 3px; box-shadow: 0 4px 12px rgba(0,0,0,0.25); border: 1px solid rgba(0,0,0,0.1);">
        GRADE ${grade}
      </div>
    </div>
  </div>`;
}

function buildEmailHtml(data: CertificateRequest, badgeHtml: string): string {
  const awardLabel = data.award.replace('_', ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 0; background-color: #f4f4f5;">
  <div style="max-width: 620px; margin: 0 auto; padding: 24px;">
    <div style="background: #1a237e; padding: 36px 30px; border-radius: 12px 12px 0 0; text-align: center; border-bottom: 3px solid #c9a626;">
      <h1 style="color: #ffffff; margin: 0; font-size: 26px; font-family: Georgia, serif; letter-spacing: 1px;">Certificate of Excellence</h1>
      <p style="color: #c9a626; margin: 6px 0 0; font-size: 12px; letter-spacing: 3px; text-transform: uppercase;">Fortune Cloud Technologies</p>
    </div>
    <div style="background: #fff; padding: 32px 30px; border-radius: 0 0 12px 12px; border: 1px solid #e5e7eb;">
      <p style="color:#1a237e; font-size: 16px; margin-top: 0;">Dear <strong>${data.student_name}</strong>,</p>
      <p style="color:#333; line-height: 1.6;">Congratulations! We are delighted to recognise your participation and performance in the interview evaluation for <strong>${data.interview_title}</strong>. Your dedication and effort have not gone unnoticed.</p>

      ${badgeHtml}

      <div style="background: #f8fafc; border-left: 4px solid #1a237e; padding: 20px; margin: 22px 0; border-radius: 0 8px 8px 0;">
        <p style="font-weight: bold; color: #1a237e; margin-top: 0;">Your Evaluation (0–5 scale)</p>
        <p style="margin: 6px 0; color:#333;">Communication Skills: <strong>${data.communication_skills}</strong></p>
        <p style="margin: 6px 0; color:#333;">Technical / Job Knowledge: <strong>${data.technical_knowledge}</strong></p>
        <p style="margin: 6px 0; color:#333;">Problem-Solving Ability: <strong>${data.problem_solving}</strong></p>
        <p style="margin: 6px 0; color:#333;">Positive Attitude &amp; Professional Behavior: <strong>${data.attitude_behavior}</strong></p>
        <p style="margin: 6px 0; color:#333;">Confidence &amp; Body Language: <strong>${data.confidence_body_language}</strong></p>
      </div>

      <div style="background: #fffde7; border-left: 4px solid #c9a626; padding: 20px; margin: 22px 0; border-radius: 0 8px 8px 0;">
        <p style="margin: 6px 0; color:#1a237e;"><strong>Award:</strong> ${awardLabel}</p>
        <p style="margin: 6px 0; color:#1a237e;"><strong>Total Score:</strong> ${data.total_score} / 25</p>
      </div>

      ${data.feedback ? `
      <div style="background: #f0fdf4; border-left: 4px solid #22c55e; padding: 20px; margin: 22px 0; border-radius: 0 8px 8px 0;">
        <p style="font-weight: bold; color: #166534; margin-top: 0;">Interviewer's Feedback</p>
        <p style="color: #333; white-space: pre-wrap; margin: 0; line-height: 1.6;">${data.feedback}</p>
      </div>` : ''}

      ${data.certificate_url ? `
      <div style="text-align:center; margin: 30px 0 18px;">
        <a href="${data.certificate_url}" target="_blank" style="display:inline-block; background:#1a237e; color:#fff; padding:14px 36px; border-radius:6px; text-decoration:none; font-weight:700; letter-spacing:2px; text-transform:uppercase; font-size:13px; box-shadow:0 6px 18px rgba(26,35,126,0.3);">
          View Your Certificate
        </a>
        <p style="font-size:11px; color:#64748b; margin-top:12px;">Your personalised certificate is ready. Click above to view it.</p>
      </div>` : ''}

      <p style="color:#333; line-height: 1.6;">We sincerely appreciate the time and effort you invested in this evaluation. We will be in touch soon with the next steps. Wishing you continued success in your journey.</p>
      <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 28px 0;">
      <p style="color: #64748b; margin: 0;">Warm regards,<br><strong style="color:#1a237e;">Fortune Cloud Technologies</strong></p>
    </div>
  </div>
</body></html>`;
}

async function sendSmtpEmail(user: string, password: string, to: string, subject: string, html: string): Promise<void> {
  const boundary = "boundary_" + crypto.randomUUID().replace(/-/g, "");
  const rawMessage = [
    `From: Fortune Cloud Technologies <${user}>`,
    `To: ${to}`,
    `Subject: ${subject}`,
    `MIME-Version: 1.0`,
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    ``,
    `--${boundary}`,
    `Content-Type: text/plain; charset=utf-8`,
    ``,
    `Please view this email in an HTML-capable email client.`,
    ``,
    `--${boundary}`,
    `Content-Type: text/html; charset=utf-8`,
    ``,
    html,
    ``,
    `--${boundary}--`,
  ].join("\r\n");

  const conn = await Deno.connect({ hostname: "smtp.gmail.com", port: 587 });
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const read = async (c: any) => { const b = new Uint8Array(4096); const n = await c.read(b); return dec.decode(b.subarray(0, n || 0)); };
  const send = async (c: any, cmd: string) => { await c.write(enc.encode(cmd + "\r\n")); return await read(c); };

  await read(conn);
  await send(conn, "EHLO localhost");
  await send(conn, "STARTTLS");
  const tls = await Deno.startTls(conn, { hostname: "smtp.gmail.com" });
  await send(tls, "EHLO localhost");
  await send(tls, "AUTH LOGIN");
  await send(tls, btoa(user));
  const auth = await send(tls, btoa(password));
  if (!auth.startsWith("235")) { tls.close(); throw new Error("SMTP Auth failed: " + auth); }
  await send(tls, `MAIL FROM:<${user}>`);
  await send(tls, `RCPT TO:<${to}>`);
  await send(tls, "DATA");
  await tls.write(enc.encode(rawMessage + "\r\n.\r\n"));
  await read(tls);
  await send(tls, "QUIT");
  tls.close();
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const data: CertificateRequest = await req.json();
    const grade = gradeFor(data.total_score);
    const badgeHtml = buildBadgeHtml(data.student_name, data.batch, grade);

    // Update certifications row (no PDF anymore — store grade in URL field as label)
    const { data: existing } = await supabase
      .from("certifications")
      .select("id")
      .eq("booking_id", data.booking_id)
      .maybeSingle();

    const certPayload = {
      certificate_url: data.certificate_url || `grade:${grade}`,
      is_sent: data.send_email,
      sent_at: data.send_email ? new Date().toISOString() : null,
    };
    if (existing) {
      await supabase.from("certifications").update(certPayload).eq("id", (existing as any).id);
    } else {
      await supabase.from("certifications").insert({ booking_id: data.booking_id, ...certPayload });
    }

    if (data.send_email) {
      const GMAIL_USER = Deno.env.get("GMAIL_USER");
      const GMAIL_APP_PASSWORD = Deno.env.get("GMAIL_APP_PASSWORD");
      if (GMAIL_USER && GMAIL_APP_PASSWORD) {
        const { data: booking } = await supabase
          .from("bookings")
          .select("student_email")
          .eq("id", data.booking_id)
          .single();
        if (booking) {
          const html = buildEmailHtml(data, badgeHtml);
          try {
            await sendSmtpEmail(GMAIL_USER, GMAIL_APP_PASSWORD, (booking as any).student_email,
              `Your Result – ${data.interview_title}`, html);
          } catch (emailErr: any) {
            console.error("Failed to send result email:", emailErr.message);
          }
        }
      }
    }

    return new Response(JSON.stringify({ success: true, grade }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Result generation error:", error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
};

serve(handler);
