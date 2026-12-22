import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from 'npm:zod@3';

const setDisabledSchema = z.object({
  userId: z.string().uuid(),
  disabled: z.boolean(),
});

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Generate a cryptographically strong temporary password
function generateTempPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%';
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => chars[b % chars.length]).join('');
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    // Verify the requesting user is an admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user: requestingUser }, error: userError } = await supabaseAdmin.auth.getUser(token);

    if (userError || !requestingUser) {
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if requesting user is admin
    const { data: adminRole } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", requestingUser.id)
      .eq("role", "admin")
      .maybeSingle();

    if (!adminRole) {
      return new Response(
        JSON.stringify({ error: "Unauthorized - Admin access required" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { action, ...params } = await req.json();

    switch (action) {
      case "create_user": {
        const { email, fullName } = params;
        
        if (!email || !fullName) {
          return new Response(
            JSON.stringify({ error: "Email and full name are required" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Generate a strong temporary password
        const tempPassword = generateTempPassword();

        // Create user with admin API
        const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
          email,
          password: tempPassword,
          email_confirm: true,
          user_metadata: { full_name: fullName },
        });

        if (createError) {
          return new Response(
            JSON.stringify({ error: createError.message }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Mark user as needing password change
        await supabaseAdmin
          .from("profiles")
          .update({ force_password_change: true })
          .eq("id", newUser.user.id);

        return new Response(
          JSON.stringify({ success: true, user: { id: newUser.user.id, email }, tempPassword }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "reset_password": {
        const { userId } = params;
        
        if (!userId) {
          return new Response(
            JSON.stringify({ error: "User ID is required" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Generate a strong temporary password
        const tempPassword = generateTempPassword();

        // Update user password
        const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(userId, {
          password: tempPassword,
        });

        if (updateError) {
          return new Response(
            JSON.stringify({ error: updateError.message }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Mark user as needing password change
        await supabaseAdmin
          .from("profiles")
          .update({ force_password_change: true })
          .eq("id", userId);

        return new Response(
          JSON.stringify({ success: true, tempPassword }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "set_user_disabled": {
        const parsed = setDisabledSchema.safeParse(params);
        if (!parsed.success) {
          return new Response(
            JSON.stringify({ error: "Invalid request", fields: parsed.error.flatten().fieldErrors }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        const { userId, disabled } = parsed.data;

        // An admin must never lock themselves out
        if (userId === requestingUser.id) {
          return new Response(
            JSON.stringify({ error: "You cannot disable your own account" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // A disabled account keeps its data but cannot sign in until re-enabled
        const { error: banError } = await supabaseAdmin.auth.admin.updateUserById(userId, {
          ban_duration: disabled ? "876000h" : "none",
        });

        if (banError) {
          return new Response(
            JSON.stringify({ error: banError.message }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        return new Response(
          JSON.stringify({ success: true, userId, disabled }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "list_disabled_users": {
        const disabledIds: string[] = [];
        const perPage = 1000;
        for (let page = 1; ; page++) {
          const { data, error: listError } = await supabaseAdmin.auth.admin.listUsers({ page, perPage });
          if (listError) {
            return new Response(
              JSON.stringify({ error: listError.message }),
              { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
          }
          for (const authUser of data.users) {
            const bannedUntil = (authUser as { banned_until?: string | null }).banned_until;
            if (bannedUntil && new Date(bannedUntil).getTime() > Date.now()) disabledIds.push(authUser.id);
          }
          if (data.users.length < perPage) break;
        }

        return new Response(
          JSON.stringify({ success: true, disabledIds }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in manage-user function:", errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
