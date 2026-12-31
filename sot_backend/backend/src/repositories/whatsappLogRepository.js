import pool from '../config/db.js';

/**
 * Inserts a WhatsApp delivery log entry safely without breaking core flows.
 */
export async function insertWhatsappLog(
  {
    applicantId = null,
    eventType,
    targetPhone = null,
    messagePreview = '',
    deliveryStatus,
    gatewayMode = null,
    gatewayMessageId = null,
    errorReason = null,
  },
  executor = pool,
) {
  const safeId =
    Array.isArray(gatewayMessageId)
      ? gatewayMessageId.join(', ')
      : gatewayMessageId !== null && gatewayMessageId !== undefined
        ? String(gatewayMessageId)
        : null;

  try {
    await executor.execute(
      `INSERT INTO whatsapp_logs (
         applicant_id,
         event_type,
         target_phone,
         message_preview,
         delivery_status,
         gateway_mode,
         gateway_message_id,
         error_reason
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        applicantId || null,
        String(eventType || 'UNKNOWN').slice(0, 50),
        targetPhone ? String(targetPhone).slice(0, 30) : null,
        String(messagePreview || '').slice(0, 2000),
        deliveryStatus,
        gatewayMode ? String(gatewayMode).slice(0, 30) : null,
        safeId ? safeId.slice(0, 100) : null,
        errorReason ? String(errorReason).slice(0, 1000) : null,
      ],
    );
  } catch (err) {
    console.error('[WhatsAppLog] Gagal menyimpan log WhatsApp:', err.message);
  }
}

/**
 * Returns recent WhatsApp delivery log entries sorted newest first.
 */
export async function findWhatsappLogs({ limit = 30 } = {}, executor = pool) {
  const safeLimit = Math.min(Math.max(Number(limit) || 30, 1), 100);
  const [rows] = await executor.execute(
    `SELECT
       id,
       applicant_id,
       event_type,
       target_phone,
       message_preview,
       delivery_status,
       gateway_mode,
       gateway_message_id,
       error_reason,
       DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') AS created_at
     FROM whatsapp_logs
     ORDER BY id DESC
     LIMIT ?`,
    [String(safeLimit)],
  );

  return rows.map((row) => ({
    id: Number(row.id),
    applicantId: row.applicant_id,
    eventType: row.event_type,
    targetPhone: row.target_phone,
    messagePreview: row.message_preview,
    deliveryStatus: row.delivery_status,
    gatewayMode: row.gateway_mode,
    gatewayMessageId: row.gateway_message_id,
    errorReason: row.error_reason,
    createdAt: row.created_at,
  }));
}
