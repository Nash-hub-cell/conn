import React from 'react';
import {View, StyleSheet, TouchableOpacity} from 'react-native';
import {Surface, Text, ProgressBar, Chip} from 'react-native-paper';
import {useSelector} from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {RootState} from '@store/index';
import {theme} from '@utils/theme';
import {Badge, BadgeType, BadgeRarity} from '@types/index';

interface ProgressTrackerProps {
  onPress?: () => void;
  showLevel?: boolean;
  showNextBadge?: boolean;
  compact?: boolean;
}

const ProgressTracker: React.FC<ProgressTrackerProps> = ({
  onPress,
  showLevel = true,
  showNextBadge = true,
  compact = false,
}) => {
  const {userStats, availableBadges, userAchievements} = useSelector(
    (state: RootState) => state.gamification
  );

  if (!userStats) return null;

  const earnedBadgeIds = userAchievements.map(achievement => achievement.badgeId);
  const nextBadge = getNextBadge();
  const levelProgress = (userStats.impactPoints % 100) / 100;

  function getNextBadge(): Badge | null {
    // Find the next unearned badge with the lowest threshold
    const unearnedBadges = availableBadges.filter(badge => !earnedBadgeIds.includes(badge.id));
    
    // Sort by threshold to find the closest achievable badge
    const sortedBadges = unearnedBadges.sort((a, b) => {
      const progressA = calculateBadgeProgress(a);
      const progressB = calculateBadgeProgress(b);
      
      // Prioritize badges that are closer to completion
      if (progressA > 0 && progressB === 0) return -1;
      if (progressB > 0 && progressA === 0) return 1;
      
      return b.criteria.threshold - a.criteria.threshold;
    });

    return sortedBadges[0] || null;
  }

  function calculateBadgeProgress(badge: Badge): number {
    let current = 0;
    switch (badge.criteria.type) {
      case BadgeType.HOURS_VOLUNTEERED:
        current = userStats.totalHoursVolunteered;
        break;
      case BadgeType.OPPORTUNITIES_COMPLETED:
        current = userStats.opportunitiesCompleted;
        break;
      case BadgeType.EVENTS_ATTENDED:
        current = userStats.eventsAttended;
        break;
      case BadgeType.RESOURCES_SHARED:
        current = userStats.resourcesShared;
        break;
      case BadgeType.DAYS_STREAK:
        current = userStats.currentStreak;
        break;
    }
    return Math.min(current / badge.criteria.threshold, 1);
  }

  function getBadgeColor(rarity: BadgeRarity): string {
    switch (rarity) {
      case BadgeRarity.COMMON: return '#9E9E9E';
      case BadgeRarity.UNCOMMON: return '#4CAF50';
      case BadgeRarity.RARE: return '#2196F3';
      case BadgeRarity.EPIC: return '#9C27B0';
      case BadgeRarity.LEGENDARY: return '#FF9800';
      default: return '#9E9E9E';
    }
  }

  function getProgressText(badge: Badge): string {
    const progress = calculateBadgeProgress(badge);
    const current = Math.floor(progress * badge.criteria.threshold);
    return `${current}/${badge.criteria.threshold}`;
  }

  const renderCompactView = () => (
    <TouchableOpacity onPress={onPress} style={styles.compactContainer}>
      <Surface style={styles.compactSurface}>
        <View style={styles.compactContent}>
          <View style={styles.levelSection}>
            <Icon name="star" size={20} color={theme.colors.primary} />
            <Text variant="bodyMedium" style={styles.levelText}>
              Level {userStats.level}
            </Text>
          </View>
          
          <View style={styles.pointsSection}>
            <Text variant="bodyLarge" style={styles.pointsText}>
              {userStats.impactPoints}
            </Text>
            <Text variant="bodySmall" style={styles.pointsLabel}>
              points
            </Text>
          </View>
        </View>
      </Surface>
    </TouchableOpacity>
  );

  const renderFullView = () => (
    <TouchableOpacity onPress={onPress} style={styles.container}>
      <Surface style={styles.surface}>
        <View style={styles.content}>
          
          {/* Level Section */}
          {showLevel && (
            <View style={styles.levelContainer}>
              <View style={styles.levelHeader}>
                <View style={styles.levelInfo}>
                  <Icon name="star" size={24} color={theme.colors.primary} />
                  <Text variant="titleMedium" style={styles.levelTitle}>
                    Level {userStats.level}
                  </Text>
                </View>
                
                <View style={styles.pointsContainer}>
                  <Text variant="bodyLarge" style={styles.pointsValue}>
                    {userStats.impactPoints}
                  </Text>
                  <Text variant="bodySmall" style={styles.pointsUnit}>
                    points
                  </Text>
                </View>
              </View>

              <View style={styles.progressContainer}>
                <ProgressBar
                  progress={levelProgress}
                  color={theme.colors.primary}
                  style={styles.levelProgress}
                />
                <Text variant="bodySmall" style={styles.progressText}>
                  {userStats.impactPoints % 100}/100 to next level
                </Text>
              </View>
            </View>
          )}

          {/* Next Badge Section */}
          {showNextBadge && nextBadge && (
            <View style={styles.badgeContainer}>
              <View style={styles.badgeHeader}>
                <Text variant="titleMedium" style={styles.badgeTitle}>
                  Next Achievement
                </Text>
                <Chip
                  style={[
                    styles.rarityChip,
                    {backgroundColor: getBadgeColor(nextBadge.rarity) + '20'}
                  ]}
                  textStyle={{color: getBadgeColor(nextBadge.rarity), fontSize: 10}}>
                  {nextBadge.rarity.toUpperCase()}
                </Chip>
              </View>

              <View style={styles.badgeContent}>
                <View style={[
                  styles.badgeIcon,
                  {backgroundColor: getBadgeColor(nextBadge.rarity) + '20'}
                ]}>
                  <Icon
                    name={nextBadge.icon}
                    size={28}
                    color={getBadgeColor(nextBadge.rarity)}
                  />
                </View>

                <View style={styles.badgeInfo}>
                  <Text variant="bodyMedium" style={styles.badgeName}>
                    {nextBadge.name}
                  </Text>
                  <Text variant="bodySmall" style={styles.badgeDescription}>
                    {nextBadge.description}
                  </Text>
                  
                  <View style={styles.badgeProgressContainer}>
                    <ProgressBar
                      progress={calculateBadgeProgress(nextBadge)}
                      color={getBadgeColor(nextBadge.rarity)}
                      style={styles.badgeProgress}
                    />
                    <Text variant="bodySmall" style={styles.badgeProgressText}>
                      {getProgressText(nextBadge)}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* Quick Stats */}
          <View style={styles.quickStats}>
            <View style={styles.quickStat}>
              <Icon name="clock" size={16} color={theme.colors.primary} />
              <Text variant="bodySmall" style={styles.quickStatText}>
                {userStats.totalHoursVolunteered}h
              </Text>
            </View>
            
            <View style={styles.quickStat}>
              <Icon name="hand-heart" size={16} color={theme.colors.primary} />
              <Text variant="bodySmall" style={styles.quickStatText}>
                {userStats.opportunitiesCompleted}
              </Text>
            </View>
            
            <View style={styles.quickStat}>
              <Icon name="fire" size={16} color="#FF5722" />
              <Text variant="bodySmall" style={styles.quickStatText}>
                {userStats.currentStreak}
              </Text>
            </View>
          </View>

        </View>
      </Surface>
    </TouchableOpacity>
  );

  return compact ? renderCompactView() : renderFullView();
};

const styles = StyleSheet.create({
  container: {
    marginVertical: theme.spacing.sm,
  },
  surface: {
    padding: theme.spacing.md,
    borderRadius: theme.roundness * 2,
    ...theme.shadows.small,
  },
  content: {
    gap: theme.spacing.md,
  },
  compactContainer: {
    // Compact styles
  },
  compactSurface: {
    padding: theme.spacing.sm,
    borderRadius: theme.roundness,
    ...theme.shadows.small,
  },
  compactContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  levelSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  levelText: {
    color: theme.colors.text,
    fontWeight: '600',
  },
  pointsSection: {
    alignItems: 'flex-end',
  },
  pointsText: {
    color: theme.colors.primary,
    fontWeight: 'bold',
  },
  pointsLabel: {
    color: theme.colors.text,
    opacity: 0.6,
  },
  levelContainer: {
    gap: theme.spacing.sm,
  },
  levelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  levelInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  levelTitle: {
    color: theme.colors.text,
    fontWeight: 'bold',
  },
  pointsContainer: {
    alignItems: 'flex-end',
  },
  pointsValue: {
    color: theme.colors.primary,
    fontWeight: 'bold',
  },
  pointsUnit: {
    color: theme.colors.text,
    opacity: 0.6,
  },
  progressContainer: {
    gap: theme.spacing.xs,
  },
  levelProgress: {
    height: 6,
    borderRadius: 3,
  },
  progressText: {
    color: theme.colors.text,
    opacity: 0.7,
    textAlign: 'center',
  },
  badgeContainer: {
    gap: theme.spacing.sm,
  },
  badgeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badgeTitle: {
    color: theme.colors.text,
    fontWeight: 'bold',
  },
  rarityChip: {
    height: 24,
  },
  badgeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  badgeIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeInfo: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  badgeName: {
    color: theme.colors.text,
    fontWeight: '600',
  },
  badgeDescription: {
    color: theme.colors.text,
    opacity: 0.7,
  },
  badgeProgressContainer: {
    gap: theme.spacing.xs,
  },
  badgeProgress: {
    height: 4,
    borderRadius: 2,
  },
  badgeProgressText: {
    color: theme.colors.text,
    opacity: 0.6,
    fontSize: 11,
  },
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.disabled + '30',
  },
  quickStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  quickStatText: {
    color: theme.colors.text,
    fontWeight: '500',
  },
});

export default ProgressTracker;