import {createSlice, createAsyncThunk, PayloadAction} from '@reduxjs/toolkit';
import {Badge, UserAchievement, UserStats, BadgeType, BadgeRarity} from '@types/index';
import firestore from '@react-native-firebase/firestore';
import {COLLECTIONS} from '@services/firebase/config';

interface GamificationState {
  badges: Badge[];
  userStats: UserStats | null;
  userAchievements: UserAchievement[];
  availableBadges: Badge[];
  leaderboard: Array<{
    userId: string;
    userName: string;
    level: number;
    impactPoints: number;
    totalHours: number;
  }>;
  loading: boolean;
  statsLoading: boolean;
  achievementsLoading: boolean;
  error: string | null;
}

const initialState: GamificationState = {
  badges: [],
  userStats: null,
  userAchievements: [],
  availableBadges: [],
  leaderboard: [],
  loading: false,
  statsLoading: false,
  achievementsLoading: false,
  error: null,
};

// Define default badges
const DEFAULT_BADGES: Badge[] = [
  // Volunteer Hours Badges
  {
    id: 'first_volunteer',
    name: 'First Step',
    description: 'Complete your first volunteer opportunity',
    icon: 'hand-heart',
    criteria: {type: BadgeType.OPPORTUNITIES_COMPLETED, threshold: 1},
    rarity: BadgeRarity.COMMON,
  },
  {
    id: 'helping_hand',
    name: 'Helping Hand',
    description: 'Volunteer for 5 hours',
    icon: 'hand-helping',
    criteria: {type: BadgeType.HOURS_VOLUNTEERED, threshold: 5},
    rarity: BadgeRarity.COMMON,
  },
  {
    id: 'dedicated_volunteer',
    name: 'Dedicated Volunteer',
    description: 'Volunteer for 25 hours',
    icon: 'medal',
    criteria: {type: BadgeType.HOURS_VOLUNTEERED, threshold: 25},
    rarity: BadgeRarity.UNCOMMON,
  },
  {
    id: 'community_champion',
    name: 'Community Champion',
    description: 'Volunteer for 100 hours',
    icon: 'trophy',
    criteria: {type: BadgeType.HOURS_VOLUNTEERED, threshold: 100},
    rarity: BadgeRarity.RARE,
  },
  {
    id: 'volunteer_legend',
    name: 'Volunteer Legend',
    description: 'Volunteer for 500 hours',
    icon: 'crown',
    criteria: {type: BadgeType.HOURS_VOLUNTEERED, threshold: 500},
    rarity: BadgeRarity.LEGENDARY,
  },

  // Opportunity Completion Badges
  {
    id: 'opportunity_rookie',
    name: 'Opportunity Rookie',
    description: 'Complete 5 volunteer opportunities',
    icon: 'star',
    criteria: {type: BadgeType.OPPORTUNITIES_COMPLETED, threshold: 5},
    rarity: BadgeRarity.COMMON,
  },
  {
    id: 'opportunity_veteran',
    name: 'Opportunity Veteran',
    description: 'Complete 25 volunteer opportunities',
    icon: 'star-circle',
    criteria: {type: BadgeType.OPPORTUNITIES_COMPLETED, threshold: 25},
    rarity: BadgeRarity.UNCOMMON,
  },
  {
    id: 'opportunity_master',
    name: 'Opportunity Master',
    description: 'Complete 100 volunteer opportunities',
    icon: 'diamond-stone',
    criteria: {type: BadgeType.OPPORTUNITIES_COMPLETED, threshold: 100},
    rarity: BadgeRarity.EPIC,
  },

  // Event Participation Badges
  {
    id: 'event_attendee',
    name: 'Event Attendee',
    description: 'Attend your first community event',
    icon: 'calendar-check',
    criteria: {type: BadgeType.EVENTS_ATTENDED, threshold: 1},
    rarity: BadgeRarity.COMMON,
  },
  {
    id: 'social_butterfly',
    name: 'Social Butterfly',
    description: 'Attend 10 community events',
    icon: 'account-group',
    criteria: {type: BadgeType.EVENTS_ATTENDED, threshold: 10},
    rarity: BadgeRarity.UNCOMMON,
  },
  {
    id: 'community_connector',
    name: 'Community Connector',
    description: 'Attend 50 community events',
    icon: 'connection',
    criteria: {type: BadgeType.EVENTS_ATTENDED, threshold: 50},
    rarity: BadgeRarity.RARE,
  },

  // Resource Sharing Badges
  {
    id: 'first_share',
    name: 'First Share',
    description: 'Share your first resource',
    icon: 'share',
    criteria: {type: BadgeType.RESOURCES_SHARED, threshold: 1},
    rarity: BadgeRarity.COMMON,
  },
  {
    id: 'generous_giver',
    name: 'Generous Giver',
    description: 'Share 10 resources',
    icon: 'gift',
    criteria: {type: BadgeType.RESOURCES_SHARED, threshold: 10},
    rarity: BadgeRarity.UNCOMMON,
  },
  {
    id: 'resource_hero',
    name: 'Resource Hero',
    description: 'Share 50 resources',
    icon: 'treasure-chest',
    criteria: {type: BadgeType.RESOURCES_SHARED, threshold: 50},
    rarity: BadgeRarity.RARE,
  },

  // Streak Badges
  {
    id: 'consistent_contributor',
    name: 'Consistent Contributor',
    description: 'Maintain a 7-day activity streak',
    icon: 'fire',
    criteria: {type: BadgeType.DAYS_STREAK, threshold: 7},
    rarity: BadgeRarity.UNCOMMON,
  },
  {
    id: 'streak_master',
    name: 'Streak Master',
    description: 'Maintain a 30-day activity streak',
    icon: 'lightning-bolt',
    criteria: {type: BadgeType.DAYS_STREAK, threshold: 30},
    rarity: BadgeRarity.EPIC,
  },

  // Rating Badges
  {
    id: 'highly_rated',
    name: 'Highly Rated',
    description: 'Achieve a 4.5+ average rating',
    icon: 'star-face',
    criteria: {type: BadgeType.RATING_ACHIEVEMENT, threshold: 4.5},
    rarity: BadgeRarity.RARE,
  },
  {
    id: 'perfect_rating',
    name: 'Perfect Rating',
    description: 'Achieve a perfect 5.0 rating',
    icon: 'star-box',
    criteria: {type: BadgeType.RATING_ACHIEVEMENT, threshold: 5.0},
    rarity: BadgeRarity.LEGENDARY,
  },
];

// Async thunks
export const initializeGamification = createAsyncThunk(
  'gamification/initializeGamification',
  async () => {
    // Check if badges already exist
    const badgesSnapshot = await firestore()
      .collection(COLLECTIONS.BADGES)
      .get();

    if (badgesSnapshot.empty) {
      // Initialize default badges
      const batch = firestore().batch();
      DEFAULT_BADGES.forEach(badge => {
        const docRef = firestore().collection(COLLECTIONS.BADGES).doc(badge.id);
        batch.set(docRef, badge);
      });
      await batch.commit();
    }

    // Fetch all badges
    const updatedSnapshot = await firestore()
      .collection(COLLECTIONS.BADGES)
      .get();

    return updatedSnapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
    })) as Badge[];
  }
);

export const fetchUserStats = createAsyncThunk(
  'gamification/fetchUserStats',
  async (userId: string) => {
    const doc = await firestore()
      .collection(COLLECTIONS.USER_STATS)
      .doc(userId)
      .get();

    if (doc.exists) {
      return doc.data() as UserStats;
    }

    // Create initial stats if they don't exist
    const initialStats: UserStats = {
      userId,
      totalHoursVolunteered: 0,
      opportunitiesCompleted: 0,
      eventsAttended: 0,
      resourcesShared: 0,
      currentStreak: 0,
      longestStreak: 0,
      impactPoints: 0,
      level: 1,
    };

    await firestore()
      .collection(COLLECTIONS.USER_STATS)
      .doc(userId)
      .set(initialStats);

    return initialStats;
  }
);

export const fetchUserAchievements = createAsyncThunk(
  'gamification/fetchUserAchievements',
  async (userId: string) => {
    const snapshot = await firestore()
      .collection(COLLECTIONS.USER_ACHIEVEMENTS)
      .where('userId', '==', userId)
      .orderBy('earnedAt', 'desc')
      .get();

    return snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
    })) as UserAchievement[];
  }
);

export const updateUserStats = createAsyncThunk(
  'gamification/updateUserStats',
  async ({userId, updates}: {userId: string; updates: Partial<UserStats>}) => {
    await firestore()
      .collection(COLLECTIONS.USER_STATS)
      .doc(userId)
      .update(updates);

    return {userId, updates};
  }
);

export const checkAndAwardBadges = createAsyncThunk(
  'gamification/checkAndAwardBadges',
  async (userId: string, {getState}) => {
    const state = getState() as any;
    const userStats = state.gamification.userStats;
    const availableBadges = state.gamification.availableBadges;
    const userAchievements = state.gamification.userAchievements;

    if (!userStats) return [];

    const earnedBadgeIds = userAchievements.map((achievement: UserAchievement) => achievement.badgeId);
    const newAchievements: UserAchievement[] = [];

    // Check each badge criteria
    for (const badge of availableBadges) {
      if (earnedBadgeIds.includes(badge.id)) continue;

      let isEarned = false;

      switch (badge.criteria.type) {
        case BadgeType.HOURS_VOLUNTEERED:
          isEarned = userStats.totalHoursVolunteered >= badge.criteria.threshold;
          break;
        case BadgeType.OPPORTUNITIES_COMPLETED:
          isEarned = userStats.opportunitiesCompleted >= badge.criteria.threshold;
          break;
        case BadgeType.EVENTS_ATTENDED:
          isEarned = userStats.eventsAttended >= badge.criteria.threshold;
          break;
        case BadgeType.RESOURCES_SHARED:
          isEarned = userStats.resourcesShared >= badge.criteria.threshold;
          break;
        case BadgeType.DAYS_STREAK:
          isEarned = userStats.currentStreak >= badge.criteria.threshold;
          break;
        case BadgeType.RATING_ACHIEVEMENT:
          // This would need to be calculated from user ratings
          // For now, we'll skip this type
          break;
      }

      if (isEarned) {
        const achievement: UserAchievement = {
          userId,
          badgeId: badge.id,
          earnedAt: new Date(),
        };

        // Save to Firebase
        await firestore()
          .collection(COLLECTIONS.USER_ACHIEVEMENTS)
          .add(achievement);

        newAchievements.push(achievement);

        // Award impact points based on badge rarity
        const pointsAwarded = getBadgePoints(badge.rarity);
        await firestore()
          .collection(COLLECTIONS.USER_STATS)
          .doc(userId)
          .update({
            impactPoints: firestore.FieldValue.increment(pointsAwarded),
          });
      }
    }

    return newAchievements;
  }
);

export const fetchLeaderboard = createAsyncThunk(
  'gamification/fetchLeaderboard',
  async (limit: number = 50) => {
    const snapshot = await firestore()
      .collection(COLLECTIONS.USER_STATS)
      .orderBy('impactPoints', 'desc')
      .limit(limit)
      .get();

    const leaderboardData = [];
    for (const doc of snapshot.docs) {
      const stats = doc.data() as UserStats;
      
      // Get user name (simplified - in real app, you'd have a users collection)
      const userDoc = await firestore()
        .collection(COLLECTIONS.USERS)
        .doc(stats.userId)
        .get();
      
      const userData = userDoc.data();
      
      leaderboardData.push({
        userId: stats.userId,
        userName: userData?.displayName || userData?.email || 'Anonymous',
        level: stats.level,
        impactPoints: stats.impactPoints,
        totalHours: stats.totalHoursVolunteered,
      });
    }

    return leaderboardData;
  }
);

export const recordActivity = createAsyncThunk(
  'gamification/recordActivity',
  async ({
    userId,
    activityType,
    value = 1,
    hours = 0,
  }: {
    userId: string;
    activityType: 'opportunity_completed' | 'event_attended' | 'resource_shared';
    value?: number;
    hours?: number;
  }) => {
    const updates: Partial<UserStats> = {};

    switch (activityType) {
      case 'opportunity_completed':
        updates.opportunitiesCompleted = firestore.FieldValue.increment(value);
        if (hours > 0) {
          updates.totalHoursVolunteered = firestore.FieldValue.increment(hours);
        }
        break;
      case 'event_attended':
        updates.eventsAttended = firestore.FieldValue.increment(value);
        break;
      case 'resource_shared':
        updates.resourcesShared = firestore.FieldValue.increment(value);
        break;
    }

    // Award base impact points for activity
    const basePoints = getActivityPoints(activityType);
    updates.impactPoints = firestore.FieldValue.increment(basePoints);

    await firestore()
      .collection(COLLECTIONS.USER_STATS)
      .doc(userId)
      .update(updates);

    return {userId, activityType, value, hours};
  }
);

// Helper functions
const getBadgePoints = (rarity: BadgeRarity): number => {
  switch (rarity) {
    case BadgeRarity.COMMON: return 10;
    case BadgeRarity.UNCOMMON: return 25;
    case BadgeRarity.RARE: return 50;
    case BadgeRarity.EPIC: return 100;
    case BadgeRarity.LEGENDARY: return 200;
    default: return 10;
  }
};

const getActivityPoints = (activityType: string): number => {
  switch (activityType) {
    case 'opportunity_completed': return 5;
    case 'event_attended': return 3;
    case 'resource_shared': return 2;
    default: return 1;
  }
};

const gamificationSlice = createSlice({
  name: 'gamification',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    updateStreak: (state, action: PayloadAction<{currentStreak: number; longestStreak: number}>) => {
      if (state.userStats) {
        state.userStats.currentStreak = action.payload.currentStreak;
        state.userStats.longestStreak = Math.max(
          state.userStats.longestStreak,
          action.payload.longestStreak
        );
      }
    },
    updateLevel: (state) => {
      if (state.userStats) {
        // Calculate level based on impact points (every 100 points = 1 level)
        const newLevel = Math.floor(state.userStats.impactPoints / 100) + 1;
        state.userStats.level = newLevel;
      }
    },
  },
  extraReducers: (builder) => {
    // Initialize gamification
    builder
      .addCase(initializeGamification.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(initializeGamification.fulfilled, (state, action) => {
        state.loading = false;
        state.availableBadges = action.payload;
        state.error = null;
      })
      .addCase(initializeGamification.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to initialize gamification';
      });

    // Fetch user stats
    builder
      .addCase(fetchUserStats.pending, (state) => {
        state.statsLoading = true;
        state.error = null;
      })
      .addCase(fetchUserStats.fulfilled, (state, action) => {
        state.statsLoading = false;
        state.userStats = action.payload;
        state.error = null;
      })
      .addCase(fetchUserStats.rejected, (state, action) => {
        state.statsLoading = false;
        state.error = action.error.message || 'Failed to fetch user stats';
      });

    // Fetch user achievements
    builder
      .addCase(fetchUserAchievements.pending, (state) => {
        state.achievementsLoading = true;
        state.error = null;
      })
      .addCase(fetchUserAchievements.fulfilled, (state, action) => {
        state.achievementsLoading = false;
        state.userAchievements = action.payload;
        state.error = null;
      })
      .addCase(fetchUserAchievements.rejected, (state, action) => {
        state.achievementsLoading = false;
        state.error = action.error.message || 'Failed to fetch achievements';
      });

    // Update user stats
    builder
      .addCase(updateUserStats.fulfilled, (state, action) => {
        if (state.userStats) {
          state.userStats = {
            ...state.userStats,
            ...action.payload.updates,
          };
        }
      });

    // Check and award badges
    builder
      .addCase(checkAndAwardBadges.fulfilled, (state, action) => {
        state.userAchievements = [...state.userAchievements, ...action.payload];
      });

    // Fetch leaderboard
    builder
      .addCase(fetchLeaderboard.fulfilled, (state, action) => {
        state.leaderboard = action.payload;
      });

    // Record activity
    builder
      .addCase(recordActivity.fulfilled, (state, action) => {
        // The stats will be updated via fetchUserStats after this
      });
  },
});

export const {clearError, updateStreak, updateLevel} = gamificationSlice.actions;

export default gamificationSlice.reducer;