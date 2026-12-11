import { AuditLog } from '../models/AuditLog.js';

export const logAuditAction = async ({ userId, userName, userRole, action, entityType, entityId, details, metadata = {} }) => {
  try {
    if (!userId || !action || !entityType) return;
    await AuditLog.create({
      userId,
      userName: userName || 'System User',
      userRole: userRole || 'admin',
      action,
      entityType,
      entityId: entityId ? entityId.toString() : '',
      details: details || '',
      metadata
    });
  } catch (err) {
    console.error('[Audit Logger Error]', err.message);
  }
};
