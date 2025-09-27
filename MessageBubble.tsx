import React from 'react';
import {View, StyleSheet, TouchableOpacity, Image} from 'react-native';
import {Text, Card, Avatar} from 'react-native-paper';
import {format, isToday, isYesterday} from 'date-fns';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {theme} from '@utils/theme';
import {ChatMessage, MessageType} from '@types/index';

interface MessageBubbleProps {
  message: ChatMessage;
  isMyMessage: boolean;
  showAvatar?: boolean;
  showSenderName?: boolean;
  onImagePress?: (imageUrl: string) => void;
  onMessagePress?: (message: ChatMessage) => void;
  onMessageLongPress?: (message: ChatMessage) => void;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isMyMessage,
  showAvatar = false,
  showSenderName = false,
  onImagePress,
  onMessagePress,
  onMessageLongPress,
}) => {
  const formatMessageTime = (timestamp: Date): string => {
    const date = new Date(timestamp);
    
    if (isToday(date)) {
      return format(date, 'h:mm a');
    } else if (isYesterday(date)) {
      return `Yesterday ${format(date, 'h:mm a')}`;
    } else {
      return format(date, 'MMM d, h:mm a');
    }
  };

  const renderMessageContent = () => {
    switch (message.type) {
      case MessageType.TEXT:
        return (
          <Text variant="bodyMedium" style={[
            styles.messageText,
            {color: isMyMessage ? '#fff' : theme.colors.text}
          ]}>
            {message.content}
          </Text>
        );

      case MessageType.IMAGE:
        return (
          <TouchableOpacity
            onPress={() => onImagePress?.(message.content)}
            style={styles.imageContainer}>
            <Image
              source={{uri: message.content}}
              style={styles.messageImage}
              resizeMode="cover"
            />
          </TouchableOpacity>
        );

      case MessageType.LOCATION:
        try {
          const locationData = JSON.parse(message.content);
          return (
            <View style={styles.locationContainer}>
              <Icon
                name="map-marker"
                size={20}
                color={isMyMessage ? '#fff' : theme.colors.primary}
              />
              <View style={styles.locationTextContainer}>
                <Text variant="bodyMedium" style={[
                  styles.locationTitle,
                  {color: isMyMessage ? '#fff' : theme.colors.text}
                ]}>
                  📍 Location
                </Text>
                <Text variant="bodySmall" style={[
                  styles.locationAddress,
                  {color: isMyMessage ? '#fff' : theme.colors.text, opacity: 0.8}
                ]}>
                  {locationData.address || 'Shared location'}
                </Text>
              </View>
            </View>
          );
        } catch {
          return (
            <Text variant="bodyMedium" style={[
              styles.messageText,
              {color: isMyMessage ? '#fff' : theme.colors.text}
            ]}>
              📍 Location
            </Text>
          );
        }

      case MessageType.SYSTEM:
        return (
          <Text variant="bodySmall" style={[
            styles.systemMessageText,
            {color: theme.colors.text, opacity: 0.7}
          ]}>
            {message.content}
          </Text>
        );

      default:
        return (
          <Text variant="bodyMedium" style={[
            styles.messageText,
            {color: isMyMessage ? '#fff' : theme.colors.text}
          ]}>
            {message.content}
          </Text>
        );
    }
  };

  if (message.type === MessageType.SYSTEM) {
    return (
      <View style={styles.systemMessageContainer}>
        <View style={styles.systemMessageBubble}>
          {renderMessageContent()}
        </View>
      </View>
    );
  }

  return (
    <View style={[
      styles.messageContainer,
      isMyMessage ? styles.myMessageContainer : styles.otherMessageContainer
    ]}>
      {!isMyMessage && showAvatar && (
        <Avatar.Icon
          size={32}
          icon="account"
          style={styles.messageAvatar}
        />
      )}
      
      <TouchableOpacity
        style={[
          styles.messageBubble,
          isMyMessage ? styles.myMessageBubble : styles.otherMessageBubble,
          !isMyMessage && !showAvatar && styles.messageWithoutAvatar
        ]}
        onPress={() => onMessagePress?.(message)}
        onLongPress={() => onMessageLongPress?.(message)}
        activeOpacity={0.7}>
        
        <View style={styles.messageContent}>
          {!isMyMessage && showSenderName && (
            <Text variant="bodySmall" style={styles.senderName}>
              {message.senderName}
            </Text>
          )}
          
          {renderMessageContent()}
          
          <View style={styles.messageFooter}>
            <Text variant="bodySmall" style={[
              styles.messageTime,
              {color: isMyMessage ? '#fff' : theme.colors.text, opacity: 0.7}
            ]}>
              {formatMessageTime(message.timestamp)}
            </Text>
            
            {isMyMessage && (
              <Icon
                name={message.isRead ? 'check-all' : 'check'}
                size={14}
                color="#fff"
                style={styles.readIndicator}
              />
            )}
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  messageContainer: {
    flexDirection: 'row',
    marginVertical: theme.spacing.xs,
    alignItems: 'flex-end',
  },
  myMessageContainer: {
    justifyContent: 'flex-end',
  },
  otherMessageContainer: {
    justifyContent: 'flex-start',
  },
  messageAvatar: {
    backgroundColor: theme.colors.primary + '20',
    marginRight: theme.spacing.sm,
  },
  messageBubble: {
    maxWidth: '75%',
    minWidth: 60,
    borderRadius: theme.roundness * 2,
    ...theme.shadows.small,
  },
  myMessageBubble: {
    backgroundColor: theme.colors.primary,
  },
  otherMessageBubble: {
    backgroundColor: theme.colors.surface,
  },
  messageWithoutAvatar: {
    marginLeft: 44, // Avatar size + margin
  },
  messageContent: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
  },
  senderName: {
    color: theme.colors.primary,
    fontWeight: '600',
    marginBottom: theme.spacing.xs,
  },
  messageText: {
    lineHeight: 20,
    marginBottom: theme.spacing.xs,
  },
  imageContainer: {
    marginBottom: theme.spacing.xs,
  },
  messageImage: {
    width: 200,
    height: 150,
    borderRadius: theme.roundness,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  locationTextContainer: {
    marginLeft: theme.spacing.sm,
    flex: 1,
  },
  locationTitle: {
    fontWeight: '600',
  },
  locationAddress: {
    marginTop: theme.spacing.xs,
  },
  systemMessageContainer: {
    alignItems: 'center',
    marginVertical: theme.spacing.md,
  },
  systemMessageBubble: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.roundness,
    maxWidth: '80%',
  },
  systemMessageText: {
    textAlign: 'center',
    fontStyle: 'italic',
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  messageTime: {
    fontSize: 11,
  },
  readIndicator: {
    marginLeft: theme.spacing.xs,
  },
});

export default MessageBubble;