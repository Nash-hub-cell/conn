import React from 'react';
import { render, RenderOptions } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { NavigationContainer } from '@react-navigation/native';
import { Provider as PaperProvider } from 'react-native-paper';
import { configureStore, EnhancedStore } from '@reduxjs/toolkit';

import authSlice from '@store/slices/authSlice';
import userSlice from '@store/slices/userSlice';
import opportunitiesSlice from '@store/slices/opportunitiesSlice';
import resourcesSlice from '@store/slices/resourcesSlice';
import eventsSlice from '@store/slices/eventsSlice';
import chatSlice from '@store/slices/chatSlice';
import gamificationSlice from '@store/slices/gamificationSlice';
import notificationSlice from '@store/slices/notificationSlice';
import safetySlice from '@store/slices/safetySlice';
import socialSlice from '@store/slices/socialSlice';
import analyticsSlice from '@store/slices/analyticsSlice';
import offlineSlice from '@store/slices/offlineSlice';

import {
  User,
  UserProfile,
  Opportunity,
  Event,
  Resource,
  UserAchievement,
  Message,
  Chat,
  Badge,
  BadgeRarity,
  OpportunityStatus,
  EventStatus,
  ResourceStatus,
  ResourceType,
  CategoryType,
  SkillLevel,
  UserFriend,
  UserGroup,
  Survey,
  UserFeedback,
  FeedbackType,
  FeedbackCategory,
  FeedbackStatus,
  FeedbackPriority,
} from '@types/index';

// Mock data generators
export const createMockUser = (overrides: Partial<User> = {}): User => ({
  id: 'user-123',
  email: 'test@example.com',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  ...overrides,
});

export const createMockUserProfile = (overrides: Partial<UserProfile> = {}): UserProfile => ({
  userId: 'user-123',
  displayName: 'Test User',
  firstName: 'Test',
  lastName: 'User',
  bio: 'Test bio',
  photoURL: 'https://example.com/photo.jpg',
  location: {
    latitude: 40.7128,
    longitude: -74.0060,
    address: 'New York, NY',
    city: 'New York',
    state: 'NY',
    country: 'USA',
    zipCode: '10001',
  },
  skills: ['JavaScript', 'React Native'],
  interests: [CategoryType.EDUCATION, CategoryType.ENVIRONMENT],
  availability: {
    weekdays: true,
    weekends: true,
    mornings: true,
    afternoons: true,
    evenings: false,
  },
  isVerified: false,
  rating: 4.5,
  completedOpportunities: 5,
  totalHours: 25,
  lastActive: new Date(),
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  ...overrides,
});

export const createMockOpportunity = (overrides: Partial<Opportunity> = {}): Opportunity => ({
  id: 'opp-123',
  title: 'Test Opportunity',
  description: 'Test opportunity description',
  organizationId: 'org-123',
  organizationName: 'Test Organization',
  category: CategoryType.EDUCATION,
  subcategory: 'Tutoring',
  location: {
    latitude: 40.7128,
    longitude: -74.0060,
    address: 'New York, NY',
    city: 'New York',
    state: 'NY',
    country: 'USA',
    zipCode: '10001',
  },
  isRemote: false,
  requiredSkills: ['Teaching'],
  skillLevel: SkillLevel.BEGINNER,
  timeCommitment: {
    hoursPerWeek: 2,
    duration: 'Ongoing',
    schedule: 'Flexible',
  },
  participants: [],
  maxParticipants: 10,
  status: OpportunityStatus.ACTIVE,
  applicationDeadline: new Date('2024-12-31'),
  startDate: new Date('2024-02-01'),
  endDate: new Date('2024-12-31'),
  contactInfo: {
    email: 'contact@example.com',
    phone: '555-0123',
  },
  tags: ['education', 'volunteer'],
  createdBy: 'org-123',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  ...overrides,
});

export const createMockEvent = (overrides: Partial<Event> = {}): Event => ({
  id: 'event-123',
  title: 'Test Event',
  description: 'Test event description',
  organizerId: 'user-123',
  organizerName: 'Test Organizer',
  category: CategoryType.COMMUNITY,
  location: {
    latitude: 40.7128,
    longitude: -74.0060,
    address: 'New York, NY',
    city: 'New York',
    state: 'NY',
    country: 'USA',
    zipCode: '10001',
  },
  isVirtual: false,
  virtualLink: '',
  startDate: new Date('2024-02-15T10:00:00Z'),
  endDate: new Date('2024-02-15T12:00:00Z'),
  attendees: [],
  maxAttendees: 50,
  status: EventStatus.UPCOMING,
  tags: ['community', 'networking'],
  imageUrl: 'https://example.com/event.jpg',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  ...overrides,
});

export const createMockResource = (overrides: Partial<Resource> = {}): Resource => ({
  id: 'resource-123',
  title: 'Test Resource',
  description: 'Test resource description',
  type: ResourceType.EQUIPMENT,
  category: CategoryType.EDUCATION,
  ownerId: 'user-123',
  ownerName: 'Test Owner',
  location: {
    latitude: 40.7128,
    longitude: -74.0060,
    address: 'New York, NY',
    city: 'New York',
    state: 'NY',
    country: 'USA',
    zipCode: '10001',
  },
  isShared: true,
  status: ResourceStatus.AVAILABLE,
  condition: 'Good',
  value: 100,
  images: ['https://example.com/resource.jpg'],
  tags: ['education', 'equipment'],
  availabilitySchedule: {
    weekdays: true,
    weekends: true,
    mornings: true,
    afternoons: true,
    evenings: false,
  },
  contactInfo: {
    email: 'owner@example.com',
    phone: '555-0123',
  },
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  ...overrides,
});

export const createMockMessage = (overrides: Partial<Message> = {}): Message => ({
  id: 'msg-123',
  chatId: 'chat-123',
  senderId: 'user-123',
  senderName: 'Test User',
  content: 'Test message content',
  type: 'text',
  sentAt: new Date(),
  readBy: [],
  isRead: false,
  ...overrides,
});

export const createMockChat = (overrides: Partial<Chat> = {}): Chat => ({
  id: 'chat-123',
  type: 'direct',
  participants: ['user-123', 'user-456'],
  participantNames: ['Test User', 'Another User'],
  lastMessage: createMockMessage(),
  unreadCount: 0,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  ...overrides,
});

export const createMockBadge = (overrides: Partial<Badge> = {}): Badge => ({
  id: 'badge-123',
  name: 'Test Badge',
  description: 'Test badge description',
  icon: 'star',
  rarity: BadgeRarity.COMMON,
  category: CategoryType.GENERAL,
  criteria: {
    type: 'hours_volunteered',
    threshold: 10,
    description: 'Complete 10 hours of volunteering',
  },
  points: 100,
  isActive: true,
  createdAt: new Date('2024-01-01'),
  ...overrides,
});

export const createMockUserAchievement = (overrides: Partial<UserAchievement> = {}): UserAchievement => ({
  userId: 'user-123',
  badges: [createMockBadge()],
  totalHours: 25,
  completedOpportunities: 5,
  attendedEvents: 3,
  resourcesShared: 2,
  impactPoints: 500,
  currentLevel: 2,
  currentLevelProgress: 250,
  nextLevelRequirement: 1000,
  weeklyGoal: 5,
  weeklyProgress: 3,
  streaks: {
    currentLoginStreak: 7,
    longestLoginStreak: 14,
    currentVolunteerStreak: 3,
    longestVolunteerStreak: 5,
  },
  lastUpdated: new Date(),
  ...overrides,
});

export const createMockSurvey = (overrides: Partial<Survey> = {}): Survey => ({
  id: 'survey-123',
  title: 'Test Survey',
  description: 'Test survey description',
  createdBy: 'user-123',
  creatorName: 'Test Creator',
  targetAudience: 'all_users' as any,
  questions: [],
  isActive: true,
  isAnonymous: false,
  allowMultipleResponses: false,
  startDate: new Date('2024-01-01'),
  responseCount: 0,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  ...overrides,
});

export const createMockFeedback = (overrides: Partial<UserFeedback> = {}): UserFeedback => ({
  id: 'feedback-123',
  userId: 'user-123',
  type: FeedbackType.GENERAL_FEEDBACK,
  category: FeedbackCategory.APP_FUNCTIONALITY,
  subject: 'Test Feedback',
  message: 'Test feedback message',
  rating: 4,
  status: FeedbackStatus.OPEN,
  priority: FeedbackPriority.MEDIUM,
  tags: ['ui', 'improvement'],
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  ...overrides,
});

// Test store configuration
export const createTestStore = (preloadedState: any = {}) => {
  return configureStore({
    reducer: {
      auth: authSlice,
      user: userSlice,
      opportunities: opportunitiesSlice,
      resources: resourcesSlice,
      events: eventsSlice,
      chat: chatSlice,
      gamification: gamificationSlice,
      notifications: notificationSlice,
      safety: safetySlice,
      social: socialSlice,
      analytics: analyticsSlice,
      offline: offlineSlice,
    },
    preloadedState,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: false,
      }),
  });
};

// Custom render function with providers
interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  preloadedState?: any;
  store?: EnhancedStore;
}

export const renderWithProviders = (
  ui: React.ReactElement,
  {
    preloadedState = {},
    store = createTestStore(preloadedState),
    ...renderOptions
  }: CustomRenderOptions = {}
) => {
  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <Provider store={store}>
        <PaperProvider>
          <NavigationContainer>
            {children}
          </NavigationContainer>
        </PaperProvider>
      </Provider>
    );
  }

  return { store, ...render(ui, { wrapper: Wrapper, ...renderOptions }) };
};

// Mock API responses
export const mockApiResponse = <T>(data: T, delay: number = 100): Promise<T> => {
  return new Promise((resolve) => {
    setTimeout(() => resolve(data), delay);
  });
};

export const mockApiError = (message: string, delay: number = 100): Promise<never> => {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error(message)), delay);
  });
};

// Test async actions
export const waitForAsync = () => new Promise(resolve => setTimeout(resolve, 0));

// Export everything for convenience
export * from '@testing-library/react-native';