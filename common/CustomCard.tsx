import React from 'react';
import {View, StyleSheet, TouchableOpacity} from 'react-native';
import {
  Card,
  Text,
  Chip,
  IconButton,
  Surface,
} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {theme} from '@utils/theme';
import {OpportunityCategory, OpportunityStatus} from '@types/index';

interface CustomCardProps {
  title: string;
  description: string;
  category?: OpportunityCategory | string;
  location?: string;
  date?: string;
  isUrgent?: boolean;
  participantCount?: number;
  maxParticipants?: number;
  distance?: number;
  tags?: string[];
  status?: OpportunityStatus | string;
  onPress?: () => void;
  showActions?: boolean;
  isFavorited?: boolean;
  onFavorite?: () => void;
  onShare?: () => void;
  style?: any;
}

const CustomCard: React.FC<CustomCardProps> = ({
  title,
  description,
  category,
  location,
  date,
  isUrgent = false,
  participantCount,
  maxParticipants,
  distance,
  tags = [],
  status,
  onPress,
  showActions = false,
  isFavorited = false,
  onFavorite,
  onShare,
  style,
}) => {
  const formatDate = (dateString?: string): string => {
    if (!dateString) return '';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return 'Today';
    } else if (diffDays === 1) {
      return 'Tomorrow';
    } else if (diffDays < 7) {
      return `In ${diffDays} days`;
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
    }
  };

  const getCategoryColor = (category?: string): string => {
    if (!category) return theme.colors.primary;
    
    switch (category.toLowerCase()) {
      case 'education':
        return '#4CAF50';
      case 'environment':
        return '#8BC34A';
      case 'health':
        return '#FF5722';
      case 'community_service':
      case 'community service':
        return '#2196F3';
      case 'disaster_relief':
      case 'disaster relief':
        return '#F44336';
      case 'elderly_care':
      case 'elder care':
        return '#9C27B0';
      case 'youth_mentoring':
      case 'youth mentoring':
        return '#FF9800';
      case 'food_assistance':
      case 'food assistance':
        return '#795548';
      default:
        return theme.colors.primary;
    }
  };

  const getStatusColor = (status?: string): string => {
    switch (status?.toLowerCase()) {
      case 'active':
        return theme.colors.success;
      case 'completed':
        return theme.colors.disabled;
      case 'cancelled':
        return theme.colors.error;
      case 'full':
        return theme.colors.warning;
      default:
        return theme.colors.text;
    }
  };

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
      <Card style={[styles.card, style]}>
        <Card.Content style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text variant="titleMedium" style={styles.title} numberOfLines={2}>
                {title}
              </Text>
              
              <View style={styles.metaContainer}>
                {category && (
                  <Chip
                    compact
                    style={[
                      styles.categoryChip,
                      {backgroundColor: getCategoryColor(category) + '20'}
                    ]}
                    textStyle={[
                      styles.categoryText,
                      {color: getCategoryColor(category)}
                    ]}>
                    {category.replace('_', ' ').toLowerCase()}
                  </Chip>
                )}
                
                {isUrgent && (
                  <Chip
                    compact
                    icon="alert"
                    style={styles.urgentChip}
                    textStyle={styles.urgentText}>
                    Urgent
                  </Chip>
                )}
                
                {status && (
                  <Chip
                    compact
                    style={[
                      styles.statusChip,
                      {backgroundColor: getStatusColor(status) + '20'}
                    ]}
                    textStyle={[
                      styles.statusText,
                      {color: getStatusColor(status)}
                    ]}>
                    {status}
                  </Chip>
                )}
              </View>
            </View>
            
            {showActions && (
              <View style={styles.actions}>
                <IconButton
                  icon={isFavorited ? 'heart' : 'heart-outline'}
                  iconColor={isFavorited ? theme.colors.error : theme.colors.text}
                  size={20}
                  onPress={onFavorite}
                />
                <IconButton
                  icon="share-variant"
                  iconColor={theme.colors.text}
                  size={20}
                  onPress={onShare}
                />
              </View>
            )}
          </View>

          {/* Description */}
          <Text variant="bodyMedium" style={styles.description} numberOfLines={3}>
            {description}
          </Text>

          {/* Details */}
          <View style={styles.details}>
            {location && (
              <View style={styles.detailItem}>
                <Icon name="map-marker" size={16} color={theme.colors.text} />
                <Text variant="bodySmall" style={styles.detailText}>
                  {location}
                  {distance && ` • ${distance.toFixed(1)} mi`}
                </Text>
              </View>
            )}
            
            {date && (
              <View style={styles.detailItem}>
                <Icon name="calendar" size={16} color={theme.colors.text} />
                <Text variant="bodySmall" style={styles.detailText}>
                  {formatDate(date)}
                </Text>
              </View>
            )}
            
            {participantCount !== undefined && maxParticipants !== undefined && (
              <View style={styles.detailItem}>
                <Icon name="account-group" size={16} color={theme.colors.text} />
                <Text variant="bodySmall" style={styles.detailText}>
                  {participantCount} / {maxParticipants} volunteers
                </Text>
              </View>
            )}
          </View>

          {/* Tags */}
          {tags.length > 0 && (
            <View style={styles.tagsContainer}>
              {tags.slice(0, 3).map((tag, index) => (
                <Chip
                  key={index}
                  compact
                  style={styles.tagChip}
                  textStyle={styles.tagText}>
                  {tag}
                </Chip>
              ))}
              {tags.length > 3 && (
                <Text variant="bodySmall" style={styles.moreTagsText}>
                  +{tags.length - 3} more
                </Text>
              )}
            </View>
          )}
        </Card.Content>
      </Card>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    marginHorizontal: theme.spacing.md,
    marginVertical: theme.spacing.xs,
    borderRadius: theme.roundness,
    ...theme.shadows.small,
  },
  content: {
    padding: theme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.sm,
  },
  headerLeft: {
    flex: 1,
    marginRight: theme.spacing.sm,
  },
  title: {
    color: theme.colors.text,
    fontWeight: 'bold',
    marginBottom: theme.spacing.xs,
  },
  metaContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  categoryChip: {
    marginRight: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  urgentChip: {
    backgroundColor: theme.colors.error + '20',
    marginRight: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
  },
  urgentText: {
    color: theme.colors.error,
    fontSize: 12,
    fontWeight: '600',
  },
  statusChip: {
    marginRight: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  actions: {
    flexDirection: 'row',
  },
  description: {
    color: theme.colors.text,
    opacity: 0.8,
    lineHeight: 20,
    marginBottom: theme.spacing.md,
  },
  details: {
    marginBottom: theme.spacing.sm,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  detailText: {
    marginLeft: theme.spacing.xs,
    color: theme.colors.text,
    opacity: 0.7,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  tagChip: {
    backgroundColor: theme.colors.primary + '10',
    marginRight: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
  },
  tagText: {
    color: theme.colors.primary,
    fontSize: 11,
  },
  moreTagsText: {
    color: theme.colors.text,
    opacity: 0.6,
    marginLeft: theme.spacing.xs,
  },
});

export default CustomCard;