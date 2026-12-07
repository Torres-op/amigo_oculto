import type { EmailMessage } from "@/lib/email";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderLayout(groupName: string, content: string): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
  <body style="margin:0;padding:0;background:#fbf8f3;font-family:Arial,Helvetica,sans-serif;color:#1f1a17;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#fbf8f3;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;background:#ffffff;border:1px solid #eadcc0;border-radius:16px;">
            <tr>
              <td style="padding:24px 24px 8px;text-align:center;">
                <p style="margin:0;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#b8913f;font-weight:bold;">Amigo Secreto</p>
                <h1 style="margin:8px 0 0;font-size:22px;color:#7f1d1d;">${escapeHtml(groupName)}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 24px 24px;font-size:16px;line-height:1.5;">
                ${content}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

interface AccessCodeEmailInput {
  to: string;
  groupName: string;
  participantName: string;
  code: string;
}

export function accessCodeEmail({
  to,
  groupName,
  participantName,
  code,
}: AccessCodeEmailInput): EmailMessage {
  const content = `
    <p style="margin:0 0 16px;">Olá, ${escapeHtml(participantName)}!</p>
    <p style="margin:0 0 16px;">Use o código abaixo para entrar no amigo secreto:</p>
    <p style="margin:0 0 16px;text-align:center;font-size:32px;font-weight:bold;letter-spacing:8px;color:#1f5132;">${code}</p>
    <p style="margin:0 0 16px;">O código vale por 10 minutos.</p>
    <p style="margin:0;font-size:14px;color:#6b625c;">Se você não pediu este código, pode ignorar este e-mail.</p>
  `;

  return {
    to,
    subject: `Seu código de acesso: ${code}`,
    html: renderLayout(groupName, content),
    text: [
      `Olá, ${participantName}!`,
      "",
      `Use o código abaixo para entrar no amigo secreto "${groupName}":`,
      "",
      code,
      "",
      "O código vale por 10 minutos.",
      "Se você não pediu este código, pode ignorar este e-mail.",
    ].join("\n"),
  };
}

interface FirstWishEmailInput {
  to: string;
  groupName: string;
  giverName: string;
  receiverName: string;
  myAreaUrl: string;
}

export function firstWishEmail({
  to,
  groupName,
  giverName,
  receiverName,
  myAreaUrl,
}: FirstWishEmailInput): EmailMessage {
  const content = `
    <p style="margin:0 0 16px;">Olá, ${escapeHtml(giverName)}!</p>
    <p style="margin:0 0 16px;"><strong>${escapeHtml(receiverName)}</strong>, o seu amigo secreto, adicionou um desejo à lista.</p>
    <p style="margin:0 0 24px;">Acesse para ver e se inspirar na hora de escolher o presente.</p>
    <p style="margin:0 0 16px;text-align:center;">
      <a href="${escapeHtml(myAreaUrl)}" style="display:inline-block;background:#7f1d1d;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 24px;border-radius:12px;">Ver lista de desejos</a>
    </p>
    <p style="margin:0;font-size:14px;color:#6b625c;">Guarde segredo: só você sabe quem tirou.</p>
  `;

  return {
    to,
    subject: "Seu amigo secreto adicionou um desejo!",
    html: renderLayout(groupName, content),
    text: [
      `Olá, ${giverName}!`,
      "",
      `${receiverName}, o seu amigo secreto, adicionou um desejo à lista.`,
      "",
      `Acesse para ver: ${myAreaUrl}`,
      "",
      "Guarde segredo: só você sabe quem tirou.",
    ].join("\n"),
  };
}

interface OrganizerLinkEmailInput {
  to: string;
  groupName: string;
  adminUrl: string;
  publicUrl: string;
}

export function organizerLinkEmail({
  to,
  groupName,
  adminUrl,
  publicUrl,
}: OrganizerLinkEmailInput): EmailMessage {
  const content = `
    <p style="margin:0 0 16px;">O amigo secreto foi criado e o sorteio já foi feito.</p>
    <p style="margin:0 0 24px;">Este é o seu <strong>link de organizador</strong>. É por ele que você volta ao painel para adicionar ou remover pessoas e acompanhar quem já entrou.</p>
    <p style="margin:0 0 16px;text-align:center;">
      <a href="${escapeHtml(adminUrl)}" style="display:inline-block;background:#7f1d1d;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 24px;border-radius:12px;">Abrir meu painel</a>
    </p>
    <p style="margin:0 0 24px;font-size:14px;color:#6b625c;word-break:break-all;">${escapeHtml(adminUrl)}</p>
    <p style="margin:0 0 8px;">Para a família, mande este outro link:</p>
    <p style="margin:0 0 24px;"><a href="${escapeHtml(publicUrl)}" style="color:#1f5132;font-weight:bold;word-break:break-all;">${escapeHtml(publicUrl)}</a></p>
    <p style="margin:0;font-size:14px;color:#6b625c;">Não compartilhe o link de organizador. Mesmo com ele, ninguém vê quem tirou quem.</p>
  `;

  return {
    to,
    subject: `Seu link de organizador do amigo secreto ${groupName}`,
    html: renderLayout(groupName, content),
    text: [
      "O amigo secreto foi criado e o sorteio já foi feito.",
      "",
      `Seu link de organizador (não compartilhe): ${adminUrl}`,
      "",
      `Link para a família: ${publicUrl}`,
      "",
      "Mesmo com o link de organizador, ninguém vê quem tirou quem.",
    ].join("\n"),
  };
}

interface DrawChangedEmailInput {
  to: string;
  groupName: string;
  participantName: string;
  myAreaUrl: string;
}

export function drawChangedEmail({
  to,
  groupName,
  participantName,
  myAreaUrl,
}: DrawChangedEmailInput): EmailMessage {
  const content = `
    <p style="margin:0 0 16px;">Olá, ${escapeHtml(participantName)}!</p>
    <p style="margin:0 0 16px;">O sorteio foi atualizado pelo organizador e <strong>o seu amigo secreto mudou</strong>.</p>
    <p style="margin:0 0 24px;">Acesse a sua área para descobrir quem você tirou agora.</p>
    <p style="margin:0 0 16px;text-align:center;">
      <a href="${escapeHtml(myAreaUrl)}" style="display:inline-block;background:#7f1d1d;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 24px;border-radius:12px;">Ver meu amigo secreto</a>
    </p>
    <p style="margin:0;font-size:14px;color:#6b625c;">Se você já comprou um presente, fale com o organizador.</p>
  `;

  return {
    to,
    subject: "Seu amigo secreto mudou",
    html: renderLayout(groupName, content),
    text: [
      `Olá, ${participantName}!`,
      "",
      "O sorteio foi atualizado pelo organizador e o seu amigo secreto mudou.",
      "",
      `Acesse a sua área para descobrir quem você tirou agora: ${myAreaUrl}`,
      "",
      "Se você já comprou um presente, fale com o organizador.",
    ].join("\n"),
  };
}
