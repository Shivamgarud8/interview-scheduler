import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * Scheduled Certificate Delivery — runs daily at 7 PM IST (1:30 PM UTC)
 * Finds all bookings with status 'done' that have evaluations and certifications
 * where is_sent = false and certificate_url is not null, then sends the certificate email.
 */
const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const GMAIL_USER = Deno.env.get("GMAIL_USER");
    const GMAIL_APP_PASSWORD = Deno.env.get("GMAIL_APP_PASSWORD");

    if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
      return new Response(
        JSON.stringify({ error: "Email credentials not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Find unsent certificates that have a URL (generated but scheduled)
    const { data: pendingCerts, error } = await supabase
      .from("certifications")
      .select(`
        id,
        booking_id,
        certificate_url,
        bookings:booking_id (
          student_name,
          student_email,
          interview_id,
          interviews:interview_id (title, interview_date)
        )
      `)
      .eq("is_sent", false)
      .not("certificate_url", "is", null);

    if (error) {
      throw new Error(`Query error: ${error.message}`);
    }

    if (!pendingCerts || pendingCerts.length === 0) {
      console.log("No pending certificates to send");
      return new Response(
        JSON.stringify({ success: true, sent: 0 }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let sentCount = 0;

    for (const cert of pendingCerts) {
      try {
        const booking = cert.bookings as any;
        if (!booking?.student_email) continue;

        const interview = booking.interviews;
        const subject = `Your Participation Certificate – ${interview?.title || 'Interview'}`;

        // Get evaluation for this booking
        const { data: evaluation } = await supabase
          .from("evaluations")
          .select("*")
          .eq("booking_id", cert.booking_id)
          .maybeSingle();

        const awardLabel = evaluation?.award
          ? evaluation.award.replace('_', ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())
          : 'N/A';

        const emailHtml = `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="font-family: 'Segoe UI', sans-serif; margin: 0; padding: 0; background-color: #f4f4f5;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #f59e0b, #d97706); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
      <h1 style="color: #fff; margin: 0; font-size: 24px;">🏆 Your Participation Certificate</h1>
    </div>
    <div style="background: #fff; padding: 30px; border-radius: 0 0 12px 12px;">
      <p>Dear <strong>${booking.student_name}</strong>,</p>
      <p>Thank you for attending the interview for the position of <strong>${interview?.title || ''}</strong>.</p>
      
      <div style="background: #f8fafc; border-left: 4px solid #6366f1; padding: 20px; margin: 20px 0;">
        <p style="font-weight: bold; color: #64748b; margin-top: 0;">Your Evaluation (0–5 scale)</p>
        <p>• Communication Skills: <strong>${evaluation?.communication_skills ?? '-'}</strong></p>
        <p>• Technical / Job Knowledge: <strong>${evaluation?.technical_knowledge ?? '-'}</strong></p>
        <p>• Problem-Solving Ability: <strong>${evaluation?.problem_solving ?? '-'}</strong></p>
        <p>• Positive Attitude & Professional Behavior: <strong>${evaluation?.attitude_behavior ?? '-'}</strong></p>
        <p>• Confidence & Body Language: <strong>${evaluation?.confidence_body_language ?? '-'}</strong></p>
      </div>
      
      <div style="background: #fffbeb; border-left: 4px solid #f59e0b; padding: 20px; margin: 20px 0;">
        <p style="margin-top: 0;"><strong>Award:</strong> ${awardLabel}</p>
        <p><strong>Total Score:</strong> ${evaluation?.total_score ?? 0} / 25</p>
      </div>
      
      <p>Your participation certificate can be accessed here:</p>
      <p><a href="${cert.certificate_url}" style="display: inline-block; padding: 12px 24px; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: #fff; text-decoration: none; border-radius: 8px; font-weight: bold;">📄 Download Certificate</a></p>
      
      <p>We appreciate your time and will update you soon regarding the next steps.</p>
      <p style="color: #64748b; margin-top: 30px;">Best regards,<br><strong>Fortune Cloud Management</strong></p>
    </div>
  </div>
</body></html>`;

        await sendSmtpEmail(GMAIL_USER, GMAIL_APP_PASSWORD, booking.student_email, subject, emailHtml);

        // Mark as sent
        await supabase
          .from("certifications")
          .update({ is_sent: true, sent_at: new Date().toISOString() })
          .eq("id", cert.id);

        sentCount++;
        console.log(`Certificate sent to ${booking.student_email}`);
      } catch (err: any) {
        console.error(`Failed to send certificate ${cert.id}:`, err.message);
      }
    }

    return new Response(
      JSON.stringify({ success: true, sent: sentCount, total: pendingCerts.length }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Scheduled certificates error:", error.message);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
};

async function sendSmtpEmail(user: string, password: string, to: string, subject: string, html: string): Promise<void> {
  const boundary = "boundary_" + crypto.randomUUID().replace(/-/g, "");
  const rawMessage = [
    `From: Fortune Cloud Management <${user}>`,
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
  const textEncoder = new TextEncoder();
  const textDecoder = new TextDecoder();

  async function readResponse(): Promise<string> {
    const buf = new Uint8Array(4096);
    const n = await conn.read(buf);
    return textDecoder.decode(buf.subarray(0, n || 0));
  }

  async function sendCommand(cmd: string): Promise<string> {
    await conn.write(textEncoder.encode(cmd + "\r\n"));
    return await readResponse();
  }

  await readResponse();
  await sendCommand("EHLO localhost");
  await sendCommand("STARTTLS");

  const tlsConn = await Deno.startTls(conn, { hostname: "smtp.gmail.com" });

  async function readTls(): Promise<string> {
    const buf = new Uint8Array(4096);
    const n = await tlsConn.read(buf);
    return textDecoder.decode(buf.subarray(0, n || 0));
  }

  async function sendTls(cmd: string): Promise<string> {
    await tlsConn.write(textEncoder.encode(cmd + "\r\n"));
    return await readTls();
  }

  await sendTls("EHLO localhost");
  await sendTls("AUTH LOGIN");
  await sendTls(btoa(user));
  const authResult = await sendTls(btoa(password));

  if (!authResult.startsWith("235")) {
    tlsConn.close();
    throw new Error("SMTP Authentication failed: " + authResult);
  }

  await sendTls(`MAIL FROM:<${user}>`);
  await sendTls(`RCPT TO:<${to}>`);
  await sendTls("DATA");
  await tlsConn.write(textEncoder.encode(rawMessage + "\r\n.\r\n"));
  await readTls();
  await sendTls("QUIT");
  tlsConn.close();
}

serve(handler);
