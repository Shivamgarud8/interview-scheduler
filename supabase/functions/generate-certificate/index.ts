import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { PDFDocument, rgb, StandardFonts } from "https://esm.sh/pdf-lib@1.17.1";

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
}

async function generateCertificatePDF(data: CertificateRequest): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([842, 595]); // A4 landscape
  const { width, height } = page.getSize();

  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const timesRomanItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

  // Border
  page.drawRectangle({
    x: 20, y: 20, width: width - 40, height: height - 40,
    borderColor: rgb(0.2, 0.3, 0.6), borderWidth: 3,
  });
  page.drawRectangle({
    x: 30, y: 30, width: width - 60, height: height - 60,
    borderColor: rgb(0.6, 0.5, 0.2), borderWidth: 1,
  });

  // Header: CERTIFICATE
  const certText = "CERTIFICATE";
  const certWidth = helveticaBold.widthOfTextAtSize(certText, 42);
  page.drawText(certText, {
    x: (width - certWidth) / 2, y: height - 100,
    size: 42, font: helveticaBold, color: rgb(0.15, 0.22, 0.45),
  });

  // Subtitle: OF PARTICIPATION
  const subText = "OF PARTICIPATION";
  const subWidth = helvetica.widthOfTextAtSize(subText, 16);
  page.drawText(subText, {
    x: (width - subWidth) / 2, y: height - 125,
    size: 16, font: helvetica, color: rgb(0.4, 0.4, 0.4),
  });

  // Line separator
  page.drawLine({
    start: { x: 200, y: height - 140 },
    end: { x: width - 200, y: height - 140 },
    thickness: 1, color: rgb(0.6, 0.5, 0.2),
  });

  // "This is to certify that"
  const certifyText = "This is to certify that";
  const certifyWidth = timesRomanItalic.widthOfTextAtSize(certifyText, 14);
  page.drawText(certifyText, {
    x: (width - certifyWidth) / 2, y: height - 175,
    size: 14, font: timesRomanItalic, color: rgb(0.3, 0.3, 0.3),
  });

  // Candidate Name (centered, large)
  const nameWidth = helveticaBold.widthOfTextAtSize(data.student_name, 32);
  page.drawText(data.student_name, {
    x: (width - nameWidth) / 2, y: height - 215,
    size: 32, font: helveticaBold, color: rgb(0.1, 0.1, 0.5),
  });

  // Underline under name
  page.drawLine({
    start: { x: (width - nameWidth) / 2 - 20, y: height - 220 },
    end: { x: (width + nameWidth) / 2 + 20, y: height - 220 },
    thickness: 1, color: rgb(0.6, 0.5, 0.2),
  });

  // Body text
  const bodyText = `has successfully completed the interview for the position of`;
  const bodyWidth = helvetica.widthOfTextAtSize(bodyText, 13);
  page.drawText(bodyText, {
    x: (width - bodyWidth) / 2, y: height - 255,
    size: 13, font: helvetica, color: rgb(0.3, 0.3, 0.3),
  });

  // Interview Title
  const titleWidth = helveticaBold.widthOfTextAtSize(data.interview_title, 22);
  page.drawText(data.interview_title, {
    x: (width - titleWidth) / 2, y: height - 285,
    size: 22, font: helveticaBold, color: rgb(0.15, 0.22, 0.45),
  });

  // Award & Score
  const awardLabel = data.award.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase());
  const scoreText = `Award: ${awardLabel}  |  Total Score: ${data.total_score} / 25`;
  const scoreWidth = helvetica.widthOfTextAtSize(scoreText, 13);
  page.drawText(scoreText, {
    x: (width - scoreWidth) / 2, y: height - 320,
    size: 13, font: helvetica, color: rgb(0.3, 0.3, 0.3),
  });

  // Skills breakdown
  const skills = [
    { label: "Communication Skills", score: data.communication_skills },
    { label: "Technical Knowledge", score: data.technical_knowledge },
    { label: "Problem Solving", score: data.problem_solving },
    { label: "Attitude & Behavior", score: data.attitude_behavior },
    { label: "Confidence & Body Language", score: data.confidence_body_language },
  ];

  let yPos = height - 355;
  for (const skill of skills) {
    const skillText = `${skill.label}: ${skill.score}/5`;
    const sw = helvetica.widthOfTextAtSize(skillText, 10);
    page.drawText(skillText, {
      x: (width - sw) / 2, y: yPos,
      size: 10, font: helvetica, color: rgb(0.45, 0.45, 0.45),
    });
    yPos -= 16;
  }

  // Date (right side)
  const dateText = `Date: ${data.interview_date}`;
  const dateWidth = helvetica.widthOfTextAtSize(dateText, 11);
  page.drawText(dateText, {
    x: width - dateWidth - 60, y: 80,
    size: 11, font: helvetica, color: rgb(0.4, 0.4, 0.4),
  });

  // Footer: Fortune Cloud Management
  const footerText = "Fortune Cloud Management";
  const footerWidth = helveticaBold.widthOfTextAtSize(footerText, 12);
  page.drawText(footerText, {
    x: 60, y: 80,
    size: 12, font: helveticaBold, color: rgb(0.15, 0.22, 0.45),
  });

  // Signature line
  page.drawLine({
    start: { x: 60, y: 95 },
    end: { x: 60 + footerWidth, y: 95 },
    thickness: 1, color: rgb(0.3, 0.3, 0.3),
  });

  const sigText = "Authorized Signatory";
  page.drawText(sigText, {
    x: 60, y: 65,
    size: 9, font: timesRomanItalic, color: rgb(0.5, 0.5, 0.5),
  });

  return await pdfDoc.save();
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const data: CertificateRequest = await req.json();

    // Generate PDF
    const pdfBytes = await generateCertificatePDF(data);

    // Upload to storage
    const fileName = `${data.booking_id}_${Date.now()}.pdf`;
    const { error: uploadError } = await supabase.storage
      .from("certificates")
      .upload(fileName, pdfBytes, {
        contentType: "application/pdf",
        upsert: true,
      });

    if (uploadError) {
      throw new Error(`Upload failed: ${uploadError.message}`);
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from("certificates")
      .getPublicUrl(fileName);

    const certificateUrl = urlData.publicUrl;

    // Update certifications table
    const { data: existing } = await supabase
      .from("certifications")
      .select("id")
      .eq("booking_id", data.booking_id)
      .maybeSingle();

    if (existing) {
      await supabase
        .from("certifications")
        .update({
          certificate_url: certificateUrl,
          is_sent: data.send_email,
          sent_at: data.send_email ? new Date().toISOString() : null,
        })
        .eq("id", existing.id);
    } else {
      await supabase
        .from("certifications")
        .insert({
          booking_id: data.booking_id,
          certificate_url: certificateUrl,
          is_sent: data.send_email,
          sent_at: data.send_email ? new Date().toISOString() : null,
        });
    }

    // Send email if requested
    if (data.send_email) {
      const GMAIL_USER = Deno.env.get("GMAIL_USER");
      const GMAIL_APP_PASSWORD = Deno.env.get("GMAIL_APP_PASSWORD");

      if (GMAIL_USER && GMAIL_APP_PASSWORD) {
        // Get student email from booking
        const { data: booking } = await supabase
          .from("bookings")
          .select("student_email, student_name")
          .eq("id", data.booking_id)
          .single();

        if (booking) {
          const awardLabel = data.award.replace('_', ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
          
          const emailHtml = `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="font-family: 'Segoe UI', sans-serif; margin: 0; padding: 0; background-color: #f4f4f5;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #f59e0b, #d97706); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
      <h1 style="color: #fff; margin: 0; font-size: 24px;">🏆 Your Participation Certificate</h1>
    </div>
    <div style="background: #fff; padding: 30px; border-radius: 0 0 12px 12px;">
      <p>Dear <strong>${data.student_name}</strong>,</p>
      <p>Thank you for attending the interview for the position of <strong>${data.interview_title}</strong>.</p>
      
      <div style="background: #f8fafc; border-left: 4px solid #6366f1; padding: 20px; margin: 20px 0;">
        <p style="font-weight: bold; color: #64748b; margin-top: 0;">Your Evaluation (0–5 scale)</p>
        <p>• Communication Skills: <strong>${data.communication_skills}</strong></p>
        <p>• Technical / Job Knowledge: <strong>${data.technical_knowledge}</strong></p>
        <p>• Problem-Solving Ability: <strong>${data.problem_solving}</strong></p>
        <p>• Positive Attitude & Professional Behavior: <strong>${data.attitude_behavior}</strong></p>
        <p>• Confidence & Body Language: <strong>${data.confidence_body_language}</strong></p>
      </div>
      
      <div style="background: #fffbeb; border-left: 4px solid #f59e0b; padding: 20px; margin: 20px 0;">
        <p style="margin-top: 0;"><strong>Award:</strong> ${awardLabel}</p>
        <p><strong>Total Score:</strong> ${data.total_score} / 25</p>
      </div>
      
      <p>Your participation certificate can be accessed here:</p>
      <p><a href="${certificateUrl}" style="display: inline-block; padding: 12px 24px; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: #fff; text-decoration: none; border-radius: 8px; font-weight: bold;">📄 Download Certificate</a></p>
      
      <p>We appreciate your time and will update you soon regarding the next steps.</p>
      <p style="color: #64748b; margin-top: 30px;">Best regards,<br><strong>Fortune Cloud Management</strong></p>
    </div>
  </div>
</body></html>`;

          // Send email via SMTP
          try {
            const subject = `Your Participation Certificate – ${data.interview_title}`;
            await sendSmtpEmail(GMAIL_USER, GMAIL_APP_PASSWORD, booking.student_email, subject, emailHtml);
            console.log(`Certificate email sent to ${booking.student_email}`);
          } catch (emailErr: any) {
            console.error("Failed to send certificate email:", emailErr.message);
          }
        }
      }
    }

    return new Response(
      JSON.stringify({ success: true, certificate_url: certificateUrl }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Certificate generation error:", error.message);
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
