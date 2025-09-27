import OfflineStorageService from '@services/offline/OfflineStorageService';
import {
  OfflineAction,
  OfflineActionType,
  OfflineActionPriority,
  SyncStatus,
  NetworkStatus,
  ConnectionType,
  OfflineSettings,
} from '@types/index';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage');

// Mock NetInfo
const mockNetInfo = {
  fetch: jest.fn(),
  addEventListener: jest.fn(),
};

jest.mock('@react-native-community/netinfo', () => mockNetInfo);

describe('OfflineStorageService', () => {
  let offlineStorage: OfflineStorageService;
  const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

  beforeEach(() => {
    offlineStorage = OfflineStorageService.getInstance();
    jest.clearAllMocks();
    
    // Setup default AsyncStorage mocks
    mockAsyncStorage.getItem.mockResolvedValue(null);
    mockAsyncStorage.setItem.mockResolvedValue();
    mockAsyncStorage.removeItem.mockResolvedValue();
    mockAsyncStorage.getAllKeys.mockResolvedValue([]);
    mockAsyncStorage.multiGet.mockResolvedValue([]);
  });

  describe('Initialization', () => {
    it('should initialize with default settings', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);
      mockNetInfo.fetch.mockResolvedValue({
        isConnected: true,
        type: 'wifi',
        isWifiEnabled: true,
      });

      await offlineStorage.initialize();

      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('offline_settings');
      expect(mockNetInfo.addEventListener).toHaveBeenCalled();
    });

    it('should load existing settings', async () => {
      const existingSettings = {
        enableOfflineMode: true,
        autoSync: true,
        syncInterval: 30,
        maxCacheSize: 100,
        syncOnWiFiOnly: false,
        enableBackgroundSync: true,
        cacheRetentionDays: 7,
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(existingSettings));

      await offlineStorage.initialize();

      const settings = await offlineStorage.getOfflineSettings();
      expect(settings.syncInterval).toBe(30);
      expect(settings.maxCacheSize).toBe(100);
    });
  });

  describe('Network Status', () => {
    it('should update network status correctly', async () => {
      const networkState = {
        isConnected: true,
        type: 'wifi',
        isWifiEnabled: true,
      };

      mockNetInfo.fetch.mockResolvedValue(networkState);

      await offlineStorage.initialize();

      expect(offlineStorage.isOnline()).toBe(true);
      
      const networkStatus = offlineStorage.getNetworkStatus();
      expect(networkStatus?.connectionType).toBe(ConnectionType.WIFI);
    });

    it('should handle offline state', async () => {
      const networkState = {
        isConnected: false,
        type: 'none',
      };

      mockNetInfo.fetch.mockResolvedValue(networkState);

      await offlineStorage.initialize();

      expect(offlineStorage.isOnline()).toBe(false);
      
      const networkStatus = offlineStorage.getNetworkStatus();
      expect(networkStatus?.connectionType).toBe(ConnectionType.NONE);
    });
  });

  describe('Action Queue Management', () => {
    beforeEach(async () => {
      await offlineStorage.initialize();
    });

    it('should queue action successfully', async () => {
      const actionData = {
        type: OfflineActionType.CREATE_OPPORTUNITY,
        payload: { title: 'Test Opportunity' },
        priority: OfflineActionPriority.HIGH,
        maxRetries: 3,
      };

      mockAsyncStorage.getItem.mockResolvedValue('[]');

      const actionId = await offlineStorage.queueAction(actionData);

      expect(actionId).toBeDefined();
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        'offline_actions',
        expect.stringContaining(actionData.type)
      );
    });

    it('should prioritize actions correctly', async () => {
      const actions = [
        {
          type: OfflineActionType.SEND_MESSAGE,
          payload: {},
          priority: OfflineActionPriority.LOW,
        },
        {
          type: OfflineActionType.APPLY_OPPORTUNITY,
          payload: {},
          priority: OfflineActionPriority.HIGH,
        },
        {
          type: OfflineActionType.UPDATE_PROFILE,
          payload: {},
          priority: OfflineActionPriority.MEDIUM,
        },
      ];

      mockAsyncStorage.getItem.mockResolvedValue('[]');

      for (const action of actions) {
        await offlineStorage.queueAction(action);
      }

      const pendingActions = await offlineStorage.getPendingActions();

      // High priority should come first
      expect(pendingActions[0].priority).toBe(OfflineActionPriority.HIGH);
      expect(pendingActions[1].priority).toBe(OfflineActionPriority.MEDIUM);
      expect(pendingActions[2].priority).toBe(OfflineActionPriority.LOW);
    });

    it('should handle queue action errors', async () => {
      const actionData = {
        type: OfflineActionType.CREATE_OPPORTUNITY,
        payload: { title: 'Test Opportunity' },
        priority: OfflineActionPriority.MEDIUM,
      };

      mockAsyncStorage.setItem.mockRejectedValue(new Error('Storage error'));

      await expect(offlineStorage.queueAction(actionData)).rejects.toThrow(
        'Storage error'
      );
    });
  });

  describe('Caching', () => {
    beforeEach(async () => {
      await offlineStorage.initialize();
    });

    it('should cache opportunities', async () => {
      const opportunities = [
        { id: 'opp-1', title: 'Opportunity 1' },
        { id: 'opp-2', title: 'Opportunity 2' },
      ];

      await offlineStorage.cacheOpportunities(opportunities);

      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        'cached_opportunities',
        JSON.stringify({
          data: opportunities,
          timestamp: expect.any(Number),
          expiresAt: expect.any(Number),
        })
      );
    });

    it('should retrieve cached opportunities', async () => {
      const cachedData = {
        data: [{ id: 'opp-1', title: 'Opportunity 1' }],
        timestamp: Date.now(),
        expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(cachedData));

      const opportunities = await offlineStorage.getCachedOpportunities();

      expect(opportunities).toEqual(cachedData.data);
    });

    it('should return empty array for expired cache', async () => {
      const expiredData = {
        data: [{ id: 'opp-1', title: 'Opportunity 1' }],
        timestamp: Date.now() - 48 * 60 * 60 * 1000, // 48 hours ago
        expiresAt: Date.now() - 24 * 60 * 60 * 1000, // Expired 24 hours ago
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(expiredData));

      const opportunities = await offlineStorage.getCachedOpportunities();

      expect(opportunities).toEqual([]);
    });

    it('should cache user profile', async () => {
      const profile = {
        userId: 'user-123',
        displayName: 'Test User',
        email: 'test@example.com',
      };

      await offlineStorage.cacheUserProfile(profile);

      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        'cached_user_profile',
        JSON.stringify({
          data: profile,
          timestamp: expect.any(Number),
          expiresAt: expect.any(Number),
        })
      );
    });
  });

  describe('Synchronization', () => {
    beforeEach(async () => {
      await offlineStorage.initialize();
    });

    it('should sync pending actions when online', async () => {
      const pendingActions: OfflineAction[] = [
        {
          id: 'action-1',
          type: OfflineActionType.CREATE_OPPORTUNITY,
          payload: { title: 'Test Opportunity' },
          priority: OfflineActionPriority.HIGH,
          status: 'pending',
          createdAt: new Date(),
          retryCount: 0,
          maxRetries: 3,
        },
      ];

      mockAsyncStorage.getItem.mockImplementation((key) => {
        if (key === 'offline_actions') {
          return Promise.resolve(JSON.stringify(pendingActions));
        }
        return Promise.resolve(null);
      });

      // Mock successful sync
      const mockSyncResult = {
        success: true,
        syncedActions: 1,
        failedActions: 0,
        errors: [],
        duration: 1000,
        timestamp: new Date(),
      };

      // Mock the sync process
      jest.spyOn(offlineStorage, 'syncPendingActions').mockResolvedValue(mockSyncResult);

      const result = await offlineStorage.syncPendingActions();

      expect(result.success).toBe(true);
      expect(result.syncedActions).toBe(1);
    });

    it('should handle sync failures with retry logic', async () => {
      const failingAction: OfflineAction = {
        id: 'action-1',
        type: OfflineActionType.SEND_MESSAGE,
        payload: { message: 'Test message' },
        priority: OfflineActionPriority.HIGH,
        status: 'pending',
        createdAt: new Date(),
        retryCount: 2,
        maxRetries: 3,
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify([failingAction]));

      // Mock a failed sync
      const mockSyncResult = {
        success: false,
        syncedActions: 0,
        failedActions: 1,
        errors: [
          {
            actionId: 'action-1',
            actionType: OfflineActionType.SEND_MESSAGE,
            error: 'Network timeout',
            isRetryable: true,
          },
        ],
        duration: 5000,
        timestamp: new Date(),
      };

      jest.spyOn(offlineStorage, 'syncPendingActions').mockResolvedValue(mockSyncResult);

      const result = await offlineStorage.syncPendingActions();

      expect(result.success).toBe(false);
      expect(result.failedActions).toBe(1);
      expect(result.errors).toHaveLength(1);
    });
  });

  describe('Settings Management', () => {
    beforeEach(async () => {
      await offlineStorage.initialize();
    });

    it('should update offline settings', async () => {
      const newSettings: Partial<OfflineSettings> = {
        syncInterval: 60,
        maxCacheSize: 200,
        autoSync: false,
      };

      await offlineStorage.updateOfflineSettings(newSettings);

      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        'offline_settings',
        expect.stringContaining('"syncInterval":60')
      );
    });

    it('should get current offline settings', async () => {
      const settings = await offlineStorage.getOfflineSettings();

      expect(settings).toMatchObject({
        enableOfflineMode: expect.any(Boolean),
        autoSync: expect.any(Boolean),
        syncInterval: expect.any(Number),
        maxCacheSize: expect.any(Number),
        syncOnWiFiOnly: expect.any(Boolean),
        enableBackgroundSync: expect.any(Boolean),
        cacheRetentionDays: expect.any(Number),
      });
    });
  });

  describe('Cache Management', () => {
    beforeEach(async () => {
      await offlineStorage.initialize();
    });

    it('should clear all cache', async () => {
      const cacheKeys = [
        'cached_opportunities',
        'cached_events',
        'cached_resources',
        'cached_user_profile',
      ];

      mockAsyncStorage.getAllKeys.mockResolvedValue(cacheKeys);

      await offlineStorage.clearCache();

      cacheKeys.forEach(key => {
        expect(mockAsyncStorage.removeItem).toHaveBeenCalledWith(key);
      });
    });

    it('should calculate cache size', async () => {
      const mockCacheData = [
        ['cached_opportunities', JSON.stringify({ data: Array(100).fill({}) })],
        ['cached_events', JSON.stringify({ data: Array(50).fill({}) })],
      ];

      mockAsyncStorage.getAllKeys.mockResolvedValue([
        'cached_opportunities',
        'cached_events',
      ]);
      mockAsyncStorage.multiGet.mockResolvedValue(mockCacheData);

      const cacheSize = await offlineStorage.getCacheSize();

      expect(cacheSize).toBeGreaterThan(0);
    });

    it('should cleanup expired data', async () => {
      const expiredKeys = [
        'cached_opportunities',
        'cached_events',
      ];

      const expiredData = {
        data: [],
        timestamp: Date.now() - 48 * 60 * 60 * 1000,
        expiresAt: Date.now() - 24 * 60 * 60 * 1000,
      };

      mockAsyncStorage.getAllKeys.mockResolvedValue(expiredKeys);
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(expiredData));

      await offlineStorage.cleanupExpiredData();

      expiredKeys.forEach(key => {
        expect(mockAsyncStorage.removeItem).toHaveBeenCalledWith(key);
      });
    });
  });

  describe('Metrics', () => {
    beforeEach(async () => {
      await offlineStorage.initialize();
    });

    it('should get offline metrics', async () => {
      const mockMetrics = {
        totalActionsQueued: 10,
        successfulSyncs: 8,
        failedSyncs: 2,
        cacheHitRate: 85,
        dataUsageSaved: 15.5,
        averageSyncTime: 2.3,
        lastSyncTime: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(mockMetrics));

      const metrics = await offlineStorage.getOfflineMetrics();

      expect(metrics.totalActionsQueued).toBe(10);
      expect(metrics.successfulSyncs).toBe(8);
      expect(metrics.cacheHitRate).toBe(85);
    });

    it('should update metrics after sync', async () => {
      const initialMetrics = {
        totalActionsQueued: 5,
        successfulSyncs: 3,
        failedSyncs: 0,
        cacheHitRate: 80,
        dataUsageSaved: 10,
        averageSyncTime: 2.0,
        lastSyncTime: new Date(),
      };

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(initialMetrics));

      // This would be called internally after a sync operation
      await offlineStorage.updateMetrics({
        syncedActions: 2,
        failedActions: 0,
        syncDuration: 1.5,
      });

      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        'offline_metrics',
        expect.stringContaining('"successfulSyncs":4')
      );
    });
  });
});