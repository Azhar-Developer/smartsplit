import { z } from 'zod';
import { findUserByFriendId } from '../models/userModel.js';
import {
  areFriends,
  getPendingRequestBetween,
  getRequestById,
  createFriendRequest,
  updateRequestStatus,
  addFriendshipPair,
  removeFriendshipPair,
  listFriends,
  listIncomingRequests,
  listOutgoingRequests,
} from '../models/friendModel.js';

const friendIdSchema = z
  .string()
  .trim()
  .min(5, 'Friend ID is too short')
  .max(20, 'Friend ID is too long')
  .regex(/^[A-Za-z0-9]+$/, 'Friend ID must be alphanumeric');

const sendRequestSchema = z.object({
  unique_friend_id: friendIdSchema,
});

export const searchUserByFriendId = async (req, res) => {
  try {
    const parsed = friendIdSchema.safeParse(req.query.q || req.query.unique_friend_id);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.errors[0].message });
    }

    const user = await findUserByFriendId(parsed.data);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.id === req.user.id) {
      return res.status(400).json({ error: 'You cannot add yourself as a friend' });
    }

    const alreadyFriends = await areFriends(req.user.id, user.id);
    const pending = await getPendingRequestBetween(req.user.id, user.id);

    res.json({
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        unique_friend_id: user.unique_friend_id,
        profile_image: user.profile_image || user.profile_picture,
      },
      already_friends: alreadyFriends,
      request_pending: Boolean(pending),
      request_id: pending?.id || null,
    });
  } catch (error) {
    console.error('searchUserByFriendId:', error);
    res.status(500).json({ error: 'Failed to search user' });
  }
};

export const sendFriendRequest = async (req, res) => {
  try {
    const parsed = sendRequestSchema.parse(req.body);
    const target = await findUserByFriendId(parsed.unique_friend_id);

    if (!target) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (target.id === req.user.id) {
      return res.status(400).json({ error: 'You cannot send a request to yourself' });
    }

    if (await areFriends(req.user.id, target.id)) {
      return res.status(400).json({ error: 'You are already friends with this user' });
    }

    const existing = await getPendingRequestBetween(req.user.id, target.id);
    if (existing) {
      if (existing.sender_id === req.user.id) {
        return res.status(400).json({ error: 'Friend request already sent' });
      }
      return res.status(400).json({ error: 'This user already sent you a request. Accept it instead.' });
    }

    const requestId = await createFriendRequest(req.user.id, target.id);
    res.status(201).json({ message: 'Friend request sent', request_id: requestId });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    if (error.code === 'REQUEST_EXISTS' || error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Friend request already exists' });
    }
    console.error('sendFriendRequest:', error);
    res.status(500).json({ error: 'Failed to send friend request' });
  }
};

export const acceptFriendRequest = async (req, res) => {
  try {
    const requestId = Number(req.params.id);
    if (!requestId) {
      return res.status(400).json({ error: 'Invalid request id' });
    }

    const request = await getRequestById(requestId);
    if (!request || request.status !== 'pending') {
      return res.status(404).json({ error: 'Friend request not found' });
    }

    if (request.receiver_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to accept this request' });
    }

    await updateRequestStatus(requestId, 'accepted');
    await addFriendshipPair(request.sender_id, request.receiver_id);

    res.json({ message: 'Friend request accepted' });
  } catch (error) {
    console.error('acceptFriendRequest:', error);
    res.status(500).json({ error: 'Failed to accept friend request' });
  }
};

export const rejectFriendRequest = async (req, res) => {
  try {
    const requestId = Number(req.params.id);
    if (!requestId) {
      return res.status(400).json({ error: 'Invalid request id' });
    }

    const request = await getRequestById(requestId);
    if (!request || request.status !== 'pending') {
      return res.status(404).json({ error: 'Friend request not found' });
    }

    if (request.receiver_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to reject this request' });
    }

    await updateRequestStatus(requestId, 'rejected');
    res.json({ message: 'Friend request rejected' });
  } catch (error) {
    console.error('rejectFriendRequest:', error);
    res.status(500).json({ error: 'Failed to reject friend request' });
  }
};

export const getFriendsList = async (req, res) => {
  try {
    const friends = await listFriends(req.user.id);
    res.json(friends);
  } catch (error) {
    console.error('getFriendsList:', error);
    res.status(500).json({ error: 'Failed to fetch friends' });
  }
};

export const getPendingRequests = async (req, res) => {
  try {
    const incoming = await listIncomingRequests(req.user.id);
    const outgoing = await listOutgoingRequests(req.user.id);
    res.json({ incoming, outgoing });
  } catch (error) {
    console.error('getPendingRequests:', error);
    res.status(500).json({ error: 'Failed to fetch friend requests' });
  }
};

export const removeFriend = async (req, res) => {
  try {
    const friendUserId = Number(req.params.friendId);
    if (!friendUserId) {
      return res.status(400).json({ error: 'Invalid friend id' });
    }

    if (friendUserId === req.user.id) {
      return res.status(400).json({ error: 'Invalid operation' });
    }

    const isFriend = await areFriends(req.user.id, friendUserId);
    if (!isFriend) {
      return res.status(404).json({ error: 'Friend not found' });
    }

    await removeFriendshipPair(req.user.id, friendUserId);
    res.json({ message: 'Friend removed' });
  } catch (error) {
    console.error('removeFriend:', error);
    res.status(500).json({ error: 'Failed to remove friend' });
  }
};
