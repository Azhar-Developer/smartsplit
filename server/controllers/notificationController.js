import * as notificationModel from '../models/notificationModel.js';

export const getNotifications = async (req, res) => {
  try {
    const notifications = await notificationModel.getUserNotifications(req.user.id);
    res.json(notifications);
  } catch (error) {
    console.error('getNotifications:', error);
    res.status(500).json({ error: 'Failed to load notifications' });
  }
};

export const getUnreadCount = async (req, res) => {
  try {
    const count = await notificationModel.getUnreadCount(req.user.id);
    res.json({ count });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get count' });
  }
};

export const markNotificationRead = async (req, res) => {
  try {
    await notificationModel.markAsRead(Number(req.params.id), req.user.id);
    res.json({ message: 'Marked as read' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update notification' });
  }
};

export const markAllNotificationsRead = async (req, res) => {
  try {
    await notificationModel.markAllAsRead(req.user.id);
    res.json({ message: 'All marked as read' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update notifications' });
  }
};
