import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  createGroup,
  fetchGroups,
  getGroupDetail,
  fetchGroupMembers,
  fetchActivities,
  getPendingInvites,
  inviteFriends,
  acceptInvite,
  rejectInvite,
  removeMember,
  updateGroupHandler,
  updateBudget,
  deleteGroupHandler,
} from '../controllers/groupController.js';
import { addExpense, fetchExpenses } from '../controllers/expenseController.js';
import { calculateBalances } from '../controllers/settlementController.js';
import { generateInsights } from '../controllers/aiController.js';
import {
  searchUserByFriendId,
  sendFriendRequest,
  acceptFriendRequest,
  rejectFriendRequest,
  getFriendsList,
  getPendingRequests,
  removeFriend,
} from '../controllers/friendController.js';
import {
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
} from '../controllers/notificationController.js';

const router = express.Router();

// Notifications
router.get('/notifications', protect, getNotifications);
router.get('/notifications/unread-count', protect, getUnreadCount);
router.put('/notifications/read-all', protect, markAllNotificationsRead);
router.put('/notifications/:id/read', protect, markNotificationRead);

// Groups
router.post('/groups', protect, createGroup);
router.get('/groups', protect, fetchGroups);
router.get('/groups/invites/pending', protect, getPendingInvites);
router.get('/groups/:id', protect, getGroupDetail);
router.put('/groups/:id', protect, updateGroupHandler);
router.delete('/groups/:id', protect, deleteGroupHandler);
router.get('/groups/:id/members', protect, fetchGroupMembers);
router.post('/groups/:id/invite', protect, inviteFriends);
router.put('/groups/:id/budget', protect, updateBudget);
router.delete('/groups/:id/members/:userId', protect, removeMember);
router.post('/groups/invites/:inviteId/accept', protect, acceptInvite);
router.post('/groups/invites/:inviteId/reject', protect, rejectInvite);

router.get('/activities', protect, fetchActivities);

router.post('/expenses', protect, addExpense);
router.get('/expenses', protect, fetchExpenses);

router.get('/settlements/:group_id', protect, calculateBalances);
router.get('/insights/:group_id', protect, generateInsights);

// Friends
router.get('/friends/search', protect, searchUserByFriendId);
router.post('/friends/request', protect, sendFriendRequest);
router.post('/friends/request/:id/accept', protect, acceptFriendRequest);
router.post('/friends/request/:id/reject', protect, rejectFriendRequest);
router.get('/friends', protect, getFriendsList);
router.get('/friends/requests', protect, getPendingRequests);
router.delete('/friends/:friendId', protect, removeFriend);

export default router;
