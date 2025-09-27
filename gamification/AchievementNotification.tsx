import React, {useEffect, useState} from 'react';
import {
  View,
  StyleSheet,
  Modal,
  Dimensions,
  Animated,
} from 'react-native';
import {Surface, Text, Button, Card} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import LottieView from 'lottie-react-native';

import {theme} from '@utils/theme';
import {Badge, BadgeRarity} from '@types/index';

interface AchievementNotificationProps {
  visible: boolean;
  badge: Badge | null;
  onClose: () => void;
  showConfetti?: boolean;
}

const {width: screenWidth, height: screenHeight} = Dimensions.get('window');

const AchievementNotification: React.FC<AchievementNotificationProps> = ({
  visible,
  badge,
  onClose,
  showConfetti = true,
}) => {
  const [scaleAnim] = useState(new Animated.Value(0));
  const [rotateAnim] = useState(new Animated.Value(0));
  const [pulseAnim] = useState(new Animated.Value(1));

  useEffect(() => {
    if (visible && badge) {
      // Start animations
      Animated.sequence([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start();

      // Pulse animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      scaleAnim.setValue(0);
      rotateAnim.setValue(0);
      pulseAnim.setValue(1);
    }
  }, [visible, badge]);

  const getBadgeColor = (rarity: BadgeRarity): string => {
    switch (rarity) {
      case BadgeRarity.COMMON: return '#9E9E9E';
      case BadgeRarity.UNCOMMON: return '#4CAF50';
      case BadgeRarity.RARE: return '#2196F3';
      case BadgeRarity.EPIC: return '#9C27B0';
      case BadgeRarity.LEGENDARY: return '#FF9800';
      default: return '#9E9E9E';
    }
  };

  const getAnimationPath = (rarity: BadgeRarity): string => {
    // In a real app, you'd have different celebration animations
    // For now, we'll use the same path for all rarities
    return 'animations/celebration.json';
  };

  const getRarityMessage = (rarity: BadgeRarity): string => {
    switch (rarity) {
      case BadgeRarity.COMMON: return 'Great job!';
      case BadgeRarity.UNCOMMON: return 'Nice work!';
      case BadgeRarity.RARE: return 'Amazing achievement!';
      case BadgeRarity.EPIC: return 'Incredible accomplishment!';
      case BadgeRarity.LEGENDARY: return 'LEGENDARY ACHIEVEMENT!';
      default: return 'Congratulations!';
    }
  };

  if (!visible || !badge) return null;

  const badgeColor = getBadgeColor(badge.rarity);
  const rarityMessage = getRarityMessage(badge.rarity);

  const scaleInterpolate = scaleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const rotateInterpolate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      
      <View style={styles.overlay}>
        {/* Confetti Animation */}
        {showConfetti && (
          <LottieView
            source={require('../../assets/animations/confetti.json')}
            autoPlay
            loop={false}
            style={styles.confetti}
          />
        )}

        {/* Achievement Card */}
        <Animated.View
          style={[
            styles.achievementContainer,
            {
              transform: [
                {scale: scaleInterpolate},
                {scale: pulseAnim},
              ],
            },
          ]}>
          
          <Card style={[styles.achievementCard, {borderColor: badgeColor}]}>
            <Card.Content style={styles.cardContent}>
              
              {/* Header */}
              <View style={styles.header}>
                <Text variant="headlineSmall" style={styles.congratsText}>
                  🎉 Achievement Unlocked! 🎉
                </Text>
                <Text variant="titleMedium" style={[styles.rarityText, {color: badgeColor}]}>
                  {rarityMessage}
                </Text>
              </View>

              {/* Badge Icon */}
              <Animated.View
                style={[
                  styles.badgeContainer,
                  {
                    backgroundColor: badgeColor + '20',
                    transform: [{rotate: rotateInterpolate}],
                  },
                ]}>
                <Icon
                  name={badge.icon}
                  size={80}
                  color={badgeColor}
                />
              </Animated.View>

              {/* Badge Info */}
              <View style={styles.badgeInfo}>
                <Text variant="headlineSmall" style={styles.badgeName}>
                  {badge.name}
                </Text>
                <Text variant="bodyLarge" style={styles.badgeDescription}>
                  {badge.description}
                </Text>
                
                <View style={[styles.rarityChip, {backgroundColor: badgeColor + '20'}]}>
                  <Text style={[styles.rarityChipText, {color: badgeColor}]}>
                    {badge.rarity.toUpperCase()}
                  </Text>
                </View>
              </View>

              {/* Impact Points */}
              <View style={styles.pointsSection}>
                <Icon name="lightning-bolt" size={24} color={theme.colors.primary} />
                <Text variant="titleMedium" style={styles.pointsText}>
                  +{getBadgePoints(badge.rarity)} Impact Points
                </Text>
              </View>

              {/* Close Button */}
              <Button
                mode="contained"
                onPress={onClose}
                style={[styles.closeButton, {backgroundColor: badgeColor}]}
                labelStyle={styles.closeButtonText}>
                Awesome!
              </Button>

            </Card.Content>
          </Card>
        </Animated.View>

        {/* Sparkle Effects */}
        <View style={styles.sparkleContainer}>
          {[...Array(8)].map((_, index) => (
            <Animated.View
              key={index}
              style={[
                styles.sparkle,
                {
                  top: Math.random() * screenHeight,
                  left: Math.random() * screenWidth,
                  transform: [
                    {
                      rotate: rotateInterpolate,
                    },
                    {
                      scale: pulseAnim,
                    },
                  ],
                },
              ]}>
              <Icon
                name="star-four-points"
                size={20}
                color={badgeColor}
              />
            </Animated.View>
          ))}
        </View>
      </View>
    </Modal>
  );
};

// Helper function to get badge points (should match gamificationSlice)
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

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  confetti: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: screenWidth,
    height: screenHeight,
  },
  achievementContainer: {
    maxWidth: screenWidth * 0.9,
    width: '100%',
  },
  achievementCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.roundness * 3,
    borderWidth: 3,
    ...theme.shadows.large,
  },
  cardContent: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xl,
    paddingHorizontal: theme.spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  congratsText: {
    color: theme.colors.text,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
  },
  rarityText: {
    fontWeight: 'bold',
    textAlign: 'center',
  },
  badgeContainer: {
    width: 150,
    height: 150,
    borderRadius: 75,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
    ...theme.shadows.medium,
  },
  badgeInfo: {
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  badgeName: {
    color: theme.colors.text,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
  },
  badgeDescription: {
    color: theme.colors.text,
    textAlign: 'center',
    opacity: 0.8,
    marginBottom: theme.spacing.md,
    lineHeight: 24,
  },
  rarityChip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.roundness * 2,
  },
  rarityChipText: {
    fontWeight: 'bold',
    fontSize: 12,
  },
  pointsSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.primary + '10',
    borderRadius: theme.roundness * 2,
  },
  pointsText: {
    color: theme.colors.primary,
    fontWeight: 'bold',
    marginLeft: theme.spacing.sm,
  },
  closeButton: {
    paddingHorizontal: theme.spacing.xl,
    borderRadius: theme.roundness * 3,
  },
  closeButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  sparkleContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none',
  },
  sparkle: {
    position: 'absolute',
    opacity: 0.7,
  },
});

export default AchievementNotification;