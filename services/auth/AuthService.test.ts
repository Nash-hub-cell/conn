import AuthService from '@services/auth/AuthService';
import { User } from '@types/index';
import { mockApiResponse, mockApiError } from '../../utils/testUtils';

// Mock Firebase
const mockAuth = {
  signInWithEmailAndPassword: jest.fn(),
  createUserWithEmailAndPassword: jest.fn(),
  signOut: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
  currentUser: null,
};

const mockFirestore = {
  collection: jest.fn(() => ({
    doc: jest.fn(() => ({
      set: jest.fn(),
      get: jest.fn(),
      update: jest.fn(),
    })),
  })),
};

jest.mock('@react-native-firebase/auth', () => () => mockAuth);
jest.mock('@react-native-firebase/firestore', () => () => mockFirestore);

describe('AuthService', () => {
  let authService: AuthService;

  beforeEach(() => {
    authService = AuthService.getInstance();
    jest.clearAllMocks();
  });

  describe('signInWithEmail', () => {
    it('should sign in user with valid credentials', async () => {
      const mockUser = {
        uid: 'test-uid',
        email: 'test@example.com',
        displayName: 'Test User',
      };

      const mockUserDoc = {
        exists: true,
        data: () => ({
          id: 'test-uid',
          email: 'test@example.com',
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      };

      mockAuth.signInWithEmailAndPassword.mockResolvedValue({
        user: mockUser,
      });

      mockFirestore.collection().doc().get.mockResolvedValue(mockUserDoc);

      const result = await authService.signInWithEmail('test@example.com', 'password123');

      expect(mockAuth.signInWithEmailAndPassword).toHaveBeenCalledWith(
        'test@example.com',
        'password123'
      );
      expect(result.user).toBeDefined();
      expect(result.user?.email).toBe('test@example.com');
    });

    it('should throw error for invalid credentials', async () => {
      const error = new Error('Invalid credentials');
      mockAuth.signInWithEmailAndPassword.mockRejectedValue(error);

      await expect(
        authService.signInWithEmail('test@example.com', 'wrongpassword')
      ).rejects.toThrow('Invalid credentials');
    });

    it('should handle user document not found', async () => {
      const mockUser = {
        uid: 'test-uid',
        email: 'test@example.com',
      };

      mockAuth.signInWithEmailAndPassword.mockResolvedValue({
        user: mockUser,
      });

      mockFirestore.collection().doc().get.mockResolvedValue({
        exists: false,
      });

      await expect(
        authService.signInWithEmail('test@example.com', 'password123')
      ).rejects.toThrow('User profile not found');
    });
  });

  describe('signUpWithEmail', () => {
    it('should create new user account', async () => {
      const mockUser = {
        uid: 'test-uid',
        email: 'test@example.com',
      };

      const userData = {
        email: 'test@example.com',
        password: 'password123',
        firstName: 'Test',
        lastName: 'User',
      };

      mockAuth.createUserWithEmailAndPassword.mockResolvedValue({
        user: mockUser,
      });

      mockFirestore.collection().doc().set.mockResolvedValue({});

      const result = await authService.signUpWithEmail(userData);

      expect(mockAuth.createUserWithEmailAndPassword).toHaveBeenCalledWith(
        userData.email,
        userData.password
      );
      expect(mockFirestore.collection().doc().set).toHaveBeenCalled();
      expect(result.user).toBeDefined();
      expect(result.user?.email).toBe('test@example.com');
    });

    it('should throw error for weak password', async () => {
      const error = new Error('Password is too weak');
      mockAuth.createUserWithEmailAndPassword.mockRejectedValue(error);

      const userData = {
        email: 'test@example.com',
        password: '123',
        firstName: 'Test',
        lastName: 'User',
      };

      await expect(authService.signUpWithEmail(userData)).rejects.toThrow(
        'Password is too weak'
      );
    });

    it('should throw error for existing email', async () => {
      const error = new Error('Email already in use');
      mockAuth.createUserWithEmailAndPassword.mockRejectedValue(error);

      const userData = {
        email: 'existing@example.com',
        password: 'password123',
        firstName: 'Test',
        lastName: 'User',
      };

      await expect(authService.signUpWithEmail(userData)).rejects.toThrow(
        'Email already in use'
      );
    });
  });

  describe('signOut', () => {
    it('should sign out current user', async () => {
      mockAuth.signOut.mockResolvedValue({});

      await authService.signOut();

      expect(mockAuth.signOut).toHaveBeenCalled();
    });

    it('should handle sign out errors', async () => {
      const error = new Error('Sign out failed');
      mockAuth.signOut.mockRejectedValue(error);

      await expect(authService.signOut()).rejects.toThrow('Sign out failed');
    });
  });

  describe('resetPassword', () => {
    it('should send password reset email', async () => {
      mockAuth.sendPasswordResetEmail.mockResolvedValue({});

      await authService.resetPassword('test@example.com');

      expect(mockAuth.sendPasswordResetEmail).toHaveBeenCalledWith('test@example.com');
    });

    it('should throw error for invalid email', async () => {
      const error = new Error('Invalid email address');
      mockAuth.sendPasswordResetEmail.mockRejectedValue(error);

      await expect(authService.resetPassword('invalid-email')).rejects.toThrow(
        'Invalid email address'
      );
    });
  });

  describe('getCurrentUser', () => {
    it('should return current user when authenticated', () => {
      const mockUser = {
        uid: 'test-uid',
        email: 'test@example.com',
      };

      mockAuth.currentUser = mockUser;

      const user = authService.getCurrentUser();

      expect(user).toBe(mockUser);
    });

    it('should return null when not authenticated', () => {
      mockAuth.currentUser = null;

      const user = authService.getCurrentUser();

      expect(user).toBeNull();
    });
  });

  describe('validateEmail', () => {
    it('should return true for valid email', () => {
      const isValid = authService.validateEmail('test@example.com');
      expect(isValid).toBe(true);
    });

    it('should return false for invalid email', () => {
      const invalidEmails = [
        'invalid-email',
        '@example.com',
        'test@',
        'test.example.com',
        '',
      ];

      invalidEmails.forEach(email => {
        const isValid = authService.validateEmail(email);
        expect(isValid).toBe(false);
      });
    });
  });

  describe('validatePassword', () => {
    it('should return true for strong password', () => {
      const strongPasswords = [
        'Password123!',
        'MySecure@Pass1',
        'StrongP@ssw0rd',
      ];

      strongPasswords.forEach(password => {
        const isValid = authService.validatePassword(password);
        expect(isValid).toBe(true);
      });
    });

    it('should return false for weak password', () => {
      const weakPasswords = [
        '123',
        'password',
        'PASSWORD',
        '12345678',
        'Pass123',
        'password!',
      ];

      weakPasswords.forEach(password => {
        const isValid = authService.validatePassword(password);
        expect(isValid).toBe(false);
      });
    });
  });
});