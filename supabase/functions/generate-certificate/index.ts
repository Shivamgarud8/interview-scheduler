import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { PDFDocument, rgb, StandardFonts, degrees } from "https://esm.sh/pdf-lib@1.17.1";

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
}

function drawSeal(page: any, cx: number, cy: number, radius: number, colors: any) {
  const { gold, darkGold, navy } = colors;
  // Outer ring
  for (let i = 0; i < 24; i++) {
    const angle = (i * 15 * Math.PI) / 180;
    const outerR = radius + 8;
    const innerR = radius - 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    page.drawCircle({ x, y, size: 4, color: gold });
  }
  // Main circle
  page.drawCircle({ x: cx, y: cy, size: radius, borderColor: darkGold, borderWidth: 3, color: rgb(1, 1, 1), opacity: 0 });
  page.drawCircle({ x: cx, y: cy, size: radius - 5, borderColor: navy, borderWidth: 1.5 });
  // Inner circle
  page.drawCircle({ x: cx, y: cy, size: radius - 15, borderColor: darkGold, borderWidth: 1 });
}

async function generateCertificatePDF(data: CertificateRequest): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([842, 595]); // A4 landscape
  const { width, height } = page.getSize();

  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const timesRoman = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const timesItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);
  const timesBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const timesBoldItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanBoldItalic);

  // Colors
  const navy = rgb(0.08, 0.12, 0.28);
  const darkNavy = rgb(0.05, 0.08, 0.2);
  const gold = rgb(0.8, 0.65, 0.15);
  const darkGold = rgb(0.7, 0.55, 0.08);
  const lightGold = rgb(0.92, 0.82, 0.45);
  const darkText = rgb(0.15, 0.15, 0.15);
  const grayText = rgb(0.35, 0.35, 0.35);
  const white = rgb(1, 1, 1);
  const cream = rgb(0.99, 0.97, 0.92);

  // ─── Background ───
  page.drawRectangle({ x: 0, y: 0, width, height, color: cream });

  // ─── Outer decorative border (navy) ───
  const bm = 15; // border margin
  page.drawRectangle({ x: bm, y: bm, width: width - bm * 2, height: height - bm * 2, borderColor: navy, borderWidth: 3 });

  // ─── Inner decorative border (gold) ───
  const im = 25;
  page.drawRectangle({ x: im, y: im, width: width - im * 2, height: height - im * 2, borderColor: darkGold, borderWidth: 1.5 });

  // ─── Second inner border (navy thin) ───
  const im2 = 30;
  page.drawRectangle({ x: im2, y: im2, width: width - im2 * 2, height: height - im2 * 2, borderColor: navy, borderWidth: 0.5 });

  // ─── Corner ornaments ───
  const cornerSize = 40;
  const corners = [
    { x: im + 5, y: height - im - 5 - cornerSize },
    { x: width - im - 5 - cornerSize, y: height - im - 5 - cornerSize },
    { x: im + 5, y: im + 5 },
    { x: width - im - 5 - cornerSize, y: im + 5 },
  ];
  corners.forEach(c => {
    page.drawRectangle({ x: c.x, y: c.y, width: cornerSize, height: cornerSize, borderColor: gold, borderWidth: 1 });
    page.drawRectangle({ x: c.x + 5, y: c.y + 5, width: cornerSize - 10, height: cornerSize - 10, borderColor: darkGold, borderWidth: 0.5 });
  });

  // ─── Top navy banner ───
  page.drawRectangle({ x: 60, y: height - 75, width: width - 120, height: 40, color: navy });

  // ─── Institute name in banner ───
  const instText = "FORTUNE CLOUD TECHNOLOGIES";
  const instSize = 16;
  const instW = helveticaBold.widthOfTextAtSize(instText, instSize);
  page.drawText(instText, {
    x: (width - instW) / 2, y: height - 62,
    size: instSize, font: helveticaBold, color: gold,
  });

  // ─── Gold line under banner ───
  page.drawLine({
    start: { x: 100, y: height - 82 },
    end: { x: width - 100, y: height - 82 },
    thickness: 2, color: gold,
  });

  // ─── CERTIFICATE OF EXCELLENCE ───
  const certLine1 = "CERTIFICATE";
  const certSize1 = 42;
  const cw1 = helveticaBold.widthOfTextAtSize(certLine1, certSize1);
  page.drawText(certLine1, {
    x: (width - cw1) / 2, y: height - 125,
    size: certSize1, font: helveticaBold, color: navy,
  });

  const certLine2 = "OF EXCELLENCE";
  const certSize2 = 20;
  const cw2 = helveticaBold.widthOfTextAtSize(certLine2, certSize2);
  page.drawText(certLine2, {
    x: (width - cw2) / 2, y: height - 150,
    size: certSize2, font: helveticaBold, color: darkGold,
  });

  // ─── Program Title ───
  const progTitle = "CLOUD TECHNICAL EXCELLENCE & INTERVIEW READINESS";
  const progSize = 11;
  const progW = helveticaBold.widthOfTextAtSize(progTitle, progSize);
  page.drawText(progTitle, {
    x: (width - progW) / 2, y: height - 175,
    size: progSize, font: helveticaBold, color: grayText,
  });

  // ─── Decorative line ───
  page.drawLine({
    start: { x: 200, y: height - 185 },
    end: { x: width - 200, y: height - 185 },
    thickness: 1, color: gold,
  });

  // ─── "This certificate is proudly presented to" ───
  const presentText = "This certificate is proudly presented to";
  const presentW = timesItalic.widthOfTextAtSize(presentText, 13);
  page.drawText(presentText, {
    x: (width - presentW) / 2, y: height - 210,
    size: 13, font: timesItalic, color: grayText,
  });

  // ─── Student Name ───
  const nameSize = 34;
  const nameW = timesBoldItalic.widthOfTextAtSize(data.student_name, nameSize);
  const nameY = height - 255;
  page.drawText(data.student_name, {
    x: (width - nameW) / 2, y: nameY,
    size: nameSize, font: timesBoldItalic, color: navy,
  });

  // Gold underline
  const underlineStart = (width - nameW) / 2 - 40;
  const underlineEnd = (width + nameW) / 2 + 40;
  page.drawLine({
    start: { x: underlineStart, y: nameY - 10 },
    end: { x: underlineEnd, y: nameY - 10 },
    thickness: 2, color: gold,
  });
  // Thin secondary line
  page.drawLine({
    start: { x: underlineStart + 20, y: nameY - 15 },
    end: { x: underlineEnd - 20, y: nameY - 15 },
    thickness: 0.5, color: darkGold,
  });

  // ─── Body text ───
  const bodyLines = [
    "for successfully completing the Cloud Technical Excellence & Interview Readiness Program.",
    "The candidate has demonstrated strong knowledge in cloud fundamentals, DevOps practices,",
    "real-world implementation, problem-solving skills, teamwork, and interview confidence.",
  ];

  let bodyY = nameY - 40;
  for (const line of bodyLines) {
    const lw = timesRoman.widthOfTextAtSize(line, 11);
    page.drawText(line, {
      x: (width - lw) / 2, y: bodyY,
      size: 11, font: timesRoman, color: darkText,
    });
    bodyY -= 16;
  }

  // ─── Award & Score box ───
  const awardLabel = data.award.replace('_', ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
  const boxY = bodyY - 15;
  const boxW = 300;
  const boxH = 28;
  const boxX = (width - boxW) / 2;

  page.drawRectangle({ x: boxX, y: boxY, width: boxW, height: boxH, color: navy, borderColor: gold, borderWidth: 1 });

  const scoreText = `Award: ${awardLabel}  ·  Score: ${data.total_score} / 25`;
  const scoreW = helveticaBold.widthOfTextAtSize(scoreText, 11);
  page.drawText(scoreText, {
    x: (width - scoreW) / 2, y: boxY + 9,
    size: 11, font: helveticaBold, color: gold,
  });

  // ─── Certificate ID & Date ───
  const certId = `FCT-${data.booking_id.substring(0, 8).toUpperCase()}`;
  const certIdText = `Certificate ID: ${certId}`;
  page.drawText(certIdText, {
    x: 60, y: boxY - 20,
    size: 9, font: helvetica, color: grayText,
  });

  const dateText = `Date: ${data.interview_date}`;
  const dateW = helvetica.widthOfTextAtSize(dateText, 9);
  page.drawText(dateText, {
    x: width - dateW - 60, y: boxY - 20,
    size: 9, font: helvetica, color: grayText,
  });

  // ─── Gold separator before signatures ───
  page.drawLine({
    start: { x: 60, y: 110 },
    end: { x: width - 60, y: 110 },
    thickness: 1.5, color: gold,
  });

  // ─── Seal ───
  drawSeal(page, width / 2, 140, 30, { gold, darkGold, navy });
  // Small filled circle in center of seal
  page.drawCircle({ x: width / 2, y: 140, size: 8, color: gold });

  // ─── Three Signatories ───
  const trainers = [
    { name: "Trupti Mane", title: "Cloud & DevOps Trainer" },
    { name: "Swati Zampal", title: "Cloud & DevOps Trainer" },
    { name: "Ravindra Bagale", title: "Director, Fortune Cloud Technologies" },
  ];

  const sigSpacing = (width - 120) / 3;
  trainers.forEach((trainer, i) => {
    const xCenter = 60 + sigSpacing * i + sigSpacing / 2;

    // Signature line
    page.drawLine({
      start: { x: xCenter - 75, y: 85 },
      end: { x: xCenter + 75, y: 85 },
      thickness: 1, color: navy,
    });

    // Name
    const nw = helveticaBold.widthOfTextAtSize(trainer.name, 10);
    page.drawText(trainer.name, {
      x: xCenter - nw / 2, y: 70,
      size: 10, font: helveticaBold, color: darkText,
    });

    // Title
    const tw = helvetica.widthOfTextAtSize(trainer.title, 8);
    page.drawText(trainer.title, {
      x: xCenter - tw / 2, y: 57,
      size: 8, font: helvetica, color: grayText,
    });
  });

  // ─── Bottom navy bar ───
  page.drawRectangle({ x: 60, y: 35, width: width - 120, height: 15, color: navy });
  const bottomText = "Fortune Cloud Technologies  ·  Excellence in Cloud & DevOps Training";
  const btW = helvetica.widthOfTextAtSize(bottomText, 7);
  page.drawText(bottomText, {
    x: (width - btW) / 2, y: 39,
    size: 7, font: helvetica, color: gold,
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
    <div style="background: linear-gradient(135deg, #1a1f47, #2d3566); padding: 30px; border-radius: 12px 12px 0 0; text-align: center; border-bottom: 3px solid #c9a626;">
      <h1 style="color: #c9a626; margin: 0; font-size: 22px;">🏆 Certificate of Excellence</h1>
      <p style="color: #ffffff; margin: 8px 0 0; font-size: 13px;">Fortune Cloud Technologies</p>
    </div>
    <div style="background: #fff; padding: 30px; border-radius: 0 0 12px 12px; border: 1px solid #e5e7eb;">
      <p>Dear <strong>${data.student_name}</strong>,</p>
      <p>Thank you for attending the interview for <strong>${data.interview_title}</strong>.</p>

      <div style="background: #f8fafc; border-left: 4px solid #1a1f47; padding: 20px; margin: 20px 0; border-radius: 0 8px 8px 0;">
        <p style="font-weight: bold; color: #1a1f47; margin-top: 0;">Your Evaluation (0–5 scale)</p>
        <p style="margin: 6px 0;">• Communication Skills: <strong>${data.communication_skills}</strong></p>
        <p style="margin: 6px 0;">• Technical / Job Knowledge: <strong>${data.technical_knowledge}</strong></p>
        <p style="margin: 6px 0;">• Problem-Solving Ability: <strong>${data.problem_solving}</strong></p>
        <p style="margin: 6px 0;">• Positive Attitude & Professional Behavior: <strong>${data.attitude_behavior}</strong></p>
        <p style="margin: 6px 0;">• Confidence & Body Language: <strong>${data.confidence_body_language}</strong></p>
      </div>

      <div style="background: #fffbeb; border-left: 4px solid #c9a626; padding: 20px; margin: 20px 0; border-radius: 0 8px 8px 0;">
        <p style="margin-top: 0;"><strong>Award:</strong> ${awardLabel}</p>
        <p><strong>Total Score:</strong> ${data.total_score} / 25</p>
      </div>

      ${data.feedback ? `
      <div style="background: #f0fdf4; border-left: 4px solid #22c55e; padding: 20px; margin: 20px 0; border-radius: 0 8px 8px 0;">
        <p style="font-weight: bold; color: #166534; margin-top: 0;">Interview Evaluation Feedback</p>
        <p style="color: #333; white-space: pre-wrap; margin: 0;">${data.feedback}</p>
      </div>` : ''}

      <p>Your participation certificate can be accessed here:</p>
      <p style="text-align: center;"><a href="${certificateUrl}" style="display: inline-block; padding: 14px 28px; background: linear-gradient(135deg, #1a1f47, #2d3566); color: #c9a626; text-decoration: none; border-radius: 8px; font-weight: bold; border: 1px solid #c9a626;">📄 Download Certificate</a></p>

      <p>We appreciate your time and will update you soon regarding the next steps.</p>
      <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 25px 0;">
      <p style="color: #64748b;">Best regards,<br><strong>Fortune Cloud Technologies</strong></p>
    </div>
  </div>
</body></html>`;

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
