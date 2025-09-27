import { configureStore } from '@reduxjs/toolkit';
import authSlice, {
  signInWithEmail,
  signUpWithEmail,
  signOut,
  resetPassword,
  updateProfile,
  verifyEmail,
  AuthState,
} from '@store/slices/authSlice';
import { createMockUser, createMockUserProfile } from '../../utils/testUtils';

// Mock AuthService
const mockAuthService = {
  signInWithEmail: jest.fn(),
  signUpWithEmail: jest.fn(),
  signOut: jest.fn(),
  resetPassword: jest.fn(),
  updateProfile: jest.fn(),
  verifyEmail: jest.fn(),
  getCurrentUser: jest.fn(),
};

jest.mock('@services/auth/AuthService', () => ({
  getInstance: () => mockAuthService,
}));

describe('authSlice', () => {
  let store: ReturnType<typeof configureStore>;
  const mockUser = createMockUser();
  const mockUserProfile = createMockUserProfile();

  beforeEach(() => {
    store = configureStore({
      reducer: {
        auth: authSlice,
      },
    });
    jest.clearAllMocks();
  });

  describe('initial state', () => {
    it('should have correct initial state', () => {
      const state = store.getState().auth;
      
      expect(state).toEqual({
        user: null,
        userProfile: null,
        isAuthenticated: false,
        loading: false,
        error: null,
      });
    });
  });

  describe('signInWithEmail thunk', () => {
    it('should handle successful sign in', async () => {
      const credentials = {
        email: 'test@example.com',
        password: 'password123',
      };

      const mockResult = {
        user: mockUser,
        userProfile: mockUserProfile,
      };

      mockAuthService.signInWithEmail.mockResolvedValue(mockResult);

      await store.dispatch(signInWithEmail(credentials));

      const state = store.getState().auth;
      expect(state.loading).toBe(false);
      expect(state.isAuthenticated).toBe(true);
      expect(state.user).toEqual(mockUser);
      expect(state.userProfile).toEqual(mockUserProfile);
      expect(state.error).toBeNull();
    });

    it('should handle sign in failure', async () => {
      const credentials = {
        email: 'test@example.com',
        password: 'wrongpassword',
      };

      const errorMessage = 'Invalid credentials';
      mockAuthService.signInWithEmail.mockRejectedValue(new Error(errorMessage));

      await store.dispatch(signInWithEmail(credentials));

      const state = store.getState().auth;
      expect(state.loading).toBe(false);
      expect(state.isAuthenticated).toBe(false);
      expect(state.user).toBeNull();
      expect(state.userProfile).toBeNull();
      expect(state.error).toBe(errorMessage);
    });

    it('should set loading state during sign in', () => {
      const credentials = {
        email: 'test@example.com',
        password: 'password123',
      };

      mockAuthService.signInWithEmail.mockImplementation(() => 
        new Promise(resolve => setTimeout(resolve, 100))
      );

      store.dispatch(signInWithEmail(credentials));

      const state = store.getState().auth;
      expect(state.loading).toBe(true);
    });
  });

  describe('signUpWithEmail thunk', () => {
    it('should handle successful sign up', async () => {
      const userData = {
        email: 'newuser@example.com',
        password: 'password123',
        firstName: 'New',
        lastName: 'User',
      };

      const mockResult = {
        user: mockUser,
        userProfile: mockUserProfile,
      };

      mockAuthService.signUpWithEmail.mockResolvedValue(mockResult);

      await store.dispatch(signUpWithEmail(userData));

      const state = store.getState().auth;
      expect(state.loading).toBe(false);
      expect(state.isAuthenticated).toBe(true);
      expect(state.user).toEqual(mockUser);
      expect(state.userProfile).toEqual(mockUserProfile);
      expect(state.error).toBeNull();
    });

    it('should handle sign up failure', async () => {
      const userData = {
        email: 'existing@example.com',
        password: 'password123',
        firstName: 'New',
        lastName: 'User',
      };

      const errorMessage = 'Email already in use';
      mockAuthService.signUpWithEmail.mockRejectedValue(new Error(errorMessage));

      await store.dispatch(signUpWithEmail(userData));

      const state = store.getState().auth;
      expect(state.loading).toBe(false);
      expect(state.isAuthenticated).toBe(false);
      expect(state.user).toBeNull();
      expect(state.userProfile).toBeNull();
      expect(state.error).toBe(errorMessage);
    });

    it('should validate required fields', async () => {
      const incompleteData = {
        email: 'test@example.com',
        password: 'password123',
        firstName: '',
        lastName: '',
      };

      await store.dispatch(signUpWithEmail(incompleteData));

      const state = store.getState().auth;
      expect(state.error).toBeTruthy();
    });
  });

  describe('signOut thunk', () => {
    it('should handle successful sign out', async () => {
      // First sign in
      store.dispatch(authSlice.actions.setUser({ user: mockUser, userProfile: mockUserProfile }));
      
      mockAuthService.signOut.mockResolvedValue({});

      await store.dispatch(signOut());

      const state = store.getState().auth;
      expect(state.loading).toBe(false);
      expect(state.isAuthenticated).toBe(false);
      expect(state.user).toBeNull();
      expect(state.userProfile).toBeNull();
      expect(state.error).toBeNull();
    });

    it('should handle sign out failure', async () => {
      // First sign in
      store.dispatch(authSlice.actions.setUser({ user: mockUser, userProfile: mockUserProfile }));
      
      const errorMessage = 'Sign out failed';
      mockAuthService.signOut.mockRejectedValue(new Error(errorMessage));

      await store.dispatch(signOut());

      const state = store.getState().auth;
      expect(state.loading).toBe(false);
      expect(state.error).toBe(errorMessage);
      // User should still be signed in on failure
      expect(state.isAuthenticated).toBe(true);
    });
  });

  describe('resetPassword thunk', () => {
    it('should handle successful password reset', async () => {
      const email = 'test@example.com';
      
      mockAuthService.resetPassword.mockResolvedValue({});

      const result = await store.dispatch(resetPassword(email));

      expect(result.type).toBe('auth/resetPassword/fulfilled');
      expect(mockAuthService.resetPassword).toHaveBeenCalledWith(email);
      
      const state = store.getState().auth;
      expect(state.loading).toBe(false);
      expect(state.error).toBeNull();
    });

    it('should handle password reset failure', async () => {
      const email = 'invalid@example.com';
      const errorMessage = 'User not found';
      
      mockAuthService.resetPassword.mockRejectedValue(new Error(errorMessage));

      await store.dispatch(resetPassword(email));

      const state = store.getState().auth;
      expect(state.loading).toBe(false);
      expect(state.error).toBe(errorMessage);
    });

    it('should validate email format', async () => {
      const invalidEmail = 'invalid-email';

      await store.dispatch(resetPassword(invalidEmail));

      const state = store.getState().auth;
      expect(state.error).toBeTruthy();
    });
  });

  describe('updateProfile thunk', () => {
    it('should handle successful profile update', async () => {
      // First sign in
      store.dispatch(authSlice.actions.setUser({ user: mockUser, userProfile: mockUserProfile }));
      
      const updatedProfile = {
        ...mockUserProfile,
        displayName: 'Updated Name',
        bio: 'Updated bio',
      };

      mockAuthService.updateProfile.mockResolvedValue({ userProfile: updatedProfile });

      await store.dispatch(updateProfile({
        displayName: 'Updated Name',
        bio: 'Updated bio',
      }));

      const state = store.getState().auth;
      expect(state.loading).toBe(false);
      expect(state.userProfile?.displayName).toBe('Updated Name');
      expect(state.userProfile?.bio).toBe('Updated bio');
      expect(state.error).toBeNull();
    });

    it('should handle profile update failure', async () => {
      // First sign in
      store.dispatch(authSlice.actions.setUser({ user: mockUser, userProfile: mockUserProfile }));
      
      const errorMessage = 'Update failed';
      mockAuthService.updateProfile.mockRejectedValue(new Error(errorMessage));

      await store.dispatch(updateProfile({
        displayName: 'Updated Name',
      }));

      const state = store.getState().auth;
      expect(state.loading).toBe(false);
      expect(state.error).toBe(errorMessage);
    });

    it('should require user to be signed in', async () => {
      await store.dispatch(updateProfile({
        displayName: 'Updated Name',
      }));

      const state = store.getState().auth;
      expect(state.error).toBeTruthy();
    });
  });

  describe('verifyEmail thunk', () => {
    it('should handle successful email verification', async () => {
      mockAuthService.verifyEmail.mockResolvedValue({});

      const result = await store.dispatch(verifyEmail());

      expect(result.type).toBe('auth/verifyEmail/fulfilled');
      expect(mockAuthService.verifyEmail).toHaveBeenCalled();
      
      const state = store.getState().auth;
      expect(state.loading).toBe(false);
      expect(state.error).toBeNull();
    });

    it('should handle email verification failure', async () => {
      const errorMessage = 'Verification failed';
      mockAuthService.verifyEmail.mockRejectedValue(new Error(errorMessage));

      await store.dispatch(verifyEmail());

      const state = store.getState().auth;
      expect(state.loading).toBe(false);
      expect(state.error).toBe(errorMessage);
    });
  });

  describe('synchronous actions', () => {
    it('should set user and profile', () => {
      const userData = { user: mockUser, userProfile: mockUserProfile };
      
      store.dispatch(authSlice.actions.setUser(userData));

      const state = store.getState().auth;
      expect(state.user).toEqual(mockUser);
      expect(state.userProfile).toEqual(mockUserProfile);
      expect(state.isAuthenticated).toBe(true);
      expect(state.error).toBeNull();
    });

    it('should clear user and profile', () => {
      // First set user
      store.dispatch(authSlice.actions.setUser({ user: mockUser, userProfile: mockUserProfile }));
      
      // Then clear
      store.dispatch(authSlice.actions.clearUser());

      const state = store.getState().auth;
      expect(state.user).toBeNull();
      expect(state.userProfile).toBeNull();
      expect(state.isAuthenticated).toBe(false);
      expect(state.error).toBeNull();
    });

    it('should set loading state', () => {
      store.dispatch(authSlice.actions.setLoading(true));

      const state = store.getState().auth;
      expect(state.loading).toBe(true);
    });

    it('should set error', () => {
      const errorMessage = 'Test error';
      
      store.dispatch(authSlice.actions.setError(errorMessage));

      const state = store.getState().auth;
      expect(state.error).toBe(errorMessage);
    });

    it('should clear error', () => {
      // First set error
      store.dispatch(authSlice.actions.setError('Test error'));
      
      // Then clear
      store.dispatch(authSlice.actions.clearError());

      const state = store.getState().auth;
      expect(state.error).toBeNull();
    });

    it('should update user profile', () => {
      // First set user
      store.dispatch(authSlice.actions.setUser({ user: mockUser, userProfile: mockUserProfile }));
      
      const profileUpdate = {
        displayName: 'New Display Name',
        bio: 'New bio',
      };
      
      store.dispatch(authSlice.actions.updateUserProfile(profileUpdate));

      const state = store.getState().auth;
      expect(state.userProfile?.displayName).toBe('New Display Name');
      expect(state.userProfile?.bio).toBe('New bio');
      // Other fields should remain unchanged
      expect(state.userProfile?.userId).toBe(mockUserProfile.userId);
    });
  });

  describe('error handling', () => {
    it('should handle network errors', async () => {
      const credentials = {
        email: 'test@example.com',
        password: 'password123',
      };

      mockAuthService.signInWithEmail.mockRejectedValue(new Error('Network error'));

      await store.dispatch(signInWithEmail(credentials));

      const state = store.getState().auth;
      expect(state.error).toBe('Network error');
    });

    it('should handle timeout errors', async () => {
      const credentials = {
        email: 'test@example.com',
        password: 'password123',
      };

      mockAuthService.signInWithEmail.mockRejectedValue(new Error('Request timeout'));

      await store.dispatch(signInWithEmail(credentials));

      const state = store.getState().auth;
      expect(state.error).toBe('Request timeout');
    });

    it('should handle unknown errors', async () => {
      const credentials = {
        email: 'test@example.com',
        password: 'password123',
      };

      mockAuthService.signInWithEmail.mockRejectedValue('Unknown error');

      await store.dispatch(signInWithEmail(credentials));

      const state = store.getState().auth;
      expect(state.error).toBeTruthy();
    });
  });

  describe('state persistence', () => {
    it('should maintain state across actions', async () => {
      // Sign in
      const mockResult = {
        user: mockUser,
        userProfile: mockUserProfile,
      };

      mockAuthService.signInWithEmail.mockResolvedValue(mockResult);

      await store.dispatch(signInWithEmail({
        email: 'test@example.com',
        password: 'password123',
      }));

      // Update profile
      store.dispatch(authSlice.actions.updateUserProfile({
        displayName: 'Updated Name',
      }));

      // Clear error
      store.dispatch(authSlice.actions.clearError());

      const state = store.getState().auth;
      expect(state.isAuthenticated).toBe(true);
      expect(state.user).toEqual(mockUser);
      expect(state.userProfile?.displayName).toBe('Updated Name');
      expect(state.error).toBeNull();
    });
  });
});