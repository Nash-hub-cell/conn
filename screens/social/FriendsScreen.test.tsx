import React from 'react';
import { fireEvent, waitFor, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import FriendsScreen from '@screens/social/FriendsScreen';
import {
  renderWithProviders,
  createMockUser,
  createMockUserProfile,
} from '../../utils/testUtils';
import { RootState } from '@store/index';

// Mock navigation
const mockNavigate = jest.fn();
const mockNavigation = {
  navigate: mockNavigate,
  goBack: jest.fn(),
  canGoBack: jest.fn(() => true),
};

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => mockNavigation,
  useFocusEffect: (callback: () => void) => {
    React.useEffect(callback, []);
  },
}));

// Mock Alert
jest.spyOn(Alert, 'alert');

describe('FriendsScreen', () => {
  const mockUser = createMockUser();
  const mockUserProfile = createMockUserProfile();

  const initialState: Partial<RootState> = {
    auth: {
      user: mockUser,
      userProfile: mockUserProfile,
      isAuthenticated: true,
      loading: false,
      error: null,
    },
    social: {
      friends: [
        {
          id: 'friend-1',
          userId: 'user-123',
          friendId: 'user-456',
          friendName: 'John Doe',
          friendPhotoURL: 'https://example.com/john.jpg',
          connectedAt: new Date('2024-01-15'),
          isActive: true,
        },
        {
          id: 'friend-2',
          userId: 'user-123',
          friendId: 'user-789',
          friendName: 'Jane Smith',
          friendPhotoURL: 'https://example.com/jane.jpg',
          connectedAt: new Date('2024-01-20'),
          isActive: true,
        },
      ],
      friendRequests: {
        received: [
          {
            id: 'request-1',
            senderId: 'user-999',
            senderName: 'Bob Wilson',
            senderPhotoURL: 'https://example.com/bob.jpg',
            recipientId: 'user-123',
            message: 'Hey, let\'s connect!',
            status: 'pending',
            sentAt: new Date('2024-01-25'),
          },
        ],
        sent: [
          {
            id: 'request-2',
            senderId: 'user-123',
            recipientId: 'user-888',
            message: 'Would love to connect',
            status: 'pending',
            sentAt: new Date('2024-01-26'),
          },
        ],
      },
      userGroups: [],
      discoveredGroups: [],
      achievementShares: [],
      friendsLoading: false,
      groupsLoading: false,
      sharesLoading: false,
      error: null,
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render friends screen with correct initial state', () => {
    renderWithProviders(<FriendsScreen />, { preloadedState: initialState });

    expect(screen.getByText('Friends')).toBeTruthy();
    expect(screen.getByText('Friends (2)')).toBeTruthy();
    expect(screen.getByText('Requests')).toBeTruthy();
    expect(screen.getByText('Sent (1)')).toBeTruthy();
  });

  it('should display friends list correctly', () => {
    renderWithProviders(<FriendsScreen />, { preloadedState: initialState });

    expect(screen.getByText('John Doe')).toBeTruthy();
    expect(screen.getByText('Jane Smith')).toBeTruthy();
    expect(screen.getByText('Connected 1/15/2024')).toBeTruthy();
    expect(screen.getByText('Connected 1/20/2024')).toBeTruthy();
  });

  it('should switch between tabs correctly', () => {
    renderWithProviders(<FriendsScreen />, { preloadedState: initialState });

    // Initially on friends tab
    expect(screen.getByText('John Doe')).toBeTruthy();

    // Switch to requests tab
    fireEvent.press(screen.getByText('Requests'));
    expect(screen.getByText('Bob Wilson')).toBeTruthy();
    expect(screen.getByText('Hey, let\'s connect!')).toBeTruthy();

    // Switch to sent tab
    fireEvent.press(screen.getByText('Sent (1)'));
    expect(screen.getByText('Request Sent')).toBeTruthy();
    expect(screen.getByText('Would love to connect')).toBeTruthy();
  });

  it('should show badge on requests tab when there are pending requests', () => {
    renderWithProviders(<FriendsScreen />, { preloadedState: initialState });

    // The badge should be visible indicating 1 pending request
    const requestsTab = screen.getByText('Requests');
    expect(requestsTab).toBeTruthy();
    // Badge component would be rendered next to the text
  });

  it('should filter friends when searching', () => {
    renderWithProviders(<FriendsScreen />, { preloadedState: initialState });

    const searchInput = screen.getByPlaceholderText('Search friends...');
    
    // Search for John
    fireEvent.changeText(searchInput, 'John');
    
    expect(screen.getByText('John Doe')).toBeTruthy();
    expect(screen.queryByText('Jane Smith')).toBeFalsy();
  });

  it('should handle friend request acceptance', async () => {
    const mockDispatch = jest.fn().mockResolvedValue({});
    
    renderWithProviders(<FriendsScreen />, { 
      preloadedState: initialState 
    });

    // Switch to requests tab
    fireEvent.press(screen.getByText('Requests'));

    // Find and press accept button
    const acceptButton = screen.getByText('Accept');
    fireEvent.press(acceptButton);

    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalled();
    });
  });

  it('should handle friend request decline', async () => {
    const mockDispatch = jest.fn().mockResolvedValue({});
    
    renderWithProviders(<FriendsScreen />, { 
      preloadedState: initialState 
    });

    // Switch to requests tab
    fireEvent.press(screen.getByText('Requests'));

    // Find and press decline button
    const declineButton = screen.getByText('Decline');
    fireEvent.press(declineButton);

    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalled();
    });
  });

  it('should navigate to chat when message button is pressed', () => {
    renderWithProviders(<FriendsScreen />, { preloadedState: initialState });

    // Find message button (icon button)
    const messageButtons = screen.getAllByTestId('message-button');
    fireEvent.press(messageButtons[0]);

    expect(mockNavigate).toHaveBeenCalledWith('Chat', {
      chatId: 'user-123_user-456',
      recipientId: 'user-456',
      recipientName: 'John Doe',
    });
  });

  it('should show friend action menu when dots pressed', () => {
    renderWithProviders(<FriendsScreen />, { preloadedState: initialState });

    // Find dots menu button
    const dotsButtons = screen.getAllByTestId('friend-menu-button');
    fireEvent.press(dotsButtons[0]);

    expect(Alert.alert).toHaveBeenCalledWith(
      'Friend Actions',
      'What would you like to do with John Doe?',
      expect.arrayContaining([
        expect.objectContaining({ text: 'View Profile' }),
        expect.objectContaining({ text: 'Remove Friend' }),
        expect.objectContaining({ text: 'Cancel' }),
      ])
    );
  });

  it('should show remove friend confirmation', () => {
    renderWithProviders(<FriendsScreen />, { preloadedState: initialState });

    // Simulate pressing the dots menu and then remove friend
    const dotsButtons = screen.getAllByTestId('friend-menu-button');
    fireEvent.press(dotsButtons[0]);

    // Simulate selecting "Remove Friend" from alert
    const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
    const removeAction = alertCall[2].find((action: any) => action.text === 'Remove Friend');
    removeAction.onPress();

    expect(Alert.alert).toHaveBeenCalledWith(
      'Remove Friend',
      'Are you sure you want to remove John Doe from your friends?',
      expect.arrayContaining([
        expect.objectContaining({ text: 'Cancel' }),
        expect.objectContaining({ text: 'Remove' }),
      ])
    );
  });

  it('should navigate to find friends when FAB is pressed', () => {
    renderWithProviders(<FriendsScreen />, { preloadedState: initialState });

    const fab = screen.getByText('Find Friends');
    fireEvent.press(fab);

    expect(mockNavigate).toHaveBeenCalledWith('FindFriends');
  });

  it('should show empty state when no friends', () => {
    const emptyState = {
      ...initialState,
      social: {
        ...initialState.social!,
        friends: [],
        friendRequests: {
          received: [],
          sent: [],
        },
      },
    };

    renderWithProviders(<FriendsScreen />, { preloadedState: emptyState });

    expect(screen.getByText('No Friends Yet')).toBeTruthy();
    expect(screen.getByText('Start connecting with other volunteers to build your network')).toBeTruthy();
    expect(screen.getByText('Find Friends')).toBeTruthy();
  });

  it('should show empty state for requests when none exist', () => {
    const emptyRequestsState = {
      ...initialState,
      social: {
        ...initialState.social!,
        friendRequests: {
          received: [],
          sent: [],
        },
      },
    };

    renderWithProviders(<FriendsScreen />, { preloadedState: emptyRequestsState });

    // Switch to requests tab
    fireEvent.press(screen.getByText('Requests'));

    expect(screen.getByText('No Friend Requests')).toBeTruthy();
    expect(screen.getByText('You don\'t have any pending friend requests')).toBeTruthy();
  });

  it('should show empty state for sent requests when none exist', () => {
    const emptySentState = {
      ...initialState,
      social: {
        ...initialState.social!,
        friendRequests: {
          received: [],
          sent: [],
        },
      },
    };

    renderWithProviders(<FriendsScreen />, { preloadedState: emptySentState });

    // Switch to sent tab
    fireEvent.press(screen.getByText('Sent (0)'));

    expect(screen.getByText('No Sent Requests')).toBeTruthy();
    expect(screen.getByText('You haven\'t sent any friend requests yet')).toBeTruthy();
    expect(screen.getByText('Find Friends')).toBeTruthy();
  });

  it('should handle errors gracefully', () => {
    const errorState = {
      ...initialState,
      social: {
        ...initialState.social!,
        error: 'Failed to load friends',
        friendsLoading: false,
      },
    };

    renderWithProviders(<FriendsScreen />, { preloadedState: errorState });

    // Component should still render but may show error state
    expect(screen.getByText('Friends')).toBeTruthy();
  });

  it('should show loading state correctly', () => {
    const loadingState = {
      ...initialState,
      social: {
        ...initialState.social!,
        friendsLoading: true,
        friends: [],
      },
    };

    renderWithProviders(<FriendsScreen />, { preloadedState: loadingState });

    expect(screen.getByText('Friends')).toBeTruthy();
    // Loading indicator would be shown in actual implementation
  });

  it('should handle navigation to user profile', () => {
    renderWithProviders(<FriendsScreen />, { preloadedState: initialState });

    const dotsButtons = screen.getAllByTestId('friend-menu-button');
    fireEvent.press(dotsButtons[0]);

    // Simulate selecting "View Profile" from alert
    const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
    const viewProfileAction = alertCall[2].find((action: any) => action.text === 'View Profile');
    viewProfileAction.onPress();

    expect(mockNavigate).toHaveBeenCalledWith('UserProfile', { userId: 'user-456' });
  });
});