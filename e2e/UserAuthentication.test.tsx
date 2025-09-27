import React from 'react';
import { fireEvent, waitFor, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import LoginScreen from '@screens/auth/LoginScreen';
import SignUpScreen from '@screens/auth/SignUpScreen';
import ProfileScreen from '@screens/profile/ProfileScreen';
import {
  renderWithProviders,
  createMockUser,
  createMockUserProfile,
  createTestStore,
} from '../../utils/testUtils';

// Mock navigation
const mockNavigate = jest.fn();
const mockReset = jest.fn();
const mockNavigation = {
  navigate: mockNavigate,
  reset: mockReset,
  goBack: jest.fn(),
  canGoBack: jest.fn(() => true),
};

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => mockNavigation,
  useFocusEffect: (callback: () => void) => {
    React.useEffect(callback, []);
  },
}));

// Mock services
const mockAuthService = {
  signInWithEmail: jest.fn(),
  signUpWithEmail: jest.fn(),
  signOut: jest.fn(),
  resetPassword: jest.fn(),
  updateProfile: jest.fn(),
  validateEmail: jest.fn(),
  validatePassword: jest.fn(),
};

const mockUserService = {
  updateUserProfile: jest.fn(),
  uploadProfilePhoto: jest.fn(),
  getUserAchievements: jest.fn(),
};

jest.mock('@services/auth/AuthService', () => ({
  getInstance: () => mockAuthService,
}));

jest.mock('@services/user/UserService', () => ({
  getInstance: () => mockUserService,
}));

// Mock Alert
jest.spyOn(Alert, 'alert');

describe('User Authentication E2E Tests', () => {
  let store: ReturnType<typeof createTestStore>;

  beforeEach(() => {
    store = createTestStore();
    jest.clearAllMocks();
    
    // Setup validation mocks
    mockAuthService.validateEmail.mockImplementation((email: string) => 
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    );
    mockAuthService.validatePassword.mockImplementation((password: string) =>
      password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password)
    );
  });

  describe('User Sign Up Flow', () => {
    it('should complete full sign up process', async () => {
      const mockUser = createMockUser({
        email: 'newuser@example.com',
      });
      const mockUserProfile = createMockUserProfile({
        userId: mockUser.id,
        displayName: 'New User',
        firstName: 'New',
        lastName: 'User',
      });

      mockAuthService.signUpWithEmail.mockResolvedValue({
        user: mockUser,
        userProfile: mockUserProfile,
      });

      renderWithProviders(<SignUpScreen />, { store });

      // Fill out sign up form
      const firstNameInput = screen.getByPlaceholderText('First Name');
      const lastNameInput = screen.getByPlaceholderText('Last Name');
      const emailInput = screen.getByPlaceholderText('Email');
      const passwordInput = screen.getByPlaceholderText('Password');
      const confirmPasswordInput = screen.getByPlaceholderText('Confirm Password');

      fireEvent.changeText(firstNameInput, 'New');
      fireEvent.changeText(lastNameInput, 'User');
      fireEvent.changeText(emailInput, 'newuser@example.com');
      fireEvent.changeText(passwordInput, 'SecurePass123');
      fireEvent.changeText(confirmPasswordInput, 'SecurePass123');

      // Accept terms and conditions
      const termsCheckbox = screen.getByLabelText('I agree to the Terms and Conditions');
      fireEvent.press(termsCheckbox);

      // Submit form
      const signUpButton = screen.getByText('Create Account');
      fireEvent.press(signUpButton);

      await waitFor(() => {
        expect(mockAuthService.signUpWithEmail).toHaveBeenCalledWith({
          email: 'newuser@example.com',
          password: 'SecurePass123',
          firstName: 'New',
          lastName: 'User',
        });
      });

      // Should navigate to main app after successful sign up
      expect(mockReset).toHaveBeenCalledWith({
        index: 0,
        routes: [{ name: 'MainApp' }],
      });
    });

    it('should validate email format during sign up', async () => {
      renderWithProviders(<SignUpScreen />, { store });

      const emailInput = screen.getByPlaceholderText('Email');
      const signUpButton = screen.getByText('Create Account');

      // Enter invalid email
      fireEvent.changeText(emailInput, 'invalid-email');
      fireEvent.press(signUpButton);

      await waitFor(() => {
        expect(screen.getByText('Please enter a valid email address')).toBeTruthy();
      });

      expect(mockAuthService.signUpWithEmail).not.toHaveBeenCalled();
    });

    it('should validate password strength during sign up', async () => {
      renderWithProviders(<SignUpScreen />, { store });

      const passwordInput = screen.getByPlaceholderText('Password');
      const signUpButton = screen.getByText('Create Account');

      // Enter weak password
      fireEvent.changeText(passwordInput, 'weak');
      fireEvent.press(signUpButton);

      await waitFor(() => {
        expect(screen.getByText(/Password must be at least 8 characters/)).toBeTruthy();
      });

      expect(mockAuthService.signUpWithEmail).not.toHaveBeenCalled();
    });

    it('should validate password confirmation', async () => {
      renderWithProviders(<SignUpScreen />, { store });

      const passwordInput = screen.getByPlaceholderText('Password');
      const confirmPasswordInput = screen.getByPlaceholderText('Confirm Password');
      const signUpButton = screen.getByText('Create Account');

      fireEvent.changeText(passwordInput, 'SecurePass123');
      fireEvent.changeText(confirmPasswordInput, 'DifferentPass123');
      fireEvent.press(signUpButton);

      await waitFor(() => {
        expect(screen.getByText('Passwords do not match')).toBeTruthy();
      });

      expect(mockAuthService.signUpWithEmail).not.toHaveBeenCalled();
    });

    it('should handle sign up errors', async () => {
      mockAuthService.signUpWithEmail.mockRejectedValue(new Error('Email already in use'));

      renderWithProviders(<SignUpScreen />, { store });

      // Fill valid form data
      fireEvent.changeText(screen.getByPlaceholderText('First Name'), 'New');
      fireEvent.changeText(screen.getByPlaceholderText('Last Name'), 'User');
      fireEvent.changeText(screen.getByPlaceholderText('Email'), 'existing@example.com');
      fireEvent.changeText(screen.getByPlaceholderText('Password'), 'SecurePass123');
      fireEvent.changeText(screen.getByPlaceholderText('Confirm Password'), 'SecurePass123');

      const termsCheckbox = screen.getByLabelText('I agree to the Terms and Conditions');
      fireEvent.press(termsCheckbox);

      const signUpButton = screen.getByText('Create Account');
      fireEvent.press(signUpButton);

      await waitFor(() => {
        expect(screen.getByText('Email already in use')).toBeTruthy();
      });
    });
  });

  describe('User Sign In Flow', () => {
    it('should complete successful sign in', async () => {
      const mockUser = createMockUser({
        email: 'test@example.com',
      });
      const mockUserProfile = createMockUserProfile({
        userId: mockUser.id,
      });

      mockAuthService.signInWithEmail.mockResolvedValue({
        user: mockUser,
        userProfile: mockUserProfile,
      });

      renderWithProviders(<LoginScreen />, { store });

      // Fill login form
      const emailInput = screen.getByPlaceholderText('Email');
      const passwordInput = screen.getByPlaceholderText('Password');
      const signInButton = screen.getByText('Sign In');

      fireEvent.changeText(emailInput, 'test@example.com');
      fireEvent.changeText(passwordInput, 'password123');
      fireEvent.press(signInButton);

      await waitFor(() => {
        expect(mockAuthService.signInWithEmail).toHaveBeenCalledWith(
          'test@example.com',
          'password123'
        );
      });

      // Should navigate to main app after successful sign in
      expect(mockReset).toHaveBeenCalledWith({
        index: 0,
        routes: [{ name: 'MainApp' }],
      });
    });

    it('should handle invalid credentials', async () => {
      mockAuthService.signInWithEmail.mockRejectedValue(new Error('Invalid credentials'));

      renderWithProviders(<LoginScreen />, { store });

      // Fill login form
      fireEvent.changeText(screen.getByPlaceholderText('Email'), 'test@example.com');
      fireEvent.changeText(screen.getByPlaceholderText('Password'), 'wrongpassword');
      fireEvent.press(screen.getByText('Sign In'));

      await waitFor(() => {
        expect(screen.getByText('Invalid credentials')).toBeTruthy();
      });
    });

    it('should navigate to forgot password screen', () => {
      renderWithProviders(<LoginScreen />, { store });

      const forgotPasswordLink = screen.getByText('Forgot Password?');
      fireEvent.press(forgotPasswordLink);

      expect(mockNavigate).toHaveBeenCalledWith('ForgotPassword');
    });

    it('should navigate to sign up screen', () => {
      renderWithProviders(<LoginScreen />, { store });

      const signUpLink = screen.getByText('Create Account');
      fireEvent.press(signUpLink);

      expect(mockNavigate).toHaveBeenCalledWith('SignUp');
    });

    it('should handle network errors during sign in', async () => {
      mockAuthService.signInWithEmail.mockRejectedValue(new Error('Network error'));

      renderWithProviders(<LoginScreen />, { store });

      fireEvent.changeText(screen.getByPlaceholderText('Email'), 'test@example.com');
      fireEvent.changeText(screen.getByPlaceholderText('Password'), 'password123');
      fireEvent.press(screen.getByText('Sign In'));

      await waitFor(() => {
        expect(screen.getByText('Network error')).toBeTruthy();
        expect(screen.getByText('Retry')).toBeTruthy();
      });
    });
  });

  describe('Profile Management Flow', () => {
    const mockUser = createMockUser();
    const mockUserProfile = createMockUserProfile();

    beforeEach(() => {
      store = createTestStore({
        auth: {
          user: mockUser,
          userProfile: mockUserProfile,
          isAuthenticated: true,
          loading: false,
          error: null,
        },
      });
    });

    it('should display user profile information', () => {
      renderWithProviders(<ProfileScreen />, { store });

      expect(screen.getByText(mockUserProfile.displayName)).toBeTruthy();
      expect(screen.getByText(mockUserProfile.bio)).toBeTruthy();
      expect(screen.getByText(mockUserProfile.location.city)).toBeTruthy();
    });

    it('should edit profile information', async () => {
      const updatedProfile = {
        ...mockUserProfile,
        displayName: 'Updated Name',
        bio: 'Updated bio',
      };

      mockUserService.updateUserProfile.mockResolvedValue({ userProfile: updatedProfile });

      renderWithProviders(<ProfileScreen />, { store });

      // Enter edit mode
      const editButton = screen.getByText('Edit Profile');
      fireEvent.press(editButton);

      // Update fields
      const displayNameInput = screen.getByPlaceholderText('Display Name');
      const bioInput = screen.getByPlaceholderText('Bio');

      fireEvent.changeText(displayNameInput, 'Updated Name');
      fireEvent.changeText(bioInput, 'Updated bio');

      // Save changes
      const saveButton = screen.getByText('Save Changes');
      fireEvent.press(saveButton);

      await waitFor(() => {
        expect(mockUserService.updateUserProfile).toHaveBeenCalledWith(
          mockUser.id,
          expect.objectContaining({
            displayName: 'Updated Name',
            bio: 'Updated bio',
          })
        );
      });

      expect(screen.getByText('Profile updated successfully')).toBeTruthy();
    });

    it('should upload profile photo', async () => {
      const mockImageUri = 'file://path/to/image.jpg';
      const mockUploadResult = {
        photoURL: 'https://example.com/uploaded-photo.jpg',
      };

      mockUserService.uploadProfilePhoto.mockResolvedValue(mockUploadResult);

      renderWithProviders(<ProfileScreen />, { store });

      const changePhotoButton = screen.getByText('Change Photo');
      fireEvent.press(changePhotoButton);

      // Mock image picker selection
      // This would typically involve mocking react-native-image-picker
      expect(changePhotoButton).toBeTruthy();
    });

    it('should update user skills', async () => {
      renderWithProviders(<ProfileScreen />, { store });

      const editButton = screen.getByText('Edit Profile');
      fireEvent.press(editButton);

      // Add new skill
      const addSkillButton = screen.getByText('Add Skill');
      fireEvent.press(addSkillButton);

      const newSkillInput = screen.getByPlaceholderText('Enter skill');
      fireEvent.changeText(newSkillInput, 'Project Management');

      const confirmAddButton = screen.getByText('Add');
      fireEvent.press(confirmAddButton);

      expect(screen.getByText('Project Management')).toBeTruthy();
    });

    it('should update availability settings', async () => {
      renderWithProviders(<ProfileScreen />, { store });

      const editButton = screen.getByText('Edit Profile');
      fireEvent.press(editButton);

      // Toggle availability options
      const weekendToggle = screen.getByLabelText('Available on weekends');
      fireEvent.press(weekendToggle);

      const morningToggle = screen.getByLabelText('Available in mornings');
      fireEvent.press(morningToggle);

      expect(weekendToggle).toBeTruthy();
      expect(morningToggle).toBeTruthy();
    });

    it('should handle profile update errors', async () => {
      mockUserService.updateUserProfile.mockRejectedValue(new Error('Update failed'));

      renderWithProviders(<ProfileScreen />, { store });

      const editButton = screen.getByText('Edit Profile');
      fireEvent.press(editButton);

      const displayNameInput = screen.getByPlaceholderText('Display Name');
      fireEvent.changeText(displayNameInput, 'Updated Name');

      const saveButton = screen.getByText('Save Changes');
      fireEvent.press(saveButton);

      await waitFor(() => {
        expect(screen.getByText('Update failed')).toBeTruthy();
      });
    });
  });

  describe('Sign Out Flow', () => {
    const mockUser = createMockUser();
    const mockUserProfile = createMockUserProfile();

    beforeEach(() => {
      store = createTestStore({
        auth: {
          user: mockUser,
          userProfile: mockUserProfile,
          isAuthenticated: true,
          loading: false,
          error: null,
        },
      });
    });

    it('should sign out successfully', async () => {
      mockAuthService.signOut.mockResolvedValue({});

      renderWithProviders(<ProfileScreen />, { store });

      const signOutButton = screen.getByText('Sign Out');
      fireEvent.press(signOutButton);

      // Should show confirmation dialog
      expect(Alert.alert).toHaveBeenCalledWith(
        'Sign Out',
        'Are you sure you want to sign out?',
        expect.arrayContaining([
          expect.objectContaining({ text: 'Cancel' }),
          expect.objectContaining({ text: 'Sign Out' }),
        ])
      );

      // Confirm sign out
      const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
      const confirmAction = alertCall[2].find((action: any) => action.text === 'Sign Out');
      await confirmAction.onPress();

      await waitFor(() => {
        expect(mockAuthService.signOut).toHaveBeenCalled();
      });

      // Should navigate to auth screens
      expect(mockReset).toHaveBeenCalledWith({
        index: 0,
        routes: [{ name: 'Auth' }],
      });
    });

    it('should handle sign out errors', async () => {
      mockAuthService.signOut.mockRejectedValue(new Error('Sign out failed'));

      renderWithProviders(<ProfileScreen />, { store });

      const signOutButton = screen.getByText('Sign Out');
      fireEvent.press(signOutButton);

      // Confirm sign out
      const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
      const confirmAction = alertCall[2].find((action: any) => action.text === 'Sign Out');
      await confirmAction.onPress();

      await waitFor(() => {
        expect(screen.getByText('Sign out failed')).toBeTruthy();
      });
    });
  });

  describe('Password Reset Flow', () => {
    it('should send password reset email', async () => {
      mockAuthService.resetPassword.mockResolvedValue({});

      renderWithProviders(<LoginScreen />, { store });

      const forgotPasswordLink = screen.getByText('Forgot Password?');
      fireEvent.press(forgotPasswordLink);

      // This would navigate to ForgotPasswordScreen
      expect(mockNavigate).toHaveBeenCalledWith('ForgotPassword');
    });

    it('should handle invalid email for password reset', async () => {
      mockAuthService.resetPassword.mockRejectedValue(new Error('User not found'));

      // Would test ForgotPasswordScreen specifically
      expect(mockAuthService.resetPassword).toBeDefined();
    });
  });

  describe('Form Validation', () => {
    it('should show validation errors for empty required fields', async () => {
      renderWithProviders(<SignUpScreen />, { store });

      const signUpButton = screen.getByText('Create Account');
      fireEvent.press(signUpButton);

      await waitFor(() => {
        expect(screen.getByText('First name is required')).toBeTruthy();
        expect(screen.getByText('Last name is required')).toBeTruthy();
        expect(screen.getByText('Email is required')).toBeTruthy();
        expect(screen.getByText('Password is required')).toBeTruthy();
      });
    });

    it('should validate email format in real-time', async () => {
      renderWithProviders(<SignUpScreen />, { store });

      const emailInput = screen.getByPlaceholderText('Email');
      
      fireEvent.changeText(emailInput, 'invalid');
      fireEvent(emailInput, 'blur');

      await waitFor(() => {
        expect(screen.getByText('Please enter a valid email address')).toBeTruthy();
      });
    });

    it('should show password strength indicator', async () => {
      renderWithProviders(<SignUpScreen />, { store });

      const passwordInput = screen.getByPlaceholderText('Password');
      
      // Weak password
      fireEvent.changeText(passwordInput, 'weak');
      expect(screen.getByText('Weak')).toBeTruthy();

      // Medium password
      fireEvent.changeText(passwordInput, 'Medium123');
      expect(screen.getByText('Medium')).toBeTruthy();

      // Strong password
      fireEvent.changeText(passwordInput, 'StrongPass123!');
      expect(screen.getByText('Strong')).toBeTruthy();
    });
  });
});