import {createSlice, createAsyncThunk, PayloadAction} from '@reduxjs/toolkit';
import {VolunteerOpportunity, OpportunityFilter, PaginatedResponse} from '@types/index';
import firestore from '@react-native-firebase/firestore';
import {COLLECTIONS} from '@services/firebase/config';

interface OpportunitiesState {
  opportunities: VolunteerOpportunity[];
  myOpportunities: VolunteerOpportunity[];
  selectedOpportunity: VolunteerOpportunity | null;
  currentOpportunity: VolunteerOpportunity | null;
  loading: boolean;
  myOpportunitiesLoading: boolean;
  createLoading: boolean;
  error: string | null;
  filter: OpportunityFilter;
  pagination: {
    page: number;
    pageSize: number;
    hasMore: boolean;
    totalCount: number;
  };
}

const initialState: OpportunitiesState = {
  opportunities: [],
  myOpportunities: [],
  selectedOpportunity: null,
  currentOpportunity: null,
  loading: false,
  myOpportunitiesLoading: false,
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
export const fetchOpportunities = createAsyncThunk(
  'opportunities/fetchOpportunities',
  async ({
    filter,
    page = 1,
    pageSize = 20,
  }: {
    filter?: OpportunityFilter;
    page?: number;
    pageSize?: number;
  }) => {
    let query = firestore()
      .collection(COLLECTIONS.OPPORTUNITIES)
      .where('status', '==', 'active')
      .orderBy('createdAt', 'desc')
      .limit(pageSize);

    if (page > 1) {
      // For pagination, we would need to store the last document
      // This is a simplified version
      query = query.offset((page - 1) * pageSize);
    }

    // Apply filters
    if (filter?.category) {
      query = query.where('category', '==', filter.category);
    }

    if (filter?.isUrgent !== undefined) {
      query = query.where('isUrgent', '==', filter.isUrgent);
    }

    const snapshot = await query.get();
    const opportunities = snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
    })) as VolunteerOpportunity[];

    // Get total count (simplified - in production, use a counter document)
    const totalSnapshot = await firestore()
      .collection(COLLECTIONS.OPPORTUNITIES)
      .where('status', '==', 'active')
      .get();

    return {
      opportunities,
      totalCount: totalSnapshot.size,
      page,
      pageSize,
      hasMore: opportunities.length === pageSize,
    };
  }
);

export const fetchMyOpportunities = createAsyncThunk(
  'opportunities/fetchMyOpportunities',
  async (userId: string) => {
    const snapshot = await firestore()
      .collection(COLLECTIONS.OPPORTUNITIES)
      .where('currentVolunteers', 'array-contains', userId)
      .orderBy('dateTime', 'asc')
      .get();

    return snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
    })) as VolunteerOpportunity[];
  }
);

export const fetchOpportunityById = createAsyncThunk(
  'opportunities/fetchOpportunityById',
  async (opportunityId: string) => {
    const doc = await firestore()
      .collection(COLLECTIONS.OPPORTUNITIES)
      .doc(opportunityId)
      .get();

    if (doc.exists) {
      return {
        ...doc.data(),
        id: doc.id,
      } as VolunteerOpportunity;
    }
    throw new Error('Opportunity not found');
  }
);

export const createOpportunity = createAsyncThunk(
  'opportunities/createOpportunity',
  async (opportunityData: Omit<VolunteerOpportunity, 'id' | 'createdAt' | 'updatedAt'>) => {
    const docRef = await firestore()
      .collection(COLLECTIONS.OPPORTUNITIES)
      .add({
        ...opportunityData,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

    const doc = await docRef.get();
    return {
      ...doc.data(),
      id: doc.id,
    } as VolunteerOpportunity;
  }
);

export const joinOpportunity = createAsyncThunk(
  'opportunities/joinOpportunity',
  async ({opportunityId, userId}: {opportunityId: string; userId: string}) => {
    await firestore()
      .collection(COLLECTIONS.OPPORTUNITIES)
      .doc(opportunityId)
      .update({
        currentVolunteers: firestore.FieldValue.arrayUnion(userId),
        updatedAt: new Date(),
      });

    return {opportunityId, userId};
  }
);

export const leaveOpportunity = createAsyncThunk(
  'opportunities/leaveOpportunity',
  async ({opportunityId, userId}: {opportunityId: string; userId: string}) => {
    await firestore()
      .collection(COLLECTIONS.OPPORTUNITIES)
      .doc(opportunityId)
      .update({
        currentVolunteers: firestore.FieldValue.arrayRemove(userId),
        updatedAt: new Date(),
      });

    return {opportunityId, userId};
  }
);

export const updateOpportunity = createAsyncThunk(
  'opportunities/updateOpportunity',
  async ({
    opportunityId,
    updates,
  }: {
    opportunityId: string;
    updates: Partial<VolunteerOpportunity>;
  }) => {
    await firestore()
      .collection(COLLECTIONS.OPPORTUNITIES)
      .doc(opportunityId)
      .update({
        ...updates,
        updatedAt: new Date(),
      });

    return {opportunityId, updates};
  }
);

export const reportOpportunity = createAsyncThunk(
  'opportunities/reportOpportunity',
  async ({
    opportunityId,
    reporterId,
    reason,
  }: {
    opportunityId: string;
    reporterId: string;
    reason: string;
  }) => {
    // Create a report document
    await firestore()
      .collection('reports')
      .add({
        type: 'opportunity',
        targetId: opportunityId,
        reporterId,
        reason,
        status: 'pending',
        createdAt: new Date(),
      });

    return {opportunityId, reporterId, reason};
  }
);

const opportunitiesSlice = createSlice({
  name: 'opportunities',
  initialState,
  reducers: {
    setFilter: (state, action: PayloadAction<OpportunityFilter>) => {
      state.filter = action.payload;
    },
    clearFilter: (state) => {
      state.filter = {};
    },
    setSelectedOpportunity: (state, action: PayloadAction<VolunteerOpportunity | null>) => {
      state.selectedOpportunity = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    resetPagination: (state) => {
      state.pagination = {
        page: 1,
        pageSize: 20,
        hasMore: true,
        totalCount: 0,
      };
    },
  },
  extraReducers: (builder) => {
    // Fetch opportunities
    builder
      .addCase(fetchOpportunities.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOpportunities.fulfilled, (state, action) => {
        state.loading = false;
        const {opportunities, totalCount, page, pageSize, hasMore} = action.payload;
        
        if (page === 1) {
          state.opportunities = opportunities;
        } else {
          state.opportunities = [...state.opportunities, ...opportunities];
        }
        
        state.pagination = {
          page,
          pageSize,
          hasMore,
          totalCount,
        };
        state.error = null;
      })
      .addCase(fetchOpportunities.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch opportunities';
      });

    // Fetch my opportunities
    builder
      .addCase(fetchMyOpportunities.pending, (state) => {
        state.myOpportunitiesLoading = true;
        state.error = null;
      })
      .addCase(fetchMyOpportunities.fulfilled, (state, action) => {
        state.myOpportunitiesLoading = false;
        state.myOpportunities = action.payload;
        state.error = null;
      })
      .addCase(fetchMyOpportunities.rejected, (state, action) => {
        state.myOpportunitiesLoading = false;
        state.error = action.error.message || 'Failed to fetch my opportunities';
      });

    // Fetch opportunity by ID
    builder
      .addCase(fetchOpportunityById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOpportunityById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedOpportunity = action.payload;
        state.currentOpportunity = action.payload;
        state.error = null;
      })
      .addCase(fetchOpportunityById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch opportunity';
      });

    // Create opportunity
    builder
      .addCase(createOpportunity.pending, (state) => {
        state.createLoading = true;
        state.error = null;
      })
      .addCase(createOpportunity.fulfilled, (state, action) => {
        state.createLoading = false;
        state.opportunities.unshift(action.payload);
        state.error = null;
      })
      .addCase(createOpportunity.rejected, (state, action) => {
        state.createLoading = false;
        state.error = action.error.message || 'Failed to create opportunity';
      });

    // Join opportunity
    builder
      .addCase(joinOpportunity.fulfilled, (state, action) => {
        const {opportunityId, userId} = action.payload;
        
        // Update in opportunities list
        const opportunity = state.opportunities.find(op => op.id === opportunityId);
        if (opportunity && !opportunity.currentVolunteers.includes(userId)) {
          opportunity.currentVolunteers.push(userId);
        }

        // Update selected opportunity
        if (state.selectedOpportunity?.id === opportunityId) {
          state.selectedOpportunity.currentVolunteers.push(userId);
        }

        // Update current opportunity
        if (state.currentOpportunity?.id === opportunityId) {
          state.currentOpportunity.currentVolunteers.push(userId);
        }
      });

    // Leave opportunity
    builder
      .addCase(leaveOpportunity.fulfilled, (state, action) => {
        const {opportunityId, userId} = action.payload;
        
        // Update in opportunities list
        const opportunity = state.opportunities.find(op => op.id === opportunityId);
        if (opportunity) {
          opportunity.currentVolunteers = opportunity.currentVolunteers.filter(
            id => id !== userId
          );
        }

        // Update selected opportunity
        if (state.selectedOpportunity?.id === opportunityId) {
          state.selectedOpportunity.currentVolunteers = 
            state.selectedOpportunity.currentVolunteers.filter(id => id !== userId);
        }

        // Update current opportunity
        if (state.currentOpportunity?.id === opportunityId) {
          state.currentOpportunity.currentVolunteers = 
            state.currentOpportunity.currentVolunteers.filter(id => id !== userId);
        }

        // Remove from my opportunities
        state.myOpportunities = state.myOpportunities.filter(
          op => op.id !== opportunityId
        );
      });

    // Update opportunity
    builder
      .addCase(updateOpportunity.fulfilled, (state, action) => {
        const {opportunityId, updates} = action.payload;
        
        // Update in opportunities list
        const index = state.opportunities.findIndex(op => op.id === opportunityId);
        if (index !== -1) {
          state.opportunities[index] = {
            ...state.opportunities[index],
            ...updates,
          };
        }

        // Update selected opportunity
        if (state.selectedOpportunity?.id === opportunityId) {
          state.selectedOpportunity = {
            ...state.selectedOpportunity,
            ...updates,
          };
        }

        // Update current opportunity
        if (state.currentOpportunity?.id === opportunityId) {
          state.currentOpportunity = {
            ...state.currentOpportunity,
            ...updates,
          };
        }
      });
  },
});

export const {
  setFilter,
  clearFilter,
  setSelectedOpportunity,
  clearError,
  resetPagination,
} = opportunitiesSlice.actions;

export default opportunitiesSlice.reducer;