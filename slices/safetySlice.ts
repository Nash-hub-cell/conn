import {createSlice, createAsyncThunk, PayloadAction} from '@reduxjs/toolkit';
import {
  UserVerification,
  UserRating,
  UserReport,
  SafetyGuidelines,
  TrustScore,
  VerificationStatus,
  ReportReason,
  ReportStatus,
  ModerationActionType,
} from '@types/index';
import SafetyService from '@services/safety/SafetyService';

interface SafetyState {
  userVerification: UserVerification | null;
  userRatings: UserRating[];
  userReports: UserReport[];
  safetyGuidelines: SafetyGuidelines[];
  trustScore: TrustScore | null;
  loading: boolean;
  verificationLoading: boolean;
  ratingsLoading: boolean;
  reportsLoading: boolean;
  guidelinesLoading: boolean;
  trustScoreLoading: boolean;
  error: string | null;
}

const initialState: SafetyState = {
  userVerification: null,
  userRatings: [],
  userReports: [],
  safetyGuidelines: [],
  trustScore: null,
  loading: false,
  verificationLoading: false,
  ratingsLoading: false,
  reportsLoading: false,
  guidelinesLoading: false,
  trustScoreLoading: false,
  error: null,
};

// Async thunks
export const submitVerification = createAsyncThunk(
  'safety/submitVerification',
  async ({
    userId,
    documents,
  }: {
    userId: string;
    documents: {type: any; uri: string}[];
  }) => {
    return await SafetyService.submitVerification(userId, documents);
  }
);

export const fetchUserVerification = createAsyncThunk(
  'safety/fetchUserVerification',
  async (userId: string) => {
    return await SafetyService.getUserVerification(userId);
  }
);

export const submitRating = createAsyncThunk(
  'safety/submitRating',
  async (ratingData: Omit<UserRating, 'id' | 'createdAt'>) => {
    return await SafetyService.submitRating(ratingData);
  }
);

export const fetchUserRatings = createAsyncThunk(
  'safety/fetchUserRatings',
  async (userId: string) => {
    return await SafetyService.getUserRatings(userId);
  }
);

export const submitReport = createAsyncThunk(
  'safety/submitReport',
  async (reportData: Omit<UserReport, 'id' | 'createdAt' | 'updatedAt'>) => {
    return await SafetyService.submitReport(reportData);
  }
);

export const fetchReports = createAsyncThunk(
  'safety/fetchReports',
  async (status?: ReportStatus) => {
    return await SafetyService.getReports(status);
  }
);

export const fetchSafetyGuidelines = createAsyncThunk(
  'safety/fetchSafetyGuidelines',
  async () => {
    return await SafetyService.getSafetyGuidelines();
  }
);

export const fetchTrustScore = createAsyncThunk(
  'safety/fetchTrustScore',
  async (userId: string) => {
    return await SafetyService.getUserTrustScore(userId);
  }
);

export const calculateTrustScore = createAsyncThunk(
  'safety/calculateTrustScore',
  async (userId: string) => {
    return await SafetyService.calculateTrustScore(userId);
  }
);

export const createModerationAction = createAsyncThunk(
  'safety/createModerationAction',
  async ({
    moderatorId,
    targetUserId,
    action,
    reason,
    duration,
    relatedReportId,
  }: {
    moderatorId: string;
    targetUserId: string;
    action: ModerationActionType;
    reason: string;
    duration?: number;
    relatedReportId?: string;
  }) => {
    return await SafetyService.createModerationAction(
      moderatorId,
      targetUserId,
      action,
      reason,
      duration,
      relatedReportId
    );
  }
);

const safetySlice = createSlice({
  name: 'safety',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearUserVerification: (state) => {
      state.userVerification = null;
    },
    clearUserRatings: (state) => {
      state.userRatings = [];
    },
    clearReports: (state) => {
      state.userReports = [];
    },
    updateReportStatus: (state, action: PayloadAction<{reportId: string; status: ReportStatus}>) => {
      const {reportId, status} = action.payload;
      const report = state.userReports.find(r => r.id === reportId);
      if (report) {
        report.status = status;
        report.updatedAt = new Date();
      }
    },
  },
  extraReducers: (builder) => {
    // Submit verification
    builder
      .addCase(submitVerification.pending, (state) => {
        state.verificationLoading = true;
        state.error = null;
      })
      .addCase(submitVerification.fulfilled, (state, action) => {
        state.verificationLoading = false;
        state.userVerification = action.payload;
        state.error = null;
      })
      .addCase(submitVerification.rejected, (state, action) => {
        state.verificationLoading = false;
        state.error = action.error.message || 'Failed to submit verification';
      });

    // Fetch user verification
    builder
      .addCase(fetchUserVerification.pending, (state) => {
        state.verificationLoading = true;
        state.error = null;
      })
      .addCase(fetchUserVerification.fulfilled, (state, action) => {
        state.verificationLoading = false;
        state.userVerification = action.payload;
        state.error = null;
      })
      .addCase(fetchUserVerification.rejected, (state, action) => {
        state.verificationLoading = false;
        state.error = action.error.message || 'Failed to fetch verification';
      });

    // Submit rating
    builder
      .addCase(submitRating.pending, (state) => {
        state.ratingsLoading = true;
        state.error = null;
      })
      .addCase(submitRating.fulfilled, (state, action) => {
        state.ratingsLoading = false;
        state.userRatings.unshift(action.payload);
        state.error = null;
      })
      .addCase(submitRating.rejected, (state, action) => {
        state.ratingsLoading = false;
        state.error = action.error.message || 'Failed to submit rating';
      });

    // Fetch user ratings
    builder
      .addCase(fetchUserRatings.pending, (state) => {
        state.ratingsLoading = true;
        state.error = null;
      })
      .addCase(fetchUserRatings.fulfilled, (state, action) => {
        state.ratingsLoading = false;
        state.userRatings = action.payload;
        state.error = null;
      })
      .addCase(fetchUserRatings.rejected, (state, action) => {
        state.ratingsLoading = false;
        state.error = action.error.message || 'Failed to fetch ratings';
      });

    // Submit report
    builder
      .addCase(submitReport.pending, (state) => {
        state.reportsLoading = true;
        state.error = null;
      })
      .addCase(submitReport.fulfilled, (state, action) => {
        state.reportsLoading = false;
        state.userReports.unshift(action.payload);
        state.error = null;
      })
      .addCase(submitReport.rejected, (state, action) => {
        state.reportsLoading = false;
        state.error = action.error.message || 'Failed to submit report';
      });

    // Fetch reports
    builder
      .addCase(fetchReports.pending, (state) => {
        state.reportsLoading = true;
        state.error = null;
      })
      .addCase(fetchReports.fulfilled, (state, action) => {
        state.reportsLoading = false;
        state.userReports = action.payload;
        state.error = null;
      })
      .addCase(fetchReports.rejected, (state, action) => {
        state.reportsLoading = false;
        state.error = action.error.message || 'Failed to fetch reports';
      });

    // Fetch safety guidelines
    builder
      .addCase(fetchSafetyGuidelines.pending, (state) => {
        state.guidelinesLoading = true;
        state.error = null;
      })
      .addCase(fetchSafetyGuidelines.fulfilled, (state, action) => {
        state.guidelinesLoading = false;
        state.safetyGuidelines = action.payload;
        state.error = null;
      })
      .addCase(fetchSafetyGuidelines.rejected, (state, action) => {
        state.guidelinesLoading = false;
        state.error = action.error.message || 'Failed to fetch safety guidelines';
      });

    // Fetch trust score
    builder
      .addCase(fetchTrustScore.pending, (state) => {
        state.trustScoreLoading = true;
        state.error = null;
      })
      .addCase(fetchTrustScore.fulfilled, (state, action) => {
        state.trustScoreLoading = false;
        state.trustScore = action.payload;
        state.error = null;
      })
      .addCase(fetchTrustScore.rejected, (state, action) => {
        state.trustScoreLoading = false;
        state.error = action.error.message || 'Failed to fetch trust score';
      });

    // Calculate trust score
    builder
      .addCase(calculateTrustScore.fulfilled, (state, action) => {
        state.trustScore = action.payload;
      });

    // Create moderation action
    builder
      .addCase(createModerationAction.fulfilled, (state, action) => {
        // The moderation action was successful
        // You might want to refresh related data here
      });
  },
});

export const {
  clearError,
  clearUserVerification,
  clearUserRatings,
  clearReports,
  updateReportStatus,
} = safetySlice.actions;

export default safetySlice.reducer;