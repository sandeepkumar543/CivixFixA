import { Notification } from '../../models/Notification.js';
import { User } from '../../models/User.js';
import { Complaint } from '../../models/Complaint.js';
import { emitToUser, emitToComplaintRoom, emitToAdminRoom } from '../../config/socket.js';

export class NotificationService {
  /**
   * Centralized creation & real-time delivery of a notification.
   * Catches errors internally to prevent breaking primary complaint workflows.
   */
  static async createAndSendNotification({ recipientId, type, title, message, complaintId = null, metadata = {} }) {
    try {
      if (!recipientId) return null;

      const notification = await Notification.create({
        recipient: recipientId,
        type,
        title,
        message,
        complaint: complaintId,
        isRead: false,
        metadata
      });

      const payload = {
        id: notification._id,
        _id: notification._id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        complaintId: complaintId ? complaintId.toString() : null,
        isRead: false,
        metadata: notification.metadata,
        createdAt: notification.createdAt
      };

      // Emit real-time notification to user's private socket room
      emitToUser(recipientId, 'notification:new', payload);

      return notification;
    } catch (err) {
      console.error('[Notification Service Non-blocking Error]', err.message);
      return null;
    }
  }

  /**
   * Notify all active Admin users.
   */
  static async notifyAdmins({ type, title, message, complaintId = null, metadata = {} }) {
    try {
      const admins = await User.find({
        role: { $in: ['admin', 'ADMIN'] },
        isActive: true
      }).select('_id').lean();

      if (!admins || admins.length === 0) return;

      const promises = admins.map((admin) =>
        this.createAndSendNotification({
          recipientId: admin._id,
          type,
          title,
          message,
          complaintId,
          metadata
        })
      );

      await Promise.all(promises);
    } catch (err) {
      console.error('[Notification Admin Broadcast Error]', err.message);
    }
  }

  /**
   * Notify the creator (citizen) of a complaint.
   */
  static async notifyComplaintCreator(complaintId, { type, title, message, metadata = {} }) {
    try {
      const complaint = await Complaint.findById(complaintId).select('createdBy').lean();
      if (complaint && complaint.createdBy) {
        await this.createAndSendNotification({
          recipientId: complaint.createdBy,
          type,
          title,
          message,
          complaintId,
          metadata
        });
      }
    } catch (err) {
      console.error('[Notification Creator Error]', err.message);
    }
  }

  /**
   * Notify the assigned worker of a complaint.
   */
  static async notifyAssignedWorker(complaintId, { type, title, message, metadata = {} }) {
    try {
      const complaint = await Complaint.findById(complaintId).select('assignedTo').lean();
      if (complaint && complaint.assignedTo) {
        await this.createAndSendNotification({
          recipientId: complaint.assignedTo,
          type,
          title,
          message,
          complaintId,
          metadata
        });
      }
    } catch (err) {
      console.error('[Notification Worker Error]', err.message);
    }
  }

  /**
   * Emit real-time live complaint tracking update event.
   */
  static emitComplaintUpdate(complaintId, updateData) {
    try {
      const payload = {
        complaintId: complaintId ? complaintId.toString() : null,
        ...updateData,
        updatedAt: new Date()
      };

      emitToComplaintRoom(complaintId, 'complaint:updated', payload);
      emitToAdminRoom('complaint:updated', payload);
    } catch (err) {
      console.error('[Socket Emit Complaint Update Error]', err.message);
    }
  }
}
