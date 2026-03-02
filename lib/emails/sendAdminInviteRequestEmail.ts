import "server-only";

import { Resend } from "resend";
import { formatSenderAddress } from "./format";
import { buildAdminInviteRequestEmail } from "./admin-invite-request";

type SendAdminInviteRequestEmailParams = {
  requestedByName: string;
  requestedByEmail: string;
  invitedEmail: string;
  invitedName: string;
  expiresAtLabel: string;
  magicLink: string;
};

export async function sendAdminInviteRequestEmail(
  params: SendAdminInviteRequestEmailParams
) {
  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.SUPPORT_EMAIL;
  const controlInbox = process.env.NOREPLY_EMAIL;

  if (!resendKey || !fromEmail || !controlInbox) {
    console.error(
      "admin-invite: missing RESEND_API_KEY, SUPPORT_EMAIL, or NOREPLY_EMAIL"
    );
    return { ok: false };
  }

  const sender = formatSenderAddress(fromEmail, "support");
  const email = buildAdminInviteRequestEmail(params);

  // Two-key control: send the link to the centralized inbox (not the invitee).
  const resend = new Resend(resendKey);
  const { error } = await resend.emails.send({
    from: sender,
    to: controlInbox,
    replyTo: fromEmail,
    subject: email.subject,
    html: email.html,
  });

  if (error) {
    console.error("admin-invite: resend failed", error);
    return { ok: false };
  }

  return { ok: true };
}
