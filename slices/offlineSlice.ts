import {createSlice, createAsyncThunk, PayloadAction} from '@reduxjs/toolkit';
import {
  NetworkStatus,
  SyncStatus,
  SyncResult,
  OfflineAction,
  OfflineActionStatus,
  OfflineSettings,
  OfflineMetrics,
  OfflineActionType,
  OfflineActionPriority,
} from '@types/index';
import OfflineManager from '@services/offline/OfflineManager';

interface OfflineState {
  // Network status
  networkStatus: NetworkStatus | null;
  isOnline: boolean;
  
  // Sync status
  syncStatus: SyncStatus;
  lastSyncTime: Date | null;
  syncInProgress: boolean;
  
  // Pending actions
  pendingActions: OfflineAction[];
  pendingActionsCount: number;
  
  // Offline settings
  offlineSettings: OfflineSettings | null;
  
  // Metrics
  offlineMetrics: OfflineMetrics | null;
  
  // Cache info
  cacheSize: number;
  
  // UI states
  loading: boolean;
  error: string | null;
  
  // Sync results
  lastSyncResult: SyncResult | null;
}

const initialState: OfflineState = {
  networkStatus: null,
  isOnline: false,
  syncStatus: SyncStatus.NEVER_SYNCED,
  lastSyncTime: null,
  syncInProgress: false,
  pendingActions: [],
  pendingActionsCount: 0,
  offlineSettings: null,
  offlineMetrics: null,
  cacheSize: 0,
  loading: false,
  error: null,
  lastSyncResult: null,
};

// Async thunks
export const initializeOfflineMode = createAsyncThunk(
  'offline/initialize',
  async () => {
    const offlineManager = OfflineManager.getInstance();
    await offlineManager.initialize();
    
    const [settings, metrics, pendingActions, cacheSize] = await Promise.all([
      offlineManager.getOfflineSettings(),
      offlineManager.getOfflineMetrics(),
      offlineManager.getPendingActions(),
      offlineManager.getCacheSize(),
    ]);

    return {
      settings,
      metrics,
      pendingActions,
      cacheSize,
      networkStatus: offlineManager.getNetworkStatus(),
      isOnline: offlineManager.isOnline(),
    };
  }
);

export const syncOfflineActions = createAsyncThunk(
  'offline/sync',
  async () => {
    const offlineManager = OfflineManager.getInstance();
    const result = await offlineManager.sync();
    
    const [pendingActions, metrics] = await Promise.all([
      offlineManager.getPendingActions(),
      offlineManager.getOfflineMetrics(),
    ]);

    return {
      syncResult: result,
      pendingActions,
      metrics,
    };
  }
);

export const queueOfflineAction = createAsyncThunk(
  'offline/queueAction',
  async ({
    type,
    payload,
    priority = OfflineActionPriority.MEDIUM,
    maxRetries = 3,
  }: {
    type: OfflineActionType;
    payload: any;
    priority?: OfflineActionPriority;
    maxRetries?: number;
  }) => {
    const offlineManager = OfflineManager.getInstance();
    const actionId = await offlineManager.queueAction(type, payload, priority, maxRetries);
    
    const pendingActions = await offlineManager.getPendingActions();
    
    return {
      actionId,
      pendingActions,
    };
  }
);

export const updateOfflineSettings = createAsyncThunk(
  'offline/updateSettings',
  async (settings: Partial<OfflineSettings>) => {
    const offlineManager = OfflineManager.getInstance();
    await offlineManager.updateOfflineSettings(settings);
    
    return await offlineManager.getOfflineSettings();
  }
);

export const clearOfflineCache = createAsyncThunk(
  'offline/clearCache',
  async () => {
    const offlineManager = OfflineManager.getInstance();
    await offlineManager.clearCache();
    
    const [cacheSize, metrics] = await Promise.all([
      offlineManager.getCacheSize(),
      offlineManager.getOfflineMetrics(),
    ]);

    return {
      cacheSize,
      metrics,
    };
  }
);

export const refreshOfflineMetrics = createAsyncThunk(
  'offline/refreshMetrics',
  async () => {
    const offlineManager = OfflineManager.getInstance();
    
    const [metrics, pendingActions, cacheSize] = await Promise.all([
      offlineManager.getOfflineMetrics(),
      offlineManager.getPendingActions(),
      offlineManager.getCacheSize(),
    ]);

    return {
      metrics,
      pendingActions,
      cacheSize,
    };
  }
);

// Specific offline action creators
export const createOpportunityOffline = createAsyncThunk(
  'offline/createOpportunity',
  async (opportunityData: any) => {
    const offlineManager = OfflineManager.getInstance();
    const actionId = await offlineManager.createOpportunityOffline(opportunityData);
    
    const pendingActions = await offlineManager.getPendingActions();
    
    return {
      actionId,
      pendingActions,
    };
  }
);

export const sendMessageOffline = createAsyncThunk(
  'offline/sendMessage',
  async (messageData: any) => {
    const offlineManager = OfflineManager.getInstance();
    const actionId = await offlineManager.sendMessageOffline(messageData);
    
    const pendingActions = await offlineManager.getPendingActions();
    
    return {
      actionId,
      pendingActions,
    };
  }
);

export const updateProfileOffline = createAsyncThunk(
  'offline/updateProfile',
  async (profileData: any) => {
    const offlineManager = OfflineManager.getInstance();
    const actionId = await offlineManager.updateProfileOffline(profileData);
    
    const pendingActions = await offlineManager.getPendingActions();
    
    return {
      actionId,
      pendingActions,
    };
  }
);

const offlineSlice = createSlice({
  name: 'offline',
  initialState,
  reducers: {
    updateNetworkStatus: (state, action: PayloadAction<NetworkStatus>) => {
      state.networkStatus = action.payload;
      state.isOnline = action.payload.isConnected;
    },
    updateSyncStatus: (state, action: PayloadAction<SyncStatus>) => {
      state.syncStatus = action.payload;
    },
    setSyncInProgress: (state, action: PayloadAction<boolean>) => {
      state.syncInProgress = action.payload;
    },
    updatePendingActionsCount: (state, action: PayloadAction<number>) => {
      state.pendingActionsCount = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    updateCacheSize: (state, action: PayloadAction<number>) => {
      state.cacheSize = action.payload;
    },
    addPendingAction: (state, action: PayloadAction<OfflineAction>) => {
      state.pendingActions.push(action.payload);
      state.pendingActionsCount = state.pendingActions.length;
    },
    updateActionStatus: (
      state,
      action: PayloadAction<{actionId: string; status: OfflineActionStatus; error?: string}>
    ) => {
      const {actionId, status, error} = action.payload;
      const actionIndex = state.pendingActions.findIndex(action => action.id === actionId);
      
      if (actionIndex !== -1) {
        state.pendingActions[actionIndex].status = status;
        if (error) {
          state.pendingActions[actionIndex].error = error;
        }
      }
    },
    removeAction: (state, action: PayloadAction<string>) => {
      state.pendingActions = state.pendingActions.filter(
        action => action.id !== action.payload
      );
      state.pendingActionsCount = state.pendingActions.length;
    },
  },
  extraReducers: (builder) => {
    // Initialize offline mode
    builder
      .addCase(initializeOfflineMode.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(initializeOfflineMode.fulfilled, (state, action) => {
        state.loading = false;
        state.offlineSettings = action.payload.settings;
        state.offlineMetrics = action.payload.metrics;
        state.pendingActions = action.payload.pendingActions;
        state.pendingActionsCount = action.payload.pendingActions.length;
        state.cacheSize = action.payload.cacheSize;
        state.networkStatus = action.payload.networkStatus;
        state.isOnline = action.payload.isOnline;
        state.syncStatus = action.payload.metrics.lastSyncTime.getTime() > 0 
          ? SyncStatus.SYNCED 
          : SyncStatus.NEVER_SYNCED;
        state.lastSyncTime = action.payload.metrics.lastSyncTime;
        state.error = null;
      })
      .addCase(initializeOfflineMode.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to initialize offline mode';
      });

    // Sync offline actions
    builder
      .addCase(syncOfflineActions.pending, (state) => {
        state.syncInProgress = true;
        state.syncStatus = SyncStatus.SYNCING;
        state.error = null;
      })
      .addCase(syncOfflineActions.fulfilled, (state, action) => {
        state.syncInProgress = false;
        state.lastSyncResult = action.payload.syncResult;
        state.pendingActions = action.payload.pendingActions;
        state.pendingActionsCount = action.payload.pendingActions.length;
        state.offlineMetrics = action.payload.metrics;
        state.lastSyncTime = action.payload.syncResult.timestamp;
        state.syncStatus = action.payload.syncResult.success 
          ? SyncStatus.SYNCED 
          : SyncStatus.SYNC_FAILED;
        state.error = null;
      })
      .addCase(syncOfflineActions.rejected, (state, action) => {
        state.syncInProgress = false;
        state.syncStatus = SyncStatus.SYNC_FAILED;
        state.error = action.error.message || 'Failed to sync offline actions';
      });

    // Queue offline action
    builder
      .addCase(queueOfflineAction.fulfilled, (state, action) => {
        state.pendingActions = action.payload.pendingActions;
        state.pendingActionsCount = action.payload.pendingActions.length;
      });

    // Update offline settings
    builder
      .addCase(updateOfflineSettings.fulfilled, (state, action) => {
        state.offlineSettings = action.payload;
      });

    // Clear cache
    builder
      .addCase(clearOfflineCache.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(clearOfflineCache.fulfilled, (state, action) => {
        state.loading = false;
        state.cacheSize = action.payload.cacheSize;
        state.offlineMetrics = action.payload.metrics;
        state.error = null;
      })
      .addCase(clearOfflineCache.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to clear cache';
      });

    // Refresh metrics
    builder
      .addCase(refreshOfflineMetrics.fulfilled, (state, action) => {
        state.offlineMetrics = action.payload.metrics;
        state.pendingActions = action.payload.pendingActions;
        state.pendingActionsCount = action.payload.pendingActions.length;
        state.cacheSize = action.payload.cacheSize;
      });

    // Specific offline actions
    builder
      .addCase(createOpportunityOffline.fulfilled, (state, action) => {
        state.pendingActions = action.payload.pendingActions;
        state.pendingActionsCount = action.payload.pendingActions.length;
      })
      .addCase(sendMessageOffline.fulfilled, (state, action) => {
        state.pendingActions = action.payload.pendingActions;
        state.pendingActionsCount = action.payload.pendingActions.length;
      })
      .addCase(updateProfileOffline.fulfilled, (state, action) => {
        state.pendingActions = action.payload.pendingActions;
        state.pendingActionsCount = action.payload.pendingActions.length;
      });
  },
});

export const {
  updateNetworkStatus,
  updateSyncStatus,
  setSyncInProgress,
  updatePendingActionsCount,
  clearError,
  updateCacheSize,
  addPendingAction,
  updateActionStatus,
  removeAction,
} = offlineSlice.actions;

export default offlineSlice.reducer;