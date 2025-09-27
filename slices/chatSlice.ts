import {createSlice, createAsyncThunk, PayloadAction} from '@reduxjs/toolkit';
import {ChatRoom, ChatMessage, MessageType, ChatRoomType} from '@types/index';
import firestore from '@react-native-firebase/firestore';
import {COLLECTIONS} from '@services/firebase/config';

interface ChatState {
  chatRooms: ChatRoom[];
  currentChatMessages: ChatMessage[];
  selectedChatRoom: ChatRoom | null;
  loading: boolean;
  messagesLoading: boolean;
  sendingMessage: boolean;
  error: string | null;
  unreadCounts: {[chatRoomId: string]: number};
  totalUnreadCount: number;
}

const initialState: ChatState = {
  chatRooms: [],
  currentChatMessages: [],
  selectedChatRoom: null,
  loading: false,
  messagesLoading: false,
  sendingMessage: false,
  error: null,
  unreadCounts: {},
  totalUnreadCount: 0,
};

// Async thunks
export const fetchChatRooms = createAsyncThunk(
  'chat/fetchChatRooms',
  async (userId: string) => {
    const snapshot = await firestore()
      .collection(COLLECTIONS.CHATS)
      .where('participants', 'array-contains', userId)
      .orderBy('updatedAt', 'desc')
      .get();

    return snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
    })) as ChatRoom[];
  }
);

export const fetchMessages = createAsyncThunk(
  'chat/fetchMessages',
  async ({chatRoomId, limit = 50}: {chatRoomId: string; limit?: number}) => {
    const snapshot = await firestore()
      .collection(COLLECTIONS.MESSAGES)
      .where('chatRoomId', '==', chatRoomId)
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .get();

    const messages = snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
    })) as ChatMessage[];

    return messages.reverse(); // Show oldest first
  }
);

export const createChatRoom = createAsyncThunk(
  'chat/createChatRoom',
  async ({
    participants,
    type,
    name,
    targetId,
  }: {
    participants: string[];
    type: ChatRoomType;
    name: string;
    targetId?: string; // for opportunity/event chats
  }) => {
    // Check if chat room already exists for direct messages
    if (type === ChatRoomType.DIRECT && participants.length === 2) {
      const existingSnapshot = await firestore()
        .collection(COLLECTIONS.CHATS)
        .where('participants', '==', participants.sort())
        .where('type', '==', ChatRoomType.DIRECT)
        .get();

      if (!existingSnapshot.empty) {
        return {
          ...existingSnapshot.docs[0].data(),
          id: existingSnapshot.docs[0].id,
        } as ChatRoom;
      }
    }

    const chatRoomData = {
      name,
      participants: participants.sort(),
      type,
      targetId: targetId || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const docRef = await firestore()
      .collection(COLLECTIONS.CHATS)
      .add(chatRoomData);

    const doc = await docRef.get();
    return {
      ...doc.data(),
      id: doc.id,
    } as ChatRoom;
  }
);

export const sendMessage = createAsyncThunk(
  'chat/sendMessage',
  async ({
    chatRoomId,
    senderId,
    senderName,
    content,
    type = MessageType.TEXT,
  }: {
    chatRoomId: string;
    senderId: string;
    senderName: string;
    content: string;
    type?: MessageType;
  }) => {
    // Create message
    const messageData = {
      chatRoomId,
      senderId,
      senderName,
      content,
      type,
      timestamp: new Date(),
      isRead: false,
    };

    const messageRef = await firestore()
      .collection(COLLECTIONS.MESSAGES)
      .add(messageData);

    const messageDoc = await messageRef.get();
    const message = {
      ...messageDoc.data(),
      id: messageDoc.id,
    } as ChatMessage;

    // Update chat room's last message and timestamp
    await firestore()
      .collection(COLLECTIONS.CHATS)
      .doc(chatRoomId)
      .update({
        lastMessage: message,
        updatedAt: new Date(),
      });

    return message;
  }
);

export const markMessagesAsRead = createAsyncThunk(
  'chat/markMessagesAsRead',
  async ({chatRoomId, userId}: {chatRoomId: string; userId: string}) => {
    const batch = firestore().batch();
    
    const unreadMessages = await firestore()
      .collection(COLLECTIONS.MESSAGES)
      .where('chatRoomId', '==', chatRoomId)
      .where('senderId', '!=', userId)
      .where('isRead', '==', false)
      .get();

    unreadMessages.docs.forEach(doc => {
      batch.update(doc.ref, {isRead: true});
    });

    await batch.commit();

    return {chatRoomId, count: unreadMessages.size};
  }
);

export const deleteChatRoom = createAsyncThunk(
  'chat/deleteChatRoom',
  async (chatRoomId: string) => {
    // Delete all messages first
    const messagesSnapshot = await firestore()
      .collection(COLLECTIONS.MESSAGES)
      .where('chatRoomId', '==', chatRoomId)
      .get();

    const batch = firestore().batch();
    messagesSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });

    // Delete chat room
    batch.delete(firestore().collection(COLLECTIONS.CHATS).doc(chatRoomId));

    await batch.commit();

    return chatRoomId;
  }
);

export const updateChatRoom = createAsyncThunk(
  'chat/updateChatRoom',
  async ({
    chatRoomId,
    updates,
  }: {
    chatRoomId: string;
    updates: Partial<ChatRoom>;
  }) => {
    await firestore()
      .collection(COLLECTIONS.CHATS)
      .doc(chatRoomId)
      .update({
        ...updates,
        updatedAt: new Date(),
      });

    return {chatRoomId, updates};
  }
);

export const fetchUnreadCounts = createAsyncThunk(
  'chat/fetchUnreadCounts',
  async (userId: string) => {
    // Get all chat rooms for the user
    const chatRoomsSnapshot = await firestore()
      .collection(COLLECTIONS.CHATS)
      .where('participants', 'array-contains', userId)
      .get();

    const unreadCounts: {[chatRoomId: string]: number} = {};
    let totalUnreadCount = 0;

    // For each chat room, count unread messages
    for (const chatDoc of chatRoomsSnapshot.docs) {
      const chatRoomId = chatDoc.id;
      const unreadSnapshot = await firestore()
        .collection(COLLECTIONS.MESSAGES)
        .where('chatRoomId', '==', chatRoomId)
        .where('senderId', '!=', userId)
        .where('isRead', '==', false)
        .get();

      const count = unreadSnapshot.size;
      unreadCounts[chatRoomId] = count;
      totalUnreadCount += count;
    }

    return {unreadCounts, totalUnreadCount};
  }
);

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setSelectedChatRoom: (state, action: PayloadAction<ChatRoom | null>) => {
      state.selectedChatRoom = action.payload;
    },
    addMessage: (state, action: PayloadAction<ChatMessage>) => {
      const message = action.payload;
      
      // Add to current messages if it's for the selected chat room
      if (state.selectedChatRoom?.id === message.chatRoomId) {
        const existingIndex = state.currentChatMessages.findIndex(m => m.id === message.id);
        if (existingIndex === -1) {
          state.currentChatMessages.push(message);
        }
      }

      // Update chat room's last message
      const chatRoomIndex = state.chatRooms.findIndex(room => room.id === message.chatRoomId);
      if (chatRoomIndex !== -1) {
        state.chatRooms[chatRoomIndex].lastMessage = message;
        state.chatRooms[chatRoomIndex].updatedAt = message.timestamp;
      }
    },
    updateUnreadCount: (state, action: PayloadAction<{chatRoomId: string; count: number}>) => {
      const {chatRoomId, count} = action.payload;
      const previousCount = state.unreadCounts[chatRoomId] || 0;
      state.unreadCounts[chatRoomId] = count;
      state.totalUnreadCount = state.totalUnreadCount - previousCount + count;
    },
    clearCurrentMessages: (state) => {
      state.currentChatMessages = [];
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Fetch chat rooms
    builder
      .addCase(fetchChatRooms.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchChatRooms.fulfilled, (state, action) => {
        state.loading = false;
        state.chatRooms = action.payload;
        state.error = null;
      })
      .addCase(fetchChatRooms.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch chat rooms';
      });

    // Fetch messages
    builder
      .addCase(fetchMessages.pending, (state) => {
        state.messagesLoading = true;
        state.error = null;
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.messagesLoading = false;
        state.currentChatMessages = action.payload;
        state.error = null;
      })
      .addCase(fetchMessages.rejected, (state, action) => {
        state.messagesLoading = false;
        state.error = action.error.message || 'Failed to fetch messages';
      });

    // Create chat room
    builder
      .addCase(createChatRoom.fulfilled, (state, action) => {
        const existingIndex = state.chatRooms.findIndex(room => room.id === action.payload.id);
        if (existingIndex === -1) {
          state.chatRooms.unshift(action.payload);
        }
        state.selectedChatRoom = action.payload;
      });

    // Send message
    builder
      .addCase(sendMessage.pending, (state) => {
        state.sendingMessage = true;
        state.error = null;
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.sendingMessage = false;
        const message = action.payload;
        
        // Add to current messages
        state.currentChatMessages.push(message);
        
        // Update chat room's last message
        const chatRoomIndex = state.chatRooms.findIndex(room => room.id === message.chatRoomId);
        if (chatRoomIndex !== -1) {
          state.chatRooms[chatRoomIndex].lastMessage = message;
          state.chatRooms[chatRoomIndex].updatedAt = message.timestamp;
        }
        
        state.error = null;
      })
      .addCase(sendMessage.rejected, (state, action) => {
        state.sendingMessage = false;
        state.error = action.error.message || 'Failed to send message';
      });

    // Mark messages as read
    builder
      .addCase(markMessagesAsRead.fulfilled, (state, action) => {
        const {chatRoomId, count} = action.payload;
        
        // Update messages in current chat
        if (state.selectedChatRoom?.id === chatRoomId) {
          state.currentChatMessages.forEach(message => {
            if (!message.isRead && message.chatRoomId === chatRoomId) {
              message.isRead = true;
            }
          });
        }
        
        // Update unread count
        const previousCount = state.unreadCounts[chatRoomId] || 0;
        state.unreadCounts[chatRoomId] = 0;
        state.totalUnreadCount = Math.max(0, state.totalUnreadCount - previousCount);
      });

    // Delete chat room
    builder
      .addCase(deleteChatRoom.fulfilled, (state, action) => {
        const chatRoomId = action.payload;
        state.chatRooms = state.chatRooms.filter(room => room.id !== chatRoomId);
        
        if (state.selectedChatRoom?.id === chatRoomId) {
          state.selectedChatRoom = null;
          state.currentChatMessages = [];
        }

        // Remove from unread counts
        const previousCount = state.unreadCounts[chatRoomId] || 0;
        delete state.unreadCounts[chatRoomId];
        state.totalUnreadCount = Math.max(0, state.totalUnreadCount - previousCount);
      });

    // Update chat room
    builder
      .addCase(updateChatRoom.fulfilled, (state, action) => {
        const {chatRoomId, updates} = action.payload;
        const index = state.chatRooms.findIndex(room => room.id === chatRoomId);
        
        if (index !== -1) {
          state.chatRooms[index] = {
            ...state.chatRooms[index],
            ...updates,
          };
        }

        if (state.selectedChatRoom?.id === chatRoomId) {
          state.selectedChatRoom = {
            ...state.selectedChatRoom,
            ...updates,
          };
        }
      });

    // Fetch unread counts
    builder
      .addCase(fetchUnreadCounts.fulfilled, (state, action) => {
        state.unreadCounts = action.payload.unreadCounts;
        state.totalUnreadCount = action.payload.totalUnreadCount;
      });
  },
});

export const {
  setSelectedChatRoom,
  addMessage,
  updateUnreadCount,
  clearCurrentMessages,
  clearError,
} = chatSlice.actions;

export default chatSlice.reducer;