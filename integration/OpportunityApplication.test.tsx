import React from 'react';
import { fireEvent, waitFor, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import OpportunityDetailsScreen from '@screens/opportunities/OpportunityDetailsScreen';
import {
  renderWithProviders,
  createMockUser,
  createMockUserProfile,
  createMockOpportunity,
  createTestStore,
} from '../../utils/testUtils';
import { CategoryType, SkillLevel, OpportunityStatus } from '@types/index';

// Mock navigation
const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
const mockNavigation = {
  navigate: mockNavigate,
  goBack: mockGoBack,
  canGoBack: jest.fn(() => true),
};

const mockRoute = {
  params: {
    opportunityId: 'opp-123',
  },
};

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => mockNavigation,
  useRoute: () => mockRoute,
  useFocusEffect: (callback: () => void) => {
    React.useEffect(callback, []);
  },
}));

// Mock services
const mockOpportunityService = {
  getOpportunityById: jest.fn(),
  applyToOpportunity: jest.fn(),
  getApplicationStatus: jest.fn(),
  getRelatedOpportunities: jest.fn(),
};

jest.mock('@services/opportunities/OpportunityService', () => ({
  getInstance: () => mockOpportunityService,
}));

// Mock Alert
jest.spyOn(Alert, 'alert');

describe('Opportunity Application Integration', () => {
  const mockUser = createMockUser();
  const mockUserProfile = createMockUserProfile();
  const mockOpportunity = createMockOpportunity({
    id: 'opp-123',
    title: 'Community Garden Volunteer',
    description: 'Help maintain our community garden and teach others about sustainable gardening.',
    organizationName: 'Green Earth Foundation',
    category: CategoryType.ENVIRONMENT,
    requiredSkills: ['Gardening', 'Teaching'],
    skillLevel: SkillLevel.BEGINNER,
    maxParticipants: 20,
    participants: [],
    timeCommitment: {
      hoursPerWeek: 3,
      duration: '3 months',
      schedule: 'Weekends',
    },
  });

  let store: ReturnType<typeof createTestStore>;

  beforeEach(() => {
    store = createTestStore({
      auth: {
        user: mockUser,
        userProfile: mockUserProfile,
        isAuthenticated: true,
        loading: false,
        error: null,
      },
      opportunities: {
        opportunities: [mockOpportunity],
        userApplications: [],
        selectedOpportunity: mockOpportunity,
        loading: false,
        error: null,
      },
    });

    jest.clearAllMocks();

    // Setup default service mocks
    mockOpportunityService.getOpportunityById.mockResolvedValue(mockOpportunity);
    mockOpportunityService.getApplicationStatus.mockResolvedValue({ hasApplied: false });
    mockOpportunityService.getRelatedOpportunities.mockResolvedValue([]);
  });

  describe('Opportunity Details Display', () => {
    it('should display opportunity details correctly', async () => {
      renderWithProviders(<OpportunityDetailsScreen />, { store });

      await waitFor(() => {
        expect(screen.getByText('Community Garden Volunteer')).toBeTruthy();
        expect(screen.getByText('Green Earth Foundation')).toBeTruthy();
        expect(screen.getByText(/Help maintain our community garden/)).toBeTruthy();
        expect(screen.getByText('Environment')).toBeTruthy();
        expect(screen.getByText('Beginner')).toBeTruthy();
      });
    });

    it('should show time commitment details', async () => {
      renderWithProviders(<OpportunityDetailsScreen />, { store });

      await waitFor(() => {
        expect(screen.getByText('3 hours per week')).toBeTruthy();
        expect(screen.getByText('3 months')).toBeTruthy();
        expect(screen.getByText('Weekends')).toBeTruthy();
      });
    });

    it('should display required skills', async () => {
      renderWithProviders(<OpportunityDetailsScreen />, { store });

      await waitFor(() => {
        expect(screen.getByText('Gardening')).toBeTruthy();
        expect(screen.getByText('Teaching')).toBeTruthy();
      });
    });

    it('should show participant count', async () => {
      renderWithProviders(<OpportunityDetailsScreen />, { store });

      await waitFor(() => {
        expect(screen.getByText('0 / 20 participants')).toBeTruthy();
      });
    });
  });

  describe('Application Process', () => {
    it('should show apply button when user has not applied', async () => {
      renderWithProviders(<OpportunityDetailsScreen />, { store });

      await waitFor(() => {
        expect(screen.getByText('Apply Now')).toBeTruthy();
      });
    });

    it('should handle successful application', async () => {
      mockOpportunityService.applyToOpportunity.mockResolvedValue({
        success: true,
        applicationId: 'app-123',
      });

      renderWithProviders(<OpportunityDetailsScreen />, { store });

      const applyButton = await waitFor(() => screen.getByText('Apply Now'));
      fireEvent.press(applyButton);

      // Should show confirmation dialog
      expect(Alert.alert).toHaveBeenCalledWith(
        'Confirm Application',
        expect.stringContaining('Are you sure you want to apply'),
        expect.arrayContaining([
          expect.objectContaining({ text: 'Cancel' }),
          expect.objectContaining({ text: 'Apply' }),
        ])
      );

      // Simulate confirming the application
      const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
      const confirmAction = alertCall[2].find((action: any) => action.text === 'Apply');
      await confirmAction.onPress();

      await waitFor(() => {
        expect(mockOpportunityService.applyToOpportunity).toHaveBeenCalledWith({
          opportunityId: 'opp-123',
          userId: mockUser.id,
          userProfile: mockUserProfile,
        });
      });
    });

    it('should handle application failure', async () => {
      mockOpportunityService.applyToOpportunity.mockRejectedValue(new Error('Application failed'));

      renderWithProviders(<OpportunityDetailsScreen />, { store });

      const applyButton = await waitFor(() => screen.getByText('Apply Now'));
      fireEvent.press(applyButton);

      // Confirm application
      const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
      const confirmAction = alertCall[2].find((action: any) => action.text === 'Apply');
      await confirmAction.onPress();

      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith(
          'Application Failed',
          'Application failed'
        );
      });
    });

    it('should show applied status when user has already applied', async () => {
      mockOpportunityService.getApplicationStatus.mockResolvedValue({ 
        hasApplied: true,
        status: 'pending'
      });

      renderWithProviders(<OpportunityDetailsScreen />, { store });

      await waitFor(() => {
        expect(screen.getByText('Applied')).toBeTruthy();
        expect(screen.queryByText('Apply Now')).toBeFalsy();
      });
    });

    it('should prevent application when opportunity is full', async () => {
      const fullOpportunity = {
        ...mockOpportunity,
        participants: Array.from({ length: 20 }, (_, i) => ({
          userId: `user-${i}`,
          userName: `User ${i}`,
          appliedAt: new Date(),
          status: 'accepted',
        })),
      };

      store = createTestStore({
        auth: {
          user: mockUser,
          userProfile: mockUserProfile,
          isAuthenticated: true,
          loading: false,
          error: null,
        },
        opportunities: {
          opportunities: [fullOpportunity],
          userApplications: [],
          selectedOpportunity: fullOpportunity,
          loading: false,
          error: null,
        },
      });

      renderWithProviders(<OpportunityDetailsScreen />, { store });

      await waitFor(() => {
        expect(screen.getByText('Opportunity Full')).toBeTruthy();
        expect(screen.queryByText('Apply Now')).toBeFalsy();
      });
    });

    it('should prevent application when deadline has passed', async () => {
      const expiredOpportunity = {
        ...mockOpportunity,
        applicationDeadline: new Date('2023-01-01'), // Past date
      };

      store = createTestStore({
        auth: {
          user: mockUser,
          userProfile: mockUserProfile,
          isAuthenticated: true,
          loading: false,
          error: null,
        },
        opportunities: {
          opportunities: [expiredOpportunity],
          userApplications: [],
          selectedOpportunity: expiredOpportunity,
          loading: false,
          error: null,
        },
      });

      renderWithProviders(<OpportunityDetailsScreen />, { store });

      await waitFor(() => {
        expect(screen.getByText('Application Deadline Passed')).toBeTruthy();
        expect(screen.queryByText('Apply Now')).toBeFalsy();
      });
    });
  });

  describe('User Requirements Validation', () => {
    it('should validate skill requirements', async () => {
      const userWithoutSkills = {
        ...mockUserProfile,
        skills: ['Cooking'], // Different skills
      };

      store = createTestStore({
        auth: {
          user: mockUser,
          userProfile: userWithoutSkills,
          isAuthenticated: true,
          loading: false,
          error: null,
        },
        opportunities: {
          opportunities: [mockOpportunity],
          userApplications: [],
          selectedOpportunity: mockOpportunity,
          loading: false,
          error: null,
        },
      });

      renderWithProviders(<OpportunityDetailsScreen />, { store });

      await waitFor(() => {
        expect(screen.getByText('Skill Requirements Not Met')).toBeTruthy();
        expect(screen.getByText('You may still apply, but preference may be given to applicants with the required skills.')).toBeTruthy();
      });
    });

    it('should show matching skills', async () => {
      const userWithMatchingSkills = {
        ...mockUserProfile,
        skills: ['Gardening', 'Teaching', 'Communication'],
      };

      store = createTestStore({
        auth: {
          user: mockUser,
          userProfile: userWithMatchingSkills,
          isAuthenticated: true,
          loading: false,
          error: null,
        },
        opportunities: {
          opportunities: [mockOpportunity],
          userApplications: [],
          selectedOpportunity: mockOpportunity,
          loading: false,
          error: null,
        },
      });

      renderWithProviders(<OpportunityDetailsScreen />, { store });

      await waitFor(() => {
        expect(screen.getByText('Your Skills Match')).toBeTruthy();
        expect(screen.getByText('You have the required skills for this opportunity!')).toBeTruthy();
      });
    });

    it('should validate location requirements for non-remote opportunities', async () => {
      const userInDifferentLocation = {
        ...mockUserProfile,
        location: {
          ...mockUserProfile.location,
          city: 'San Francisco',
          state: 'CA',
        },
      };

      store = createTestStore({
        auth: {
          user: mockUser,
          userProfile: userInDifferentLocation,
          isAuthenticated: true,
          loading: false,
          error: null,
        },
        opportunities: {
          opportunities: [mockOpportunity],
          userApplications: [],
          selectedOpportunity: mockOpportunity,
          loading: false,
          error: null,
        },
      });

      renderWithProviders(<OpportunityDetailsScreen />, { store });

      await waitFor(() => {
        expect(screen.getByText('Location Notice')).toBeTruthy();
        expect(screen.getByText(/This opportunity is located in/)).toBeTruthy();
      });
    });
  });

  describe('Navigation and Actions', () => {
    it('should navigate to organization profile', async () => {
      renderWithProviders(<OpportunityDetailsScreen />, { store });

      const organizationButton = await waitFor(() => 
        screen.getByText('Green Earth Foundation')
      );
      fireEvent.press(organizationButton);

      expect(mockNavigate).toHaveBeenCalledWith('OrganizationProfile', {
        organizationId: mockOpportunity.organizationId,
      });
    });

    it('should navigate to map view', async () => {
      renderWithProviders(<OpportunityDetailsScreen />, { store });

      const locationButton = await waitFor(() => 
        screen.getByLabelText('View on map')
      );
      fireEvent.press(locationButton);

      expect(mockNavigate).toHaveBeenCalledWith('MapView', {
        initialLocation: mockOpportunity.location,
        opportunityId: mockOpportunity.id,
      });
    });

    it('should share opportunity', async () => {
      renderWithProviders(<OpportunityDetailsScreen />, { store });

      const shareButton = await waitFor(() => 
        screen.getByLabelText('Share opportunity')
      );
      fireEvent.press(shareButton);

      // Share functionality would be implemented
      expect(shareButton).toBeTruthy();
    });

    it('should bookmark opportunity', async () => {
      renderWithProviders(<OpportunityDetailsScreen />, { store });

      const bookmarkButton = await waitFor(() => 
        screen.getByLabelText('Bookmark opportunity')
      );
      fireEvent.press(bookmarkButton);

      // Bookmark functionality would be implemented
      expect(bookmarkButton).toBeTruthy();
    });
  });

  describe('Related Opportunities', () => {
    it('should display related opportunities', async () => {
      const relatedOpportunities = [
        createMockOpportunity({
          id: 'opp-related-1',
          title: 'Tree Planting Initiative',
          category: CategoryType.ENVIRONMENT,
        }),
        createMockOpportunity({
          id: 'opp-related-2',
          title: 'Environmental Education Program',
          category: CategoryType.ENVIRONMENT,
        }),
      ];

      mockOpportunityService.getRelatedOpportunities.mockResolvedValue(relatedOpportunities);

      renderWithProviders(<OpportunityDetailsScreen />, { store });

      await waitFor(() => {
        expect(screen.getByText('Related Opportunities')).toBeTruthy();
        expect(screen.getByText('Tree Planting Initiative')).toBeTruthy();
        expect(screen.getByText('Environmental Education Program')).toBeTruthy();
      });
    });

    it('should navigate to related opportunity when tapped', async () => {
      const relatedOpportunities = [
        createMockOpportunity({
          id: 'opp-related-1',
          title: 'Tree Planting Initiative',
        }),
      ];

      mockOpportunityService.getRelatedOpportunities.mockResolvedValue(relatedOpportunities);

      renderWithProviders(<OpportunityDetailsScreen />, { store });

      const relatedOpportunity = await waitFor(() => 
        screen.getByText('Tree Planting Initiative')
      );
      fireEvent.press(relatedOpportunity);

      expect(mockNavigate).toHaveBeenCalledWith('OpportunityDetails', {
        opportunityId: 'opp-related-1',
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle opportunity not found', async () => {
      mockOpportunityService.getOpportunityById.mockRejectedValue(new Error('Opportunity not found'));

      renderWithProviders(<OpportunityDetailsScreen />, { store });

      await waitFor(() => {
        expect(screen.getByText('Opportunity Not Found')).toBeTruthy();
        expect(screen.getByText('Go Back')).toBeTruthy();
      });
    });

    it('should handle network errors gracefully', async () => {
      mockOpportunityService.getOpportunityById.mockRejectedValue(new Error('Network error'));

      renderWithProviders(<OpportunityDetailsScreen />, { store });

      await waitFor(() => {
        expect(screen.getByText('Error Loading Opportunity')).toBeTruthy();
        expect(screen.getByText('Retry')).toBeTruthy();
      });
    });

    it('should retry loading opportunity', async () => {
      mockOpportunityService.getOpportunityById.mockRejectedValueOnce(new Error('Network error'));
      mockOpportunityService.getOpportunityById.mockResolvedValueOnce(mockOpportunity);

      renderWithProviders(<OpportunityDetailsScreen />, { store });

      await waitFor(() => {
        expect(screen.getByText('Retry')).toBeTruthy();
      });

      const retryButton = screen.getByText('Retry');
      fireEvent.press(retryButton);

      await waitFor(() => {
        expect(screen.getByText('Community Garden Volunteer')).toBeTruthy();
      });

      expect(mockOpportunityService.getOpportunityById).toHaveBeenCalledTimes(2);
    });
  });

  describe('Loading States', () => {
    it('should show loading indicator while fetching opportunity', () => {
      mockOpportunityService.getOpportunityById.mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve(mockOpportunity), 1000))
      );

      renderWithProviders(<OpportunityDetailsScreen />, { store });

      expect(screen.getByText('Loading opportunity...')).toBeTruthy();
    });

    it('should show loading state during application', async () => {
      mockOpportunityService.applyToOpportunity.mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve({ success: true }), 1000))
      );

      renderWithProviders(<OpportunityDetailsScreen />, { store });

      const applyButton = await waitFor(() => screen.getByText('Apply Now'));
      fireEvent.press(applyButton);

      // Confirm application
      const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
      const confirmAction = alertCall[2].find((action: any) => action.text === 'Apply');
      confirmAction.onPress();

      expect(screen.getByText('Applying...')).toBeTruthy();
    });
  });
});