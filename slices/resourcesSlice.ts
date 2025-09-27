import {createSlice, createAsyncThunk, PayloadAction} from '@reduxjs/toolkit';
import {SharedResource, ResourceFilter, PaginatedResponse, CreateResourceData} from '@types/index';
import firestore from '@react-native-firebase/firestore';
import {COLLECTIONS} from '@services/firebase/config';

interface ResourcesState {
  resources: SharedResource[];
  myResources: SharedResource[];
  borrowedResources: SharedResource[];
  currentResource: SharedResource | null;
  loading: boolean;
  myResourcesLoading: boolean;
  borrowedLoading: boolean;
  createLoading: boolean;
  error: string | null;
  filter: ResourceFilter;
  pagination: {
    page: number;
    pageSize: number;
    hasMore: boolean;
    totalCount: number;
  };
}

const initialState: ResourcesState = {
  resources: [],
  myResources: [],
  borrowedResources: [],
  currentResource: null,
  loading: false,
  myResourcesLoading: false,
  borrowedLoading: false,
  createLoading: false,
  error: null,
  filter: {},
  pagination: {
    page: 1,
    pageSize: 20,
    hasMore: true,
    totalCount: 0,
  },
};

// Async thunks
export const fetchResources = createAsyncThunk(
  'resources/fetchResources',
  async ({
    filter,
    page = 1,
    pageSize = 20,
  }: {
    filter?: ResourceFilter;
    page?: number;
    pageSize?: number;
  }) => {
    let query = firestore()
      .collection(COLLECTIONS.RESOURCES)
      .orderBy('createdAt', 'desc')
      .limit(pageSize);

    if (page > 1) {
      query = query.offset((page - 1) * pageSize);
    }

    // Apply filters
    if (filter?.category) {
      query = query.where('category', '==', filter.category);
    }

    if (filter?.isAvailable !== undefined) {
      query = query.where('isAvailable', '==', filter.isAvailable);
    }

    if (filter?.condition) {
      query = query.where('condition', '==', filter.condition);
    }

    const snapshot = await query.get();
    const resources = snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
    })) as SharedResource[];

    // Get total count
    const totalSnapshot = await firestore()
      .collection(COLLECTIONS.RESOURCES)
      .get();

    return {
      resources,
      totalCount: totalSnapshot.size,
      page,
      pageSize,
      hasMore: resources.length === pageSize,
    };
  }
);

export const fetchMyResources = createAsyncThunk(
  'resources/fetchMyResources',
  async (userId: string) => {
    const snapshot = await firestore()
      .collection(COLLECTIONS.RESOURCES)
      .where('ownerId', '==', userId)
      .orderBy('createdAt', 'desc')
      .get();

    return snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
    })) as SharedResource[];
  }
);

export const fetchBorrowedResources = createAsyncThunk(
  'resources/fetchBorrowedResources',
  async (userId: string) => {
    const snapshot = await firestore()
      .collection(COLLECTIONS.RESOURCES)
      .where('currentBorrowerId', '==', userId)
      .orderBy('createdAt', 'desc')
      .get();

    return snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
    })) as SharedResource[];
  }
);

export const fetchResourceById = createAsyncThunk(
  'resources/fetchResourceById',
  async (resourceId: string) => {
    const doc = await firestore()
      .collection(COLLECTIONS.RESOURCES)
      .doc(resourceId)
      .get();

    if (doc.exists) {
      return {
        ...doc.data(),
        id: doc.id,
      } as SharedResource;
    }
    throw new Error('Resource not found');
  }
);

export const createResource = createAsyncThunk(
  'resources/createResource',
  async (resourceData: CreateResourceData) => {
    const docRef = await firestore()
      .collection(COLLECTIONS.RESOURCES)
      .add({
        ...resourceData,
        isAvailable: true,
        currentBorrowerId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

    const doc = await docRef.get();
    return {
      ...doc.data(),
      id: doc.id,
    } as SharedResource;
  }
);

export const requestResource = createAsyncThunk(
  'resources/requestResource',
  async ({resourceId, requesterId}: {resourceId: string; requesterId: string}) => {
    // Create a request document
    await firestore()
      .collection('resourceRequests')
      .add({
        resourceId,
        requesterId,
        status: 'pending',
        createdAt: new Date(),
      });

    return {resourceId, requesterId};
  }
);

export const approveResourceRequest = createAsyncThunk(
  'resources/approveResourceRequest',
  async ({resourceId, borrowerId, returnDate}: {
    resourceId: string;
    borrowerId: string;
    returnDate?: Date;
  }) => {
    await firestore()
      .collection(COLLECTIONS.RESOURCES)
      .doc(resourceId)
      .update({
        isAvailable: false,
        currentBorrowerId: borrowerId,
        returnDate: returnDate || null,
        updatedAt: new Date(),
      });

    return {resourceId, borrowerId, returnDate};
  }
);

export const returnResource = createAsyncThunk(
  'resources/returnResource',
  async ({resourceId, borrowerId}: {resourceId: string; borrowerId: string}) => {
    await firestore()
      .collection(COLLECTIONS.RESOURCES)
      .doc(resourceId)
      .update({
        isAvailable: true,
        currentBorrowerId: null,
        returnDate: null,
        updatedAt: new Date(),
      });

    return {resourceId, borrowerId};
  }
);

export const updateResource = createAsyncThunk(
  'resources/updateResource',
  async ({
    resourceId,
    updates,
  }: {
    resourceId: string;
    updates: Partial<SharedResource>;
  }) => {
    await firestore()
      .collection(COLLECTIONS.RESOURCES)
      .doc(resourceId)
      .update({
        ...updates,
        updatedAt: new Date(),
      });

    return {resourceId, updates};
  }
);

export const deleteResource = createAsyncThunk(
  'resources/deleteResource',
  async (resourceId: string) => {
    await firestore()
      .collection(COLLECTIONS.RESOURCES)
      .doc(resourceId)
      .delete();

    return resourceId;
  }
);

export const reportResource = createAsyncThunk(
  'resources/reportResource',
  async ({
    resourceId,
    reporterId,
    reason,
  }: {
    resourceId: string;
    reporterId: string;
    reason: string;
  }) => {
    await firestore()
      .collection('reports')
      .add({
        type: 'resource',
        targetId: resourceId,
        reporterId,
        reason,
        status: 'pending',
        createdAt: new Date(),
      });

    return {resourceId, reporterId, reason};
  }
);

const resourcesSlice = createSlice({
  name: 'resources',
  initialState,
  reducers: {
    setResourceFilter: (state, action: PayloadAction<ResourceFilter>) => {
      state.filter = action.payload;
    },
    clearResourceFilter: (state) => {
      state.filter = {};
    },
    setCurrentResource: (state, action: PayloadAction<SharedResource | null>) => {
      state.currentResource = action.payload;
    },
    clearResourceError: (state) => {
      state.error = null;
    },
    resetResourcePagination: (state) => {
      state.pagination = {
        page: 1,
        pageSize: 20,
        hasMore: true,
        totalCount: 0,
      };
    },
  },
  extraReducers: (builder) => {
    // Fetch resources
    builder
      .addCase(fetchResources.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchResources.fulfilled, (state, action) => {
        state.loading = false;
        const {resources, totalCount, page, pageSize, hasMore} = action.payload;
        
        if (page === 1) {
          state.resources = resources;
        } else {
          state.resources = [...state.resources, ...resources];
        }
        
        state.pagination = {
          page,
          pageSize,
          hasMore,
          totalCount,
        };
        state.error = null;
      })
      .addCase(fetchResources.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch resources';
      });

    // Fetch my resources
    builder
      .addCase(fetchMyResources.pending, (state) => {
        state.myResourcesLoading = true;
        state.error = null;
      })
      .addCase(fetchMyResources.fulfilled, (state, action) => {
        state.myResourcesLoading = false;
        state.myResources = action.payload;
        state.error = null;
      })
      .addCase(fetchMyResources.rejected, (state, action) => {
        state.myResourcesLoading = false;
        state.error = action.error.message || 'Failed to fetch my resources';
      });

    // Fetch borrowed resources
    builder
      .addCase(fetchBorrowedResources.pending, (state) => {
        state.borrowedLoading = true;
        state.error = null;
      })
      .addCase(fetchBorrowedResources.fulfilled, (state, action) => {
        state.borrowedLoading = false;
        state.borrowedResources = action.payload;
        state.error = null;
      })
      .addCase(fetchBorrowedResources.rejected, (state, action) => {
        state.borrowedLoading = false;
        state.error = action.error.message || 'Failed to fetch borrowed resources';
      });

    // Fetch resource by ID
    builder
      .addCase(fetchResourceById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchResourceById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentResource = action.payload;
        state.error = null;
      })
      .addCase(fetchResourceById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch resource';
      });

    // Create resource
    builder
      .addCase(createResource.pending, (state) => {
        state.createLoading = true;
        state.error = null;
      })
      .addCase(createResource.fulfilled, (state, action) => {
        state.createLoading = false;
        state.resources.unshift(action.payload);
        state.myResources.unshift(action.payload);
        state.error = null;
      })
      .addCase(createResource.rejected, (state, action) => {
        state.createLoading = false;
        state.error = action.error.message || 'Failed to create resource';
      });

    // Approve resource request
    builder
      .addCase(approveResourceRequest.fulfilled, (state, action) => {
        const {resourceId, borrowerId} = action.payload;
        
        // Update in resources list
        const resource = state.resources.find(r => r.id === resourceId);
        if (resource) {
          resource.isAvailable = false;
          resource.currentBorrowerId = borrowerId;
        }

        // Update current resource
        if (state.currentResource?.id === resourceId) {
          state.currentResource.isAvailable = false;
          state.currentResource.currentBorrowerId = borrowerId;
        }
      });

    // Return resource
    builder
      .addCase(returnResource.fulfilled, (state, action) => {
        const {resourceId} = action.payload;
        
        // Update in resources list
        const resource = state.resources.find(r => r.id === resourceId);
        if (resource) {
          resource.isAvailable = true;
          resource.currentBorrowerId = null;
        }

        // Update current resource
        if (state.currentResource?.id === resourceId) {
          state.currentResource.isAvailable = true;
          state.currentResource.currentBorrowerId = null;
        }

        // Remove from borrowed resources
        state.borrowedResources = state.borrowedResources.filter(
          r => r.id !== resourceId
        );
      });

    // Update resource
    builder
      .addCase(updateResource.fulfilled, (state, action) => {
        const {resourceId, updates} = action.payload;
        
        // Update in resources list
        const index = state.resources.findIndex(r => r.id === resourceId);
        if (index !== -1) {
          state.resources[index] = {
            ...state.resources[index],
            ...updates,
          };
        }

        // Update current resource
        if (state.currentResource?.id === resourceId) {
          state.currentResource = {
            ...state.currentResource,
            ...updates,
          };
        }
      });

    // Delete resource
    builder
      .addCase(deleteResource.fulfilled, (state, action) => {
        const resourceId = action.payload;
        
        state.resources = state.resources.filter(r => r.id !== resourceId);
        state.myResources = state.myResources.filter(r => r.id !== resourceId);
        
        if (state.currentResource?.id === resourceId) {
          state.currentResource = null;
        }
      });
  },
});

export const {
  setResourceFilter,
  clearResourceFilter,
  setCurrentResource,
  clearResourceError,
  resetResourcePagination,
} = resourcesSlice.actions;

export default resourcesSlice.reducer;
