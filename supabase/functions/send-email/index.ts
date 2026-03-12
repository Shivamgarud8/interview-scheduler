import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface EmailRequest {
  to: string;
  subject: string;
  type: "booking_confirmation" | "walkin_confirmation" | "certificate" | "absent_notification" | "slot_rearranged";
  data: {
    student_name: string;
    slot?: string;
    time?: string;
    interview_title?: string;
    interview_date?: string;
    award?: string;
    total_score?: number;
    old_slot?: string;
    new_slot?: string;
    old_time?: string;
    new_time?: string;
    feedback?: string;
  };
}

const createBookingEmail = (data: EmailRequest["data"]): string => {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="font-family: 'Segoe UI', sans-serif; margin: 0; padding: 0; background-color: #f4f4f5;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #6366f1, #8b5cf6); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
      <h1 style="color: #fff; margin: 0; font-size: 24px;">Interview Slot Confirmed!</h1>
    </div>
    <div style="background: #fff; padding: 30px; border-radius: 0 0 12px 12px;">
      <p>Dear <strong>${data.student_name}</strong>,</p>
      <p>Greetings from Fortune Cloud Management.</p>
      <p>We are pleased to inform you that your slot has been successfully booked for the <strong>${data.interview_title || ''}</strong> interview.</p>
      <div style="background: #f8fafc; border-left: 4px solid #6366f1; padding: 20px; margin: 20px 0;">
        <p style="font-weight: bold; color: #64748b;">Interview Details</p>
        <p>• <strong>Interview Title:</strong> ${data.interview_title || 'TBD'}</p>
        <p>• <strong>Interview Date:</strong> ${data.interview_date || 'TBD'}</p>
        <p>• <strong>Time:</strong> ${data.time || 'TBD'}</p>
        <p>• <strong>Slot Number:</strong> ${data.slot || 'TBD'}</p>
      </div>
      <p><strong>Important Instructions:</strong></p>
      <ul>
        <li>Kindly arrive 15–20 minutes before the scheduled time.</li>
        <li>Bring an updated copy of your resume.</li>
        <li>Wear formal attire.</li>
        <li>Stay calm and hydrated before the interview.</li>
      </ul>
      <p>We look forward to meeting you and wish you the very best.</p>
      <p style="color: #64748b; margin-top: 30px;">Kind Regards,<br><strong>Fortune Cloud Management</strong></p>
    </div>
  </div>
</body></html>`;
};

const createWalkinEmail = (data: EmailRequest["data"]): string => {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="font-family: 'Segoe UI', sans-serif; margin: 0; padding: 0; background-color: #f4f4f5;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #10b981, #059669); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
      <h1 style="color: #fff; margin: 0; font-size: 24px;">Walk-in Slot Confirmed!</h1>
    </div>
    <div style="background: #fff; padding: 30px; border-radius: 0 0 12px 12px;">
      <p>Dear <strong>${data.student_name}</strong>,</p>
      <p>Greetings from Fortune Cloud Management.</p>
      <p>You have been successfully registered as a walk-in candidate for <strong>${data.interview_title || ''}</strong>.</p>
      <div style="background: #f8fafc; border-left: 4px solid #10b981; padding: 20px; margin: 20px 0;">
        <p style="font-weight: bold; color: #64748b;">Your Assigned Slot</p>
        <p>• <strong>Interview Title:</strong> ${data.interview_title || 'TBD'}</p>
        <p>• <strong>Date:</strong> ${data.interview_date || 'TBD'}</p>
        <p>• <strong>Time:</strong> ${data.time || 'TBD'}</p>
        <p>• <strong>Slot Number:</strong> ${data.slot || 'TBD'}</p>
      </div>
      <ul>
        <li>Kindly arrive 15–20 minutes before the scheduled time.</li>
        <li>Bring an updated copy of your resume.</li>
        <li>Wear formal attire.</li>
      </ul>
      <p style="color: #64748b; margin-top: 30px;">Kind Regards,<br><strong>Fortune Cloud Management</strong></p>
    </div>
  </div>
</body></html>`;
};

const createCertificateEmail = (data: EmailRequest["data"]): string => {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="font-family: 'Segoe UI', sans-serif; margin: 0; padding: 0; background-color: #f4f4f5;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #f59e0b, #d97706); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
      <h1 style="color: #fff; margin: 0; font-size: 24px;">🏆 Congratulations!</h1>
    </div>
    <div style="background: #fff; padding: 30px; border-radius: 0 0 12px 12px;">
      <p>Dear <strong>${data.student_name}</strong>,</p>
      <p>Congratulations on completing your interview!</p>
      <div style="background: #fffbeb; border-left: 4px solid #f59e0b; padding: 20px; margin: 20px 0;">
        <p style="font-weight: bold; color: #92400e;">Your Evaluation</p>
        <p><strong>Award:</strong> ${data.award || 'N/A'}</p>
        <p><strong>Total Score:</strong> ${data.total_score || 0}/25</p>
        <p><strong>Interview:</strong> ${data.interview_title || 'TBD'}</p>
        <p><strong>Date:</strong> ${data.interview_date || 'TBD'}</p>
      </div>
      ${data.feedback ? `
      <div style="background: #f0fdf4; border-left: 4px solid #22c55e; padding: 20px; margin: 20px 0;">
        <p style="font-weight: bold; color: #166534;">Interviewer's Feedback</p>
        <p style="color: #333; white-space: pre-wrap;">${data.feedback}</p>
      </div>` : ''}
      <p style="color: #64748b; margin-top: 30px;">Kind Regards,<br><strong>Fortune Cloud Management</strong></p>
    </div>
  </div>
</body></html>`;
};

const createAbsentEmail = (data: EmailRequest["data"]): string => {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="font-family: 'Segoe UI', sans-serif; margin: 0; padding: 0; background-color: #f4f4f5;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #dc2626, #b91c1c); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
      <h1 style="color: #fff; margin: 0; font-size: 24px;">⚠️ Marked as Absent</h1>
    </div>
    <div style="background: #fff; padding: 30px; border-radius: 0 0 12px 12px;">
      <p>Dear <strong>${data.student_name}</strong>,</p>
      <p>Greetings from Fortune Cloud Management.</p>
      <p>We regret to inform you that you have been <strong style="color: #dc2626;">marked as absent</strong> for your scheduled interview.</p>
      <div style="background: #fef2f2; border-left: 4px solid #dc2626; padding: 20px; margin: 20px 0;">
        <p style="font-weight: bold; color: #991b1b;">Interview Details</p>
        <p>• <strong>Interview Title:</strong> ${data.interview_title || 'TBD'}</p>
        <p>• <strong>Interview Date:</strong> ${data.interview_date || 'TBD'}</p>
        <p>• <strong>Scheduled Time:</strong> ${data.time || 'TBD'}</p>
        <p>• <strong>Slot Number:</strong> ${data.slot || 'TBD'}</p>
      </div>
      <p>Since you were not present during the allotted time, your interview <strong>could not be evaluated</strong>. Your slot is no longer active.</p>
      <p style="background: #fef2f2; padding: 15px; border-radius: 8px; border: 1px solid #fecaca;">
        <strong>⚠️ Important:</strong> Please connect with the management team <strong>as soon as possible</strong> for further guidance and to discuss next steps regarding your interview process.
      </p>
      <p style="color: #64748b; margin-top: 30px;">Kind Regards,<br><strong>Fortune Cloud Management</strong></p>
    </div>
  </div>
</body></html>`;
};

const createSlotRearrangedEmail = (data: EmailRequest["data"]): string => {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="font-family: 'Segoe UI', sans-serif; margin: 0; padding: 0; background-color: #f4f4f5;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #2563eb, #1d4ed8); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
      <h1 style="color: #fff; margin: 0; font-size: 24px;">🔄 Interview Slot Rearranged</h1>
    </div>
    <div style="background: #fff; padding: 30px; border-radius: 0 0 12px 12px;">
      <p>Dear <strong>${data.student_name}</strong>,</p>
      <p>Greetings from Fortune Cloud Management.</p>
      <p>We would like to inform you that your interview slot has been <strong style="color: #2563eb;">rescheduled / rearranged</strong>. Please find your updated details below.</p>
      <div style="background: #eff6ff; border-left: 4px solid #2563eb; padding: 20px; margin: 20px 0;">
        <p style="font-weight: bold; color: #1e40af;">Updated Slot Details</p>
        <p>• <strong>Interview Title:</strong> ${data.interview_title || 'TBD'}</p>
        <p>• <strong>Interview Date:</strong> ${data.interview_date || 'TBD'}</p>
        <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
          <tr>
            <td style="padding: 8px; background: #fee2e2; border-radius: 6px; text-align: center; width: 45%;">
              <p style="margin: 0; font-size: 12px; color: #991b1b;">Previous Slot</p>
              <p style="margin: 4px 0 0; font-weight: bold; color: #dc2626;">${data.old_slot || 'N/A'}</p>
              <p style="margin: 2px 0 0; font-size: 12px; color: #991b1b;">${data.old_time || ''}</p>
            </td>
            <td style="padding: 8px; text-align: center; font-size: 20px;">→</td>
            <td style="padding: 8px; background: #dcfce7; border-radius: 6px; text-align: center; width: 45%;">
              <p style="margin: 0; font-size: 12px; color: #166534;">New Slot</p>
              <p style="margin: 4px 0 0; font-weight: bold; color: #16a34a;">${data.new_slot || 'N/A'}</p>
              <p style="margin: 2px 0 0; font-size: 12px; color: #166534;">${data.new_time || ''}</p>
            </td>
          </tr>
        </table>
      </div>
      <p><strong>Important:</strong> Please attend your interview according to the <strong>new timing</strong> mentioned above.</p>
      <ul>
        <li>Kindly arrive 15–20 minutes before the updated scheduled time.</li>
        <li>Bring an updated copy of your resume.</li>
        <li>Wear formal attire.</li>
      </ul>
      <p style="color: #64748b; margin-top: 30px;">Kind Regards,<br><strong>Fortune Cloud Management</strong></p>
    </div>
  </div>
</body></html>`;
};

async function sendViaGmailApi(user: string, password: string, to: string, subject: string, html: string): Promise<void> {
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

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const GMAIL_USER = Deno.env.get("GMAIL_USER");
    const GMAIL_APP_PASSWORD = Deno.env.get("GMAIL_APP_PASSWORD");

    if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
      console.error("Gmail credentials not configured");
      return new Response(
        JSON.stringify({ error: "Email service not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { to, subject, type, data }: EmailRequest = await req.json();

    if (!to || !subject || !type || !data) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let htmlContent: string;
    switch (type) {
      case "booking_confirmation":
        htmlContent = createBookingEmail(data);
        break;
      case "walkin_confirmation":
        htmlContent = createWalkinEmail(data);
        break;
      case "certificate":
        htmlContent = createCertificateEmail(data);
        break;
      case "absent_notification":
        htmlContent = createAbsentEmail(data);
        break;
      case "slot_rearranged":
        htmlContent = createSlotRearrangedEmail(data);
        break;
      default:
        return new Response(
          JSON.stringify({ error: "Invalid email type" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }

    await sendViaGmailApi(GMAIL_USER, GMAIL_APP_PASSWORD, to, subject, htmlContent);

    console.log(`Email sent successfully to ${to}: ${subject}`);

    return new Response(
      JSON.stringify({ success: true, message: "Email sent successfully", to, subject }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: any) {
    console.error("Error sending email:", error.message);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
};

serve(handler);
