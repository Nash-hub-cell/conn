import SocialService from '@services/social/SocialService';
import { 
  UserFriend, 
  UserGroup, 
  AchievementShare, 
  FriendRequest,
  GroupCategory,
  SocialPostType,
} from '@types/index';
import { mockApiResponse, mockApiError } from '../../utils/testUtils';

// Mock Firebase
const mockFirestore = {
  collection: jest.fn(() => ({
    doc: jest.fn(() => ({
      set: jest.fn(),
      get: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    })),
    add: jest.fn(),
    where: jest.fn(() => ({
      get: jest.fn(),
      orderBy: jest.fn(() => ({
        get: jest.fn(),
      })),
    })),
    orderBy: jest.fn(() => ({
      get: jest.fn(),
      limit: jest.fn(() => ({
        get: jest.fn(),
      })),
    })),
  })),
  batch: jest.fn(() => ({
    set: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    commit: jest.fn(),
  })),
};

jest.mock('@react-native-firebase/firestore', () => () => mockFirestore);

describe('SocialService', () => {
  let socialService: SocialService;

  beforeEach(() => {
    socialService = SocialService.getInstance();
    jest.clearAllMocks();
  });

  describe('Friend Management', () => {
    describe('sendFriendRequest', () => {
      it('should send friend request successfully', async () => {
        const requestData = {
          senderId: 'user-123',
          recipientId: 'user-456',
          message: 'Hello, let\'s be friends!',
        };

        mockFirestore.collection().add.mockResolvedValue({
          id: 'request-123',
        });

        const result = await socialService.sendFriendRequest(requestData);

        expect(mockFirestore.collection).toHaveBeenCalledWith('friendRequests');
        expect(mockFirestore.collection().add).toHaveBeenCalledWith(
          expect.objectContaining({
            senderId: requestData.senderId,
            recipientId: requestData.recipientId,
            message: requestData.message,
            status: 'pending',
          })
        );
        expect(result.requestId).toBe('request-123');
      });

      it('should throw error when sending request to self', async () => {
        const requestData = {
          senderId: 'user-123',
          recipientId: 'user-123',
          message: 'Hello',
        };

        await expect(socialService.sendFriendRequest(requestData)).rejects.toThrow(
          'Cannot send friend request to yourself'
        );
      });

      it('should handle duplicate friend request', async () => {
        const error = new Error('Friend request already exists');
        mockFirestore.collection().add.mockRejectedValue(error);

        const requestData = {
          senderId: 'user-123',
          recipientId: 'user-456',
          message: 'Hello',
        };

        await expect(socialService.sendFriendRequest(requestData)).rejects.toThrow(
          'Friend request already exists'
        );
      });
    });

    describe('respondToFriendRequest', () => {
      it('should accept friend request successfully', async () => {
        const requestId = 'request-123';
        const response = 'accept';

        const mockRequest = {
          exists: true,
          data: () => ({
            senderId: 'user-456',
            recipientId: 'user-123',
            status: 'pending',
          }),
        };

        mockFirestore.collection().doc().get.mockResolvedValue(mockRequest);
        mockFirestore.collection().doc().update.mockResolvedValue({});
        mockFirestore.batch().commit.mockResolvedValue({});

        const result = await socialService.respondToFriendRequest(requestId, response);

        expect(mockFirestore.collection().doc().update).toHaveBeenCalledWith({
          status: 'accepted',
          respondedAt: expect.any(Date),
        });
        expect(result.success).toBe(true);
      });

      it('should decline friend request successfully', async () => {
        const requestId = 'request-123';
        const response = 'decline';

        const mockRequest = {
          exists: true,
          data: () => ({
            senderId: 'user-456',
            recipientId: 'user-123',
            status: 'pending',
          }),
        };

        mockFirestore.collection().doc().get.mockResolvedValue(mockRequest);
        mockFirestore.collection().doc().update.mockResolvedValue({});

        const result = await socialService.respondToFriendRequest(requestId, response);

        expect(mockFirestore.collection().doc().update).toHaveBeenCalledWith({
          status: 'declined',
          respondedAt: expect.any(Date),
        });
        expect(result.success).toBe(true);
      });

      it('should throw error for non-existent request', async () => {
        const requestId = 'non-existent';
        const response = 'accept';

        mockFirestore.collection().doc().get.mockResolvedValue({
          exists: false,
        });

        await expect(
          socialService.respondToFriendRequest(requestId, response)
        ).rejects.toThrow('Friend request not found');
      });
    });

    describe('removeFriend', () => {
      it('should remove friend successfully', async () => {
        const userId = 'user-123';
        const friendId = 'user-456';

        mockFirestore.batch().commit.mockResolvedValue({});

        const result = await socialService.removeFriend(userId, friendId);

        expect(mockFirestore.batch().delete).toHaveBeenCalledTimes(2);
        expect(result.success).toBe(true);
      });

      it('should handle errors during friend removal', async () => {
        const userId = 'user-123';
        const friendId = 'user-456';

        const error = new Error('Failed to remove friend');
        mockFirestore.batch().commit.mockRejectedValue(error);

        await expect(socialService.removeFriend(userId, friendId)).rejects.toThrow(
          'Failed to remove friend'
        );
      });
    });

    describe('getUserFriends', () => {
      it('should fetch user friends successfully', async () => {
        const userId = 'user-123';

        const mockFriends = {
          docs: [
            {
              id: 'friend-1',
              data: () => ({
                friendId: 'user-456',
                friendName: 'Friend One',
                friendPhotoURL: 'https://example.com/photo1.jpg',
                connectedAt: new Date(),
              }),
            },
            {
              id: 'friend-2',
              data: () => ({
                friendId: 'user-789',
                friendName: 'Friend Two',
                friendPhotoURL: 'https://example.com/photo2.jpg',
                connectedAt: new Date(),
              }),
            },
          ],
        };

        mockFirestore.collection().where().get.mockResolvedValue(mockFriends);

        const result = await socialService.getUserFriends(userId);

        expect(result.friends).toHaveLength(2);
        expect(result.friends[0].friendName).toBe('Friend One');
        expect(result.friends[1].friendName).toBe('Friend Two');
      });

      it('should handle empty friends list', async () => {
        const userId = 'user-123';

        mockFirestore.collection().where().get.mockResolvedValue({
          docs: [],
        });

        const result = await socialService.getUserFriends(userId);

        expect(result.friends).toHaveLength(0);
      });
    });
  });

  describe('Group Management', () => {
    describe('createGroup', () => {
      it('should create group successfully', async () => {
        const groupData = {
          name: 'Test Group',
          description: 'A test group',
          category: GroupCategory.VOLUNTEERING,
          createdBy: 'user-123',
          tags: ['test', 'group'],
          isPrivate: false,
        };

        mockFirestore.collection().add.mockResolvedValue({
          id: 'group-123',
        });

        const result = await socialService.createGroup(groupData);

        expect(mockFirestore.collection).toHaveBeenCalledWith('groups');
        expect(mockFirestore.collection().add).toHaveBeenCalledWith(
          expect.objectContaining({
            name: groupData.name,
            description: groupData.description,
            category: groupData.category,
            createdBy: groupData.createdBy,
          })
        );
        expect(result.groupId).toBe('group-123');
      });

      it('should handle group creation errors', async () => {
        const groupData = {
          name: 'Test Group',
          description: 'A test group',
          category: GroupCategory.VOLUNTEERING,
          createdBy: 'user-123',
          tags: ['test'],
          isPrivate: false,
        };

        const error = new Error('Failed to create group');
        mockFirestore.collection().add.mockRejectedValue(error);

        await expect(socialService.createGroup(groupData)).rejects.toThrow(
          'Failed to create group'
        );
      });
    });

    describe('joinGroup', () => {
      it('should join group successfully', async () => {
        const groupId = 'group-123';
        const userId = 'user-456';

        const mockGroup = {
          exists: true,
          data: () => ({
            name: 'Test Group',
            members: [],
            isPrivate: false,
          }),
        };

        mockFirestore.collection().doc().get.mockResolvedValue(mockGroup);
        mockFirestore.collection().doc().update.mockResolvedValue({});

        const result = await socialService.joinGroup(groupId, userId);

        expect(mockFirestore.collection().doc().update).toHaveBeenCalledWith({
          members: expect.arrayContaining([
            expect.objectContaining({
              userId,
              joinedAt: expect.any(Date),
              isActive: true,
            }),
          ]),
        });
        expect(result.success).toBe(true);
      });

      it('should throw error for non-existent group', async () => {
        const groupId = 'non-existent';
        const userId = 'user-456';

        mockFirestore.collection().doc().get.mockResolvedValue({
          exists: false,
        });

        await expect(socialService.joinGroup(groupId, userId)).rejects.toThrow(
          'Group not found'
        );
      });

      it('should prevent duplicate group membership', async () => {
        const groupId = 'group-123';
        const userId = 'user-456';

        const mockGroup = {
          exists: true,
          data: () => ({
            name: 'Test Group',
            members: [
              {
                userId: 'user-456',
                joinedAt: new Date(),
                isActive: true,
              },
            ],
            isPrivate: false,
          }),
        };

        mockFirestore.collection().doc().get.mockResolvedValue(mockGroup);

        await expect(socialService.joinGroup(groupId, userId)).rejects.toThrow(
          'Already a member of this group'
        );
      });
    });

    describe('searchGroups', () => {
      it('should search groups by query', async () => {
        const searchParams = {
          query: 'volunteer',
          category: GroupCategory.VOLUNTEERING,
        };

        const mockGroups = {
          docs: [
            {
              id: 'group-1',
              data: () => ({
                name: 'Volunteer Group One',
                description: 'First volunteer group',
                category: GroupCategory.VOLUNTEERING,
                members: [],
                tags: ['volunteer'],
              }),
            },
          ],
        };

        mockFirestore.collection().where().get.mockResolvedValue(mockGroups);

        const result = await socialService.searchGroups(searchParams);

        expect(result.groups).toHaveLength(1);
        expect(result.groups[0].name).toBe('Volunteer Group One');
      });

      it('should return empty results for no matches', async () => {
        const searchParams = {
          query: 'nonexistent',
        };

        mockFirestore.collection().where().get.mockResolvedValue({
          docs: [],
        });

        const result = await socialService.searchGroups(searchParams);

        expect(result.groups).toHaveLength(0);
      });
    });
  });

  describe('Achievement Sharing', () => {
    describe('shareAchievement', () => {
      it('should share achievement successfully', async () => {
        const shareData = {
          userId: 'user-123',
          achievementType: 'badge_earned' as SocialPostType,
          achievementData: {
            badgeId: 'badge-123',
            badgeName: 'Volunteer Hero',
          },
          message: 'Just earned my first badge!',
        };

        mockFirestore.collection().add.mockResolvedValue({
          id: 'share-123',
        });

        const result = await socialService.shareAchievement(shareData);

        expect(mockFirestore.collection).toHaveBeenCalledWith('achievementShares');
        expect(mockFirestore.collection().add).toHaveBeenCalledWith(
          expect.objectContaining({
            userId: shareData.userId,
            type: shareData.achievementType,
            content: shareData.achievementData,
            message: shareData.message,
          })
        );
        expect(result.shareId).toBe('share-123');
      });

      it('should handle achievement sharing errors', async () => {
        const shareData = {
          userId: 'user-123',
          achievementType: 'badge_earned' as SocialPostType,
          achievementData: {
            badgeId: 'badge-123',
            badgeName: 'Volunteer Hero',
          },
          message: 'Just earned my first badge!',
        };

        const error = new Error('Failed to share achievement');
        mockFirestore.collection().add.mockRejectedValue(error);

        await expect(socialService.shareAchievement(shareData)).rejects.toThrow(
          'Failed to share achievement'
        );
      });
    });

    describe('likeAchievementShare', () => {
      it('should like achievement share successfully', async () => {
        const shareId = 'share-123';
        const userId = 'user-456';

        const mockShare = {
          exists: true,
          data: () => ({
            likes: [],
            likeCount: 0,
          }),
        };

        mockFirestore.collection().doc().get.mockResolvedValue(mockShare);
        mockFirestore.collection().doc().update.mockResolvedValue({});

        const result = await socialService.likeAchievementShare(shareId, userId);

        expect(mockFirestore.collection().doc().update).toHaveBeenCalledWith({
          likes: [userId],
          likeCount: 1,
        });
        expect(result.success).toBe(true);
      });

      it('should prevent duplicate likes', async () => {
        const shareId = 'share-123';
        const userId = 'user-456';

        const mockShare = {
          exists: true,
          data: () => ({
            likes: ['user-456'],
            likeCount: 1,
          }),
        };

        mockFirestore.collection().doc().get.mockResolvedValue(mockShare);

        await expect(
          socialService.likeAchievementShare(shareId, userId)
        ).rejects.toThrow('Already liked this share');
      });
    });
  });
});