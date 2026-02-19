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

  const timesRoman = await pdfDoc.embedFont(StandardFonts.TimesRoman);

  // Colors
  const navy = rgb(0.12, 0.15, 0.35);
  const gold = rgb(0.78, 0.6, 0.1);
  const darkGold = rgb(0.65, 0.5, 0.05);
  const darkText = rgb(0.2, 0.2, 0.2);
  const grayText = rgb(0.4, 0.4, 0.4);

  // ─── Decorative corner triangles (navy + gold) ───
  // Top-left navy triangle
  page.drawRectangle({ x: 0, y: height - 80, width: 80, height: 80, color: navy });
  // Bottom-right navy triangle  
  page.drawRectangle({ x: width - 80, y: 0, width: 80, height: 80, color: navy });
  // Top-left gold accent
  page.drawRectangle({ x: 0, y: height - 90, width: 10, height: 90, color: gold });
  page.drawRectangle({ x: 0, y: height - 10, width: 90, height: 10, color: gold });
  // Bottom-right gold accent
  page.drawRectangle({ x: width - 10, y: 0, width: 10, height: 90, color: gold });
  page.drawRectangle({ x: width - 90, y: 0, width: 90, height: 10, color: gold });

  // ─── Top border line ───
  page.drawLine({
    start: { x: 60, y: height - 30 },
    end: { x: width - 60, y: height - 30 },
    thickness: 2, color: darkGold,
  });

  // ─── Inner border ───
  page.drawRectangle({
    x: 40, y: 40, width: width - 80, height: height - 80,
    borderColor: navy, borderWidth: 1.5,
  });

  // ─── CERTIFICATE header ───
  const certText = "CERTIFICATE";
  const certSize = 52;
  const certW = helveticaBold.widthOfTextAtSize(certText, certSize);
  page.drawText(certText, {
    x: (width - certW) / 2, y: height - 120,
    size: certSize, font: helveticaBold, color: navy,
  });

  // ─── Interview Title (subtitle) ───
  const titleUpper = data.interview_title.toUpperCase();
  // Split long titles into lines
  const maxTitleWidth = width - 200;
  let titleLines: string[] = [];
  if (helveticaBold.widthOfTextAtSize(titleUpper, 18) > maxTitleWidth) {
    const words = titleUpper.split(' ');
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (helveticaBold.widthOfTextAtSize(test, 18) > maxTitleWidth) {
        titleLines.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    if (line) titleLines.push(line);
  } else {
    titleLines = [titleUpper];
  }

  let titleY = height - 165;
  for (const line of titleLines) {
    const lw = helveticaBold.widthOfTextAtSize(line, 18);
    page.drawText(line, {
      x: (width - lw) / 2, y: titleY,
      size: 18, font: helveticaBold, color: darkText,
    });
    titleY -= 24;
  }

  // ─── "THIS CERTIFICATE IS PRESENTED TO :" ───
  const presentText = "THIS CERTIFICATE IS PRESENTED TO :";
  const presentW = helvetica.widthOfTextAtSize(presentText, 12);
  page.drawText(presentText, {
    x: (width - presentW) / 2, y: titleY - 15,
    size: 12, font: helvetica, color: gold,
  });

  // ─── Candidate Name (centered, large, bold) ───
  const nameSize = 36;
  const nameW = helveticaBold.widthOfTextAtSize(data.student_name, nameSize);
  const nameY = titleY - 65;
  page.drawText(data.student_name, {
    x: (width - nameW) / 2, y: nameY,
    size: nameSize, font: helveticaBold, color: navy,
  });

  // Underline under name
  page.drawLine({
    start: { x: (width - nameW) / 2 - 30, y: nameY - 8 },
    end: { x: (width + nameW) / 2 + 30, y: nameY - 8 },
    thickness: 1.5, color: darkGold,
  });

  // ─── Body paragraph ───
  const bodyLines = [
    `The student successfully completed cloud technical interview preparation`,
    `and gained real-world cloud computing skills.`,
    `The program enhanced technical expertise in cloud fundamentals along with`,
    `soft skills such as communication, problem-solving, teamwork, and interview`,
    `confidence.`,
  ];

  let bodyY = nameY - 45;
  for (const line of bodyLines) {
    const lw = timesRoman.widthOfTextAtSize(line, 12);
    page.drawText(line, {
      x: 80, y: bodyY,
      size: 12, font: timesRoman, color: darkText,
    });
    bodyY -= 18;
  }

  // ─── Award & Score (centered) ───
  const awardLabel = data.award.replace('_', ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
  const scoreText = `Award: ${awardLabel}   |   Total Score: ${data.total_score} / 25`;
  const scoreW = helveticaBold.widthOfTextAtSize(scoreText, 13);
  page.drawText(scoreText, {
    x: (width - scoreW) / 2, y: bodyY - 10,
    size: 13, font: helveticaBold, color: navy,
  });

  // ─── Date (right side) ───
  const dateText = `Date: ${data.interview_date}`;
  const dateW = helvetica.widthOfTextAtSize(dateText, 11);
  page.drawText(dateText, {
    x: width - dateW - 80, y: bodyY - 10,
    size: 11, font: helvetica, color: grayText,
  });

  // ─── Bottom border line ───
  page.drawLine({
    start: { x: 60, y: 100 },
    end: { x: width - 60, y: 100 },
    thickness: 1, color: darkGold,
  });

  // ─── Three Trainers / Signatories ───
  const trainers = [
    { name: "Trupti Mane", title: "DevOps and Cloud Trainer" },
    { name: "Swati Zampal", title: "DevOps and Cloud Trainer" },
    { name: "Ravindra Bagle", title: "DevOps and Cloud Trainer" },
  ];

  const sigSpacing = (width - 120) / 3;
  trainers.forEach((trainer, i) => {
    const xCenter = 60 + sigSpacing * i + sigSpacing / 2;

    // Signature line
    page.drawLine({
      start: { x: xCenter - 70, y: 80 },
      end: { x: xCenter + 70, y: 80 },
      thickness: 1, color: darkText,
    });

    // Name
    const nw = helveticaBold.widthOfTextAtSize(trainer.name, 11);
    page.drawText(trainer.name, {
      x: xCenter - nw / 2, y: 65,
      size: 11, font: helveticaBold, color: darkText,
    });

    // Title
    const tw = helvetica.widthOfTextAtSize(trainer.title, 9);
    page.drawText(trainer.title, {
      x: xCenter - tw / 2, y: 52,
      size: 9, font: helvetica, color: grayText,
    });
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
