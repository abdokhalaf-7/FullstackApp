import type { Types } from 'mongoose';
import { AuditLogModel } from '../models/AuditLog.js';

export async function recordAuditLog(params: {
  adminId: Types.ObjectId | string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await AuditLogModel.create({
      adminId: params.adminId,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      metadata: params.metadata ?? {},
    });
  } catch (error) {
    console.error('[audit] Failed to write audit log:', error);
  }
}
