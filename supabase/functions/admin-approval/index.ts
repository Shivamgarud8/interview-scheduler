import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Reuse the SMTP sending logic from send-email function
async function sendViaGmailApi(user: string, password: string, to: string, subject: string, html: string): Promise<void> {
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

function createApprovalEmail(requesterEmail: string, approveUrl: string, rejectUrl: string): string {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="font-family: 'Segoe UI', sans-serif; margin: 0; padding: 0; background-color: #0f172a;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #1e3a5f, #2563eb); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
      <h1 style="color: #fff; margin: 0; font-size: 22px;">New Admin Access Request</h1>
    </div>
    <div style="background: #1e293b; padding: 30px; border-radius: 0 0 12px 12px; color: #e2e8f0;">
      <p>A new user has requested admin access:</p>
      <div style="background: #0f172a; border-left: 4px solid #3b82f6; padding: 15px; margin: 20px 0; border-radius: 4px;">
        <p style="margin: 0;"><strong style="color: #93c5fd;">Email:</strong> ${requesterEmail}</p>
      </div>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${approveUrl}" style="display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #22c55e, #16a34a); color: #fff; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 0 8px; font-size: 15px;">Approve</a>
        <a href="${rejectUrl}" style="display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #ef4444, #dc2626); color: #fff; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 0 8px; font-size: 15px;">Reject</a>
      </div>
      <p style="color: #64748b; font-size: 13px; text-align: center;">Fortune Cloud Technologies - Admin Portal</p>
    </div>
  </div>
</body></html>`;
}

// Helper: always resolve the REAL user_id from auth by email
async function resolveUserId(supabase: any, email: string): Promise<string | null> {
  const { data } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  const found = data?.users?.find((u: any) => u.email === email);
  return found?.id || null;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const url = new URL(req.url);
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    // Handle approve/reject via GET (from email links)
    const action = url.searchParams.get("action");
    const token = url.searchParams.get("token");

    if (action && token) {
      const { data: roleData, error: findError } = await supabase
        .from("user_roles")
        .select("id, user_id, status")
        .eq("approval_token", token)
        .single();

      if (findError || !roleData) {
        return new Response(
          `<html><body style="font-family:sans-serif;text-align:center;padding:60px;background:#0f172a;color:#e2e8f0;">
            <h2>Invalid or expired link</h2>
            <p>This approval link is no longer valid.</p>
          </body></html>`,
          { headers: { ...corsHeaders, "Content-Type": "text/html" }, status: 400 }
        );
      }

      if (roleData.status !== "pending") {
        return new Response(
          `<html><body style="font-family:sans-serif;text-align:center;padding:60px;background:#0f172a;color:#e2e8f0;">
            <h2>Already processed</h2>
            <p>This request has already been ${roleData.status}.</p>
          </body></html>`,
          { headers: { ...corsHeaders, "Content-Type": "text/html" } }
        );
      }

      const newStatus = action === "approve" ? "approved" : "rejected";
      
      // Update status
      await supabase
        .from("user_roles")
        .update({ status: newStatus, approval_token: null })
        .eq("id", roleData.id);

      // If approved, also confirm user's email so they can login
      if (action === "approve" && roleData.user_id) {
        try {
          await supabase.auth.admin.updateUserById(roleData.user_id, {
            email_confirm: true,
          });
          console.log("User email confirmed for:", roleData.user_id);
        } catch (e) {
          console.error("Failed to confirm user email:", e);
        }
      }

      const color = action === "approve" ? "#22c55e" : "#ef4444";
      const icon = action === "approve" ? "&#10004;" : "&#10006;";
      const msg = action === "approve" ? "Admin access has been approved." : "Admin access has been rejected.";

      return new Response(
        `<html><body style="font-family:sans-serif;text-align:center;padding:60px;background:#0f172a;color:#e2e8f0;">
          <div style="font-size:60px;color:${color};">${icon}</div>
          <h2>${msg}</h2>
          <p style="color:#64748b;">Fortune Cloud Technologies</p>
        </body></html>`,
        { headers: { ...corsHeaders, "Content-Type": "text/html" } }
      );
    }

    // Handle POST - send approval request email
    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { email, user_id } = body;

    if (!email) {
      return new Response(JSON.stringify({ error: "Email is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ALWAYS resolve real user_id by email from auth (ignore client-provided user_id)
    const resolvedUserId = await resolveUserId(supabase, email);
    
    if (!resolvedUserId) {
      // User doesn't exist in auth yet - create them
      // This can happen if signup didn't fully complete
      return new Response(JSON.stringify({ error: "User account not found. Please try again." }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log(`Resolved user_id for ${email}: ${resolvedUserId}`);

    // Check if role entry already exists for the REAL user_id
    const { data: existingRole } = await supabase
      .from("user_roles")
      .select("approval_token, status")
      .eq("user_id", resolvedUserId)
      .eq("role", "admin")
      .maybeSingle();

    let approvalToken: string;

    if (existingRole) {
      if (existingRole.status === "approved") {
        return new Response(JSON.stringify({ status: "approved" }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (existingRole.status === "rejected") {
        return new Response(JSON.stringify({ status: "rejected" }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      // Pending - resend email
      approvalToken = existingRole.approval_token;
    } else {
      // Also clean up any orphaned entries with wrong user_id for this email
      // Insert pending role using service role (bypasses RLS)
      const { data: newRole, error: insertError } = await supabase
        .from("user_roles")
        .insert({ user_id: resolvedUserId, role: "admin", status: "pending" })
        .select("approval_token")
        .single();

      if (insertError) {
        console.error("Insert error:", insertError);
        return new Response(JSON.stringify({ error: "Failed to create admin request" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      approvalToken = newRole.approval_token;
    }

    const functionUrl = `${supabaseUrl}/functions/v1/admin-approval`;
    const approveUrl = `${functionUrl}?action=approve&token=${approvalToken}`;
    const rejectUrl = `${functionUrl}?action=reject&token=${approvalToken}`;

    const gmailUser = Deno.env.get("GMAIL_USER")!;
    const gmailPass = Deno.env.get("GMAIL_APP_PASSWORD")!;

    const htmlContent = createApprovalEmail(email, approveUrl, rejectUrl);

    await sendViaGmailApi(
      gmailUser,
      gmailPass,
      "shivam.garud2011@gmail.com",
      `Admin Access Request: ${email}`,
      htmlContent
    );

    return new Response(
      JSON.stringify({ success: true, message: "Approval request sent", status: "pending" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Admin approval error:", error.message);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
};

serve(handler);
