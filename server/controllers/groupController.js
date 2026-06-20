import { z } from 'zod';
import db from '../db.js';
import * as groupModel from '../models/groupModel.js';
import * as notificationModel from '../models/notificationModel.js';

const CATEGORIES = ['Trip', 'Roommates', 'Friends', 'Family', 'Office', 'Event'];

const createGroupSchema = z.object({
  name: z.string().min(2).max(255),
  description: z.string().max(2000).optional(),
  category: z.enum(CATEGORIES).optional(),
  group_image: z.string().max(2000).optional(),
  currency: z.string().max(10).optional(),
  trip_budget: z.coerce.number().min(0).optional(),
});

const inviteSchema = z.object({
  friend_ids: z.array(z.coerce.number()).min(1),
});

export const createGroup = async (req, res) => {
  try {
    const data = createGroupSchema.parse(req.body);
    const groupId = await groupModel.createGroup(
      { ...data, group_image: data.group_image || null },
      req.user.id
    );

    await notificationModel.createNotification({
      userId: req.user.id,
      type: 'group_created',
      title: 'Group created',
      message: `You created "${data.name}"`,
      groupId,
    });

    const detail = await groupModel.getGroupDetail(groupId, req.user.id);
    res.status(201).json(detail);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('createGroup:', error);
    res.status(500).json({ error: 'Failed to create group' });
  }
};

export const fetchGroups = async (req, res) => {
  try {
    const groups = await groupModel.getUserGroups(req.user.id);
    res.json(groups);
  } catch (error) {
    console.error('fetchGroups:', error);
    res.status(500).json({ error: 'Failed to fetch groups' });
  }
};

export const getGroupDetail = async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const detail = await groupModel.getGroupDetail(groupId, req.user.id);
    if (!detail) {
      return res.status(403).json({ error: 'You are not a member of this group' });
    }
    res.json(detail);
  } catch (error) {
    console.error('getGroupDetail:', error);
    res.status(500).json({ error: 'Failed to fetch group' });
  }
};

export const fetchGroupMembers = async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const detail = await groupModel.getGroupDetail(groupId, req.user.id);
    if (!detail) {
      return res.status(403).json({ error: 'Access denied' });
    }
    res.json(detail.members);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch members' });
  }
};

export const getPendingInvites = async (req, res) => {
  try {
    const invites = await groupModel.getPendingGroupInvites(req.user.id);
    res.json(invites);
  } catch (error) {
    console.error('getPendingInvites:', error);
    res.status(500).json({ error: 'Failed to fetch invites' });
  }
};

export const inviteFriends = async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const { friend_ids } = inviteSchema.parse(req.body);

    const isAdmin = await groupModel.isGroupAdmin(groupId, req.user.id);
    if (!isAdmin) {
      return res.status(403).json({ error: 'Only admins can invite members' });
    }

    const [groupRows] = await db.query('SELECT name FROM `groups` WHERE id = ?', [groupId]);
    const groupName = groupRows[0]?.name || 'a group';

    const results = { sent: [], skipped: [] };

    for (const friendId of friend_ids) {
      if (friendId === req.user.id) {
        results.skipped.push({ friendId, reason: 'Cannot invite yourself' });
        continue;
      }

      const isFriend = await groupModel.areFriends(req.user.id, friendId);
      if (!isFriend) {
        results.skipped.push({ friendId, reason: 'Not in your friends list' });
        continue;
      }

      const existingMember = await groupModel.isGroupMember(groupId, friendId);
      if (existingMember) {
        results.skipped.push({ friendId, reason: 'Already a member' });
        continue;
      }

      const existingInvite = await groupModel.getExistingInvite(groupId, friendId);
      if (existingInvite?.status === 'pending') {
        results.skipped.push({ friendId, reason: 'Invite already pending' });
        continue;
      }

      let inviteId;
      if (existingInvite?.status === 'rejected') {
        await db.query(
          `UPDATE group_invites SET status = 'pending', inviter_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
          [req.user.id, existingInvite.id]
        );
        inviteId = existingInvite.id;
      } else {
        inviteId = await groupModel.createGroupInvite(groupId, req.user.id, friendId);
      }

      await notificationModel.createNotification({
        userId: friendId,
        type: 'group_invite',
        title: 'Group invitation',
        message: `${req.user.full_name} invited you to join "${groupName}"`,
        groupId,
        inviteId,
        metadata: { inviter_id: req.user.id, inviter_name: req.user.full_name },
      });

      results.sent.push({ friendId, inviteId });
    }

    res.status(201).json(results);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    console.error('inviteFriends:', error);
    res.status(500).json({ error: 'Failed to send invites' });
  }
};

export const acceptInvite = async (req, res) => {
  try {
    const inviteId = Number(req.params.inviteId);
    const invite = await groupModel.acceptGroupInvite(inviteId, req.user.id);
    if (!invite) {
      return res.status(404).json({ error: 'Invite not found or already handled' });
    }

    const [group] = await db.query('SELECT name FROM `groups` WHERE id = ?', [invite.group_id]);

    const memberIds = await groupModel.getGroupMemberIds(invite.group_id);
    for (const memberId of memberIds) {
      if (memberId === req.user.id) continue;
      await notificationModel.createNotification({
        userId: memberId,
        type: 'member_joined',
        title: 'New member',
        message: `${req.user.full_name} joined "${group[0]?.name || 'the group'}"`,
        groupId: invite.group_id,
      });
    }

    const detail = await groupModel.getGroupDetail(invite.group_id, req.user.id);
    res.json({ message: 'Joined group', group: detail });
  } catch (error) {
    console.error('acceptInvite:', error);
    res.status(500).json({ error: 'Failed to accept invite' });
  }
};

export const rejectInvite = async (req, res) => {
  try {
    const inviteId = Number(req.params.inviteId);
    const ok = await groupModel.rejectGroupInvite(inviteId, req.user.id);
    if (!ok) {
      return res.status(404).json({ error: 'Invite not found' });
    }
    res.json({ message: 'Invite rejected' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to reject invite' });
  }
};

export const removeMember = async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const memberId = Number(req.params.userId);

    const isAdmin = await groupModel.isGroupAdmin(groupId, req.user.id);
    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin only' });
    }

    await groupModel.removeGroupMember(groupId, memberId);

    await notificationModel.createNotification({
      userId: memberId,
      type: 'member_removed',
      title: 'Removed from group',
      message: 'You were removed from a group',
      groupId,
    });

    res.json({ message: 'Member removed' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to remove member' });
  }
};

export const updateGroupHandler = async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const isAdmin = await groupModel.isGroupAdmin(groupId, req.user.id);
    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin only' });
    }

    const data = createGroupSchema.partial().parse(req.body);
    await groupModel.updateGroup(groupId, {
      name: data.name,
      description: data.description ?? '',
      category: data.category ?? 'Friends',
      group_image: data.group_image || null,
      currency: data.currency ?? 'INR',
    });

    const detail = await groupModel.getGroupDetail(groupId, req.user.id);
    res.json(detail);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: 'Failed to update group' });
  }
};

export const updateBudget = async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const { total_budget } = z.object({ total_budget: z.coerce.number().min(0) }).parse(req.body);

    const isAdmin = await groupModel.isGroupAdmin(groupId, req.user.id);
    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin only' });
    }

    await groupModel.updateGroupBudget(groupId, total_budget, req.user.id);
    const detail = await groupModel.getGroupDetail(groupId, req.user.id);
    res.json(detail);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: 'Failed to update budget' });
  }
};

export const deleteGroupHandler = async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const isAdmin = await groupModel.isGroupAdmin(groupId, req.user.id);
    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin only' });
    }
    await groupModel.deleteGroup(groupId);
    res.json({ message: 'Group deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete group' });
  }
};

export const fetchActivities = async (req, res) => {
  try {
    const [activities] = await db.query(
      `SELECT e.id, e.description AS title, e.amount, e.category,
        g.name AS group_name,
        CASE
          WHEN LOWER(e.category) IN ('restaurant', 'food', 'dining') THEN 'Utensils'
          WHEN LOWER(e.category) IN ('travel', 'transport') THEN 'Plane'
          ELSE 'Receipt'
        END AS icon_name,
        CASE
          WHEN TIMESTAMPDIFF(HOUR, e.date, NOW()) < 1 THEN 'Just now'
          WHEN TIMESTAMPDIFF(HOUR, e.date, NOW()) < 24 THEN CONCAT(TIMESTAMPDIFF(HOUR, e.date, NOW()), 'h ago')
          WHEN TIMESTAMPDIFF(DAY, e.date, NOW()) < 7 THEN CONCAT(TIMESTAMPDIFF(DAY, e.date, NOW()), 'd ago')
          ELSE DATE_FORMAT(e.date, '%b %d')
        END AS time_label
      FROM expenses e
      JOIN group_members gm ON gm.group_id = e.group_id AND gm.user_id = ?
      LEFT JOIN \`groups\` g ON e.group_id = g.id
      ORDER BY e.date DESC LIMIT 10`,
      [req.user.id]
    );
    res.json(activities);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch activities' });
  }
};
