import {createSlice, createAsyncThunk, PayloadAction} from '@reduxjs/toolkit';
import {
  UserFriend,
  FriendRequest,
  UserGroup,
  GroupCategory,
  AchievementShare,
  AchievementComment,
  SocialPost,
  UserActivity,
  SocialSettings,
} from '@types/index';
import SocialService from '@services/social/SocialService';

interface SocialState {
  // Friends
  friends: UserFriend[];
  friendRequests: {
    sent: FriendRequest[];
    received: FriendRequest[];
  };
  friendsLoading: boolean;
  
  // Groups
  userGroups: UserGroup[];
  discoveredGroups: UserGroup[];
  groupsLoading: boolean;
  
  // Achievement Shares
  achievementShares: AchievementShare[];
  achievementSharesLoading: boolean;
  
  // Social Posts
  socialPosts: SocialPost[];
  postsLoading: boolean;
  
  // User Activities
  userActivities: UserActivity[];
  friendsActivities: UserActivity[];
  activitiesLoading: boolean;
  
  // Social Settings
  socialSettings: SocialSettings | null;
  settingsLoading: boolean;
  
  // General
  loading: boolean;
  error: string | null;
}

const initialState: SocialState = {
  friends: [],
  friendRequests: {
    sent: [],
    received: [],
  },
  friendsLoading: false,
  userGroups: [],
  discoveredGroups: [],
  groupsLoading: false,
  achievementShares: [],
  achievementSharesLoading: false,
  socialPosts: [],
  postsLoading: false,
  userActivities: [],
  friendsActivities: [],
  activitiesLoading: false,
  socialSettings: null,
  settingsLoading: false,
  loading: false,
  error: null,
};

// Friend-related async thunks
export const sendFriendRequest = createAsyncThunk(
  'social/sendFriendRequest',
  async ({
    senderId,
    recipientId,
    message,
  }: {
    senderId: string;
    recipientId: string;
    message?: string;
  }) => {
    return await SocialService.sendFriendRequest(senderId, recipientId, message);
  }
);

export const respondToFriendRequest = createAsyncThunk(
  'social/respondToFriendRequest',
  async ({
    requestId,
    response,
  }: {
    requestId: string;
    response: 'accept' | 'decline';
  }) => {
    await SocialService.respondToFriendRequest(requestId, response);
    return {requestId, response};
  }
);

export const fetchUserFriends = createAsyncThunk(
  'social/fetchUserFriends',
  async (userId: string) => {
    return await SocialService.getUserFriends(userId);
  }
);

export const fetchFriendRequests = createAsyncThunk(
  'social/fetchFriendRequests',
  async ({userId, type}: {userId: string; type: 'sent' | 'received'}) => {
    return {
      type,
      requests: await SocialService.getFriendRequests(userId, type),
    };
  }
);

export const removeFriend = createAsyncThunk(
  'social/removeFriend',
  async ({userId, friendId}: {userId: string; friendId: string}) => {
    await SocialService.removeFriend(userId, friendId);
    return friendId;
  }
);

// Group-related async thunks
export const createGroup = createAsyncThunk(
  'social/createGroup',
  async (groupData: Parameters<typeof SocialService.createGroup>[0]) => {
    return await SocialService.createGroup(groupData);
  }
);

export const fetchUserGroups = createAsyncThunk(
  'social/fetchUserGroups',
  async (userId: string) => {
    return await SocialService.getUserGroups(userId);
  }
);

export const searchGroups = createAsyncThunk(
  'social/searchGroups',
  async ({
    query,
    category,
    location,
  }: {
    query?: string;
    category?: GroupCategory;
    location?: string;
  }) => {
    return await SocialService.searchGroups(query, category, location);
  }
);

export const joinGroup = createAsyncThunk(
  'social/joinGroup',
  async ({groupId, userId}: {groupId: string; userId: string}) => {
    await SocialService.joinGroup(groupId, userId);
    return groupId;
  }
);

// Achievement sharing async thunks
export const shareAchievement = createAsyncThunk(
  'social/shareAchievement',
  async ({
    userId,
    badgeId,
    message,
  }: {
    userId: string;
    badgeId: string;
    message?: string;
  }) => {
    return await SocialService.shareAchievement(userId, badgeId, message);
  }
);

export const fetchAchievementShares = createAsyncThunk(
  'social/fetchAchievementShares',
  async (userId?: string) => {
    return await SocialService.getAchievementShares(userId);
  }
);

export const likeAchievementShare = createAsyncThunk(
  'social/likeAchievementShare',
  async ({shareId, userId}: {shareId: string; userId: string}) => {
    await SocialService.likeAchievementShare(shareId, userId);
    return {shareId, userId};
  }
);

export const unlikeAchievementShare = createAsyncThunk(
  'social/unlikeAchievementShare',
  async ({shareId, userId}: {shareId: string; userId: string}) => {
    await SocialService.unlikeAchievementShare(shareId, userId);
    return {shareId, userId};
  }
);

export const commentOnAchievementShare = createAsyncThunk(
  'social/commentOnAchievementShare',
  async ({
    shareId,
    userId,
    content,
  }: {
    shareId: string;
    userId: string;
    content: string;
  }) => {
    const comment = await SocialService.commentOnAchievementShare(shareId, userId, content);
    return {shareId, comment};
  }
);

// Activity async thunks
export const fetchUserActivities = createAsyncThunk(
  'social/fetchUserActivities',
  async (userId: string) => {
    return await SocialService.getUserActivities(userId);
  }
);

export const fetchFriendsActivities = createAsyncThunk(
  'social/fetchFriendsActivities',
  async (userId: string) => {
    return await SocialService.getFriendsActivities(userId);
  }
);

// Social settings async thunks
export const fetchSocialSettings = createAsyncThunk(
  'social/fetchSocialSettings',
  async (userId: string) => {
    return await SocialService.getSocialSettings(userId);
  }
);

export const updateSocialSettings = createAsyncThunk(
  'social/updateSocialSettings',
  async (settings: SocialSettings) => {
    await SocialService.updateSocialSettings(settings);
    return settings;
  }
);

const socialSlice = createSlice({
  name: 'social',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearFriends: (state) => {
      state.friends = [];
      state.friendRequests = {sent: [], received: []};
    },
    clearGroups: (state) => {
      state.userGroups = [];
      state.discoveredGroups = [];
    },
    clearAchievementShares: (state) => {
      state.achievementShares = [];
    },
    clearActivities: (state) => {
      state.userActivities = [];
      state.friendsActivities = [];
    },
    updateLocalAchievementShare: (
      state,
      action: PayloadAction<{shareId: string; updates: Partial<AchievementShare>}>
    ) => {
      const {shareId, updates} = action.payload;
      const shareIndex = state.achievementShares.findIndex(share => share.id === shareId);
      if (shareIndex !== -1) {
        state.achievementShares[shareIndex] = {
          ...state.achievementShares[shareIndex],
          ...updates,
        };
      }
    },
  },
  extraReducers: (builder) => {
    // Send friend request
    builder
      .addCase(sendFriendRequest.pending, (state) => {
        state.friendsLoading = true;
        state.error = null;
      })
      .addCase(sendFriendRequest.fulfilled, (state, action) => {
        state.friendsLoading = false;
        state.friendRequests.sent.unshift(action.payload);
        state.error = null;
      })
      .addCase(sendFriendRequest.rejected, (state, action) => {
        state.friendsLoading = false;
        state.error = action.error.message || 'Failed to send friend request';
      });

    // Respond to friend request
    builder
      .addCase(respondToFriendRequest.fulfilled, (state, action) => {
        const {requestId, response} = action.payload;
        state.friendRequests.received = state.friendRequests.received.filter(
          req => req.id !== requestId
        );
        if (response === 'accept') {
          // The friendship will be loaded by fetchUserFriends
        }
      });

    // Fetch user friends
    builder
      .addCase(fetchUserFriends.pending, (state) => {
        state.friendsLoading = true;
        state.error = null;
      })
      .addCase(fetchUserFriends.fulfilled, (state, action) => {
        state.friendsLoading = false;
        state.friends = action.payload;
        state.error = null;
      })
      .addCase(fetchUserFriends.rejected, (state, action) => {
        state.friendsLoading = false;
        state.error = action.error.message || 'Failed to fetch friends';
      });

    // Fetch friend requests
    builder
      .addCase(fetchFriendRequests.fulfilled, (state, action) => {
        const {type, requests} = action.payload;
        state.friendRequests[type] = requests;
      });

    // Remove friend
    builder
      .addCase(removeFriend.fulfilled, (state, action) => {
        const friendId = action.payload;
        state.friends = state.friends.filter(friend => friend.friendId !== friendId);
      });

    // Create group
    builder
      .addCase(createGroup.pending, (state) => {
        state.groupsLoading = true;
        state.error = null;
      })
      .addCase(createGroup.fulfilled, (state, action) => {
        state.groupsLoading = false;
        state.userGroups.unshift(action.payload);
        state.error = null;
      })
      .addCase(createGroup.rejected, (state, action) => {
        state.groupsLoading = false;
        state.error = action.error.message || 'Failed to create group';
      });

    // Fetch user groups
    builder
      .addCase(fetchUserGroups.pending, (state) => {
        state.groupsLoading = true;
        state.error = null;
      })
      .addCase(fetchUserGroups.fulfilled, (state, action) => {
        state.groupsLoading = false;
        state.userGroups = action.payload;
        state.error = null;
      })
      .addCase(fetchUserGroups.rejected, (state, action) => {
        state.groupsLoading = false;
        state.error = action.error.message || 'Failed to fetch user groups';
      });

    // Search groups
    builder
      .addCase(searchGroups.pending, (state) => {
        state.groupsLoading = true;
        state.error = null;
      })
      .addCase(searchGroups.fulfilled, (state, action) => {
        state.groupsLoading = false;
        state.discoveredGroups = action.payload;
        state.error = null;
      })
      .addCase(searchGroups.rejected, (state, action) => {
        state.groupsLoading = false;
        state.error = action.error.message || 'Failed to search groups';
      });

    // Join group
    builder
      .addCase(joinGroup.fulfilled, (state, action) => {
        const groupId = action.payload;
        // Move group from discovered to user groups if it exists
        const groupIndex = state.discoveredGroups.findIndex(group => group.id === groupId);
        if (groupIndex !== -1) {
          const group = state.discoveredGroups[groupIndex];
          state.userGroups.unshift(group);
          state.discoveredGroups.splice(groupIndex, 1);
        }
      });

    // Share achievement
    builder
      .addCase(shareAchievement.pending, (state) => {
        state.achievementSharesLoading = true;
        state.error = null;
      })
      .addCase(shareAchievement.fulfilled, (state, action) => {
        state.achievementSharesLoading = false;
        state.achievementShares.unshift(action.payload);
        state.error = null;
      })
      .addCase(shareAchievement.rejected, (state, action) => {
        state.achievementSharesLoading = false;
        state.error = action.error.message || 'Failed to share achievement';
      });

    // Fetch achievement shares
    builder
      .addCase(fetchAchievementShares.pending, (state) => {
        state.achievementSharesLoading = true;
        state.error = null;
      })
      .addCase(fetchAchievementShares.fulfilled, (state, action) => {
        state.achievementSharesLoading = false;
        state.achievementShares = action.payload;
        state.error = null;
      })
      .addCase(fetchAchievementShares.rejected, (state, action) => {
        state.achievementSharesLoading = false;
        state.error = action.error.message || 'Failed to fetch achievement shares';
      });

    // Like achievement share
    builder
      .addCase(likeAchievementShare.fulfilled, (state, action) => {
        const {shareId, userId} = action.payload;
        const shareIndex = state.achievementShares.findIndex(share => share.id === shareId);
        if (shareIndex !== -1) {
          if (!state.achievementShares[shareIndex].likes.includes(userId)) {
            state.achievementShares[shareIndex].likes.push(userId);
          }
        }
      });

    // Unlike achievement share
    builder
      .addCase(unlikeAchievementShare.fulfilled, (state, action) => {
        const {shareId, userId} = action.payload;
        const shareIndex = state.achievementShares.findIndex(share => share.id === shareId);
        if (shareIndex !== -1) {
          state.achievementShares[shareIndex].likes = state.achievementShares[shareIndex].likes.filter(
            id => id !== userId
          );
        }
      });

    // Comment on achievement share
    builder
      .addCase(commentOnAchievementShare.fulfilled, (state, action) => {
        const {shareId, comment} = action.payload;
        const shareIndex = state.achievementShares.findIndex(share => share.id === shareId);
        if (shareIndex !== -1) {
          state.achievementShares[shareIndex].comments.push(comment);
        }
      });

    // Fetch user activities
    builder
      .addCase(fetchUserActivities.pending, (state) => {
        state.activitiesLoading = true;
        state.error = null;
      })
      .addCase(fetchUserActivities.fulfilled, (state, action) => {
        state.activitiesLoading = false;
        state.userActivities = action.payload;
        state.error = null;
      })
      .addCase(fetchUserActivities.rejected, (state, action) => {
        state.activitiesLoading = false;
        state.error = action.error.message || 'Failed to fetch user activities';
      });

    // Fetch friends activities
    builder
      .addCase(fetchFriendsActivities.fulfilled, (state, action) => {
        state.friendsActivities = action.payload;
      });

    // Fetch social settings
    builder
      .addCase(fetchSocialSettings.pending, (state) => {
        state.settingsLoading = true;
        state.error = null;
      })
      .addCase(fetchSocialSettings.fulfilled, (state, action) => {
        state.settingsLoading = false;
        state.socialSettings = action.payload;
        state.error = null;
      })
      .addCase(fetchSocialSettings.rejected, (state, action) => {
        state.settingsLoading = false;
        state.error = action.error.message || 'Failed to fetch social settings';
      });

    // Update social settings
    builder
      .addCase(updateSocialSettings.fulfilled, (state, action) => {
        state.socialSettings = action.payload;
      });
  },
});

export const {
  clearError,
  clearFriends,
  clearGroups,
  clearAchievementShares,
  clearActivities,
  updateLocalAchievementShare,
} = socialSlice.actions;

export default socialSlice.reducer;