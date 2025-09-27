import {createSlice, createAsyncThunk, PayloadAction} from '@reduxjs/toolkit';
import {
  CommunityAnalytics,
  UserAnalytics,
  Survey,
  SurveyResponse,
  ImpactReport,
  AnalyticsDashboardConfig,
  UserFeedback,
  FeedbackStatus,
  DateRangePreset,
} from '@types/index';
import AnalyticsService from '@services/analytics/AnalyticsService';

interface AnalyticsState {
  // Community Analytics
  communityAnalytics: CommunityAnalytics | null;
  communityAnalyticsLoading: boolean;
  
  // User Analytics
  userAnalytics: UserAnalytics | null;
  userAnalyticsLoading: boolean;
  
  // Surveys
  surveys: Survey[];
  activeSurveys: Survey[];
  surveysLoading: boolean;
  
  // Survey Responses
  surveyResponses: SurveyResponse[];
  responseSubmitting: boolean;
  
  // Impact Reports
  impactReports: ImpactReport[];
  reportsLoading: boolean;
  
  // User Feedback
  userFeedback: UserFeedback[];
  feedbackLoading: boolean;
  feedbackSubmitting: boolean;
  
  // Dashboard Configuration
  dashboardConfig: AnalyticsDashboardConfig | null;
  configLoading: boolean;
  
  // General
  loading: boolean;
  error: string | null;
}

const initialState: AnalyticsState = {
  communityAnalytics: null,
  communityAnalyticsLoading: false,
  userAnalytics: null,
  userAnalyticsLoading: false,
  surveys: [],
  activeSurveys: [],
  surveysLoading: false,
  surveyResponses: [],
  responseSubmitting: false,
  impactReports: [],
  reportsLoading: false,
  userFeedback: [],
  feedbackLoading: false,
  feedbackSubmitting: false,
  dashboardConfig: null,
  configLoading: false,
  loading: false,
  error: null,
};

// Community Analytics Async Thunks
export const fetchCommunityAnalytics = createAsyncThunk(
  'analytics/fetchCommunityAnalytics',
  async () => {
    return await AnalyticsService.getCommunityAnalytics();
  }
);

// User Analytics Async Thunks
export const fetchUserAnalytics = createAsyncThunk(
  'analytics/fetchUserAnalytics',
  async (userId: string) => {
    return await AnalyticsService.getUserAnalytics(userId);
  }
);

// Survey Async Thunks
export const createSurvey = createAsyncThunk(
  'analytics/createSurvey',
  async (surveyData: Parameters<typeof AnalyticsService.createSurvey>[0]) => {
    return await AnalyticsService.createSurvey(surveyData);
  }
);

export const fetchSurveys = createAsyncThunk(
  'analytics/fetchSurveys',
  async (isActive?: boolean) => {
    return await AnalyticsService.getSurveys(isActive);
  }
);

export const fetchActiveSurveys = createAsyncThunk(
  'analytics/fetchActiveSurveys',
  async () => {
    return await AnalyticsService.getSurveys(true);
  }
);

export const submitSurveyResponse = createAsyncThunk(
  'analytics/submitSurveyResponse',
  async (responseData: Parameters<typeof AnalyticsService.submitSurveyResponse>[0]) => {
    return await AnalyticsService.submitSurveyResponse(responseData);
  }
);

// Feedback Async Thunks
export const submitFeedback = createAsyncThunk(
  'analytics/submitFeedback',
  async (feedbackData: Parameters<typeof AnalyticsService.submitFeedback>[0]) => {
    return await AnalyticsService.submitFeedback(feedbackData);
  }
);

export const fetchFeedback = createAsyncThunk(
  'analytics/fetchFeedback',
  async (status?: FeedbackStatus) => {
    return await AnalyticsService.getFeedback(status);
  }
);

// Impact Reports Async Thunks
export const generateImpactReport = createAsyncThunk(
  'analytics/generateImpactReport',
  async (reportData: Parameters<typeof AnalyticsService.generateImpactReport>[0]) => {
    return await AnalyticsService.generateImpactReport(reportData);
  }
);

export const fetchImpactReports = createAsyncThunk(
  'analytics/fetchImpactReports',
  async (isPublic?: boolean) => {
    return await AnalyticsService.getImpactReports(isPublic);
  }
);

// Dashboard Configuration Async Thunks
export const fetchDashboardConfig = createAsyncThunk(
  'analytics/fetchDashboardConfig',
  async (userId: string) => {
    return await AnalyticsService.getDashboardConfig(userId);
  }
);

export const saveDashboardConfig = createAsyncThunk(
  'analytics/saveDashboardConfig',
  async (config: AnalyticsDashboardConfig) => {
    await AnalyticsService.saveDashboardConfig(config);
    return config;
  }
);

// Analytics Event Tracking
export const trackAnalyticsEvent = createAsyncThunk(
  'analytics/trackEvent',
  async (eventData: Parameters<typeof AnalyticsService.trackEvent>[0]) => {
    await AnalyticsService.trackEvent(eventData);
    return eventData;
  }
);

const analyticsSlice = createSlice({
  name: 'analytics',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearCommunityAnalytics: (state) => {
      state.communityAnalytics = null;
    },
    clearUserAnalytics: (state) => {
      state.userAnalytics = null;
    },
    clearSurveys: (state) => {
      state.surveys = [];
      state.activeSurveys = [];
    },
    clearFeedback: (state) => {
      state.userFeedback = [];
    },
    clearReports: (state) => {
      state.impactReports = [];
    },
    updateDashboardConfig: (
      state,
      action: PayloadAction<Partial<AnalyticsDashboardConfig>>
    ) => {
      if (state.dashboardConfig) {
        state.dashboardConfig = {
          ...state.dashboardConfig,
          ...action.payload,
          updatedAt: new Date(),
        };
      }
    },
    addSurveyResponse: (state, action: PayloadAction<SurveyResponse>) => {
      state.surveyResponses.push(action.payload);
    },
  },
  extraReducers: (builder) => {
    // Fetch community analytics
    builder
      .addCase(fetchCommunityAnalytics.pending, (state) => {
        state.communityAnalyticsLoading = true;
        state.error = null;
      })
      .addCase(fetchCommunityAnalytics.fulfilled, (state, action) => {
        state.communityAnalyticsLoading = false;
        state.communityAnalytics = action.payload;
        state.error = null;
      })
      .addCase(fetchCommunityAnalytics.rejected, (state, action) => {
        state.communityAnalyticsLoading = false;
        state.error = action.error.message || 'Failed to fetch community analytics';
      });

    // Fetch user analytics
    builder
      .addCase(fetchUserAnalytics.pending, (state) => {
        state.userAnalyticsLoading = true;
        state.error = null;
      })
      .addCase(fetchUserAnalytics.fulfilled, (state, action) => {
        state.userAnalyticsLoading = false;
        state.userAnalytics = action.payload;
        state.error = null;
      })
      .addCase(fetchUserAnalytics.rejected, (state, action) => {
        state.userAnalyticsLoading = false;
        state.error = action.error.message || 'Failed to fetch user analytics';
      });

    // Create survey
    builder
      .addCase(createSurvey.pending, (state) => {
        state.surveysLoading = true;
        state.error = null;
      })
      .addCase(createSurvey.fulfilled, (state, action) => {
        state.surveysLoading = false;
        state.surveys.unshift(action.payload);
        if (action.payload.isActive) {
          state.activeSurveys.unshift(action.payload);
        }
        state.error = null;
      })
      .addCase(createSurvey.rejected, (state, action) => {
        state.surveysLoading = false;
        state.error = action.error.message || 'Failed to create survey';
      });

    // Fetch surveys
    builder
      .addCase(fetchSurveys.pending, (state) => {
        state.surveysLoading = true;
        state.error = null;
      })
      .addCase(fetchSurveys.fulfilled, (state, action) => {
        state.surveysLoading = false;
        state.surveys = action.payload;
        state.error = null;
      })
      .addCase(fetchSurveys.rejected, (state, action) => {
        state.surveysLoading = false;
        state.error = action.error.message || 'Failed to fetch surveys';
      });

    // Fetch active surveys
    builder
      .addCase(fetchActiveSurveys.fulfilled, (state, action) => {
        state.activeSurveys = action.payload;
      });

    // Submit survey response
    builder
      .addCase(submitSurveyResponse.pending, (state) => {
        state.responseSubmitting = true;
        state.error = null;
      })
      .addCase(submitSurveyResponse.fulfilled, (state, action) => {
        state.responseSubmitting = false;
        state.surveyResponses.unshift(action.payload);
        state.error = null;
      })
      .addCase(submitSurveyResponse.rejected, (state, action) => {
        state.responseSubmitting = false;
        state.error = action.error.message || 'Failed to submit survey response';
      });

    // Submit feedback
    builder
      .addCase(submitFeedback.pending, (state) => {
        state.feedbackSubmitting = true;
        state.error = null;
      })
      .addCase(submitFeedback.fulfilled, (state, action) => {
        state.feedbackSubmitting = false;
        state.userFeedback.unshift(action.payload);
        state.error = null;
      })
      .addCase(submitFeedback.rejected, (state, action) => {
        state.feedbackSubmitting = false;
        state.error = action.error.message || 'Failed to submit feedback';
      });

    // Fetch feedback
    builder
      .addCase(fetchFeedback.pending, (state) => {
        state.feedbackLoading = true;
        state.error = null;
      })
      .addCase(fetchFeedback.fulfilled, (state, action) => {
        state.feedbackLoading = false;
        state.userFeedback = action.payload;
        state.error = null;
      })
      .addCase(fetchFeedback.rejected, (state, action) => {
        state.feedbackLoading = false;
        state.error = action.error.message || 'Failed to fetch feedback';
      });

    // Generate impact report
    builder
      .addCase(generateImpactReport.pending, (state) => {
        state.reportsLoading = true;
        state.error = null;
      })
      .addCase(generateImpactReport.fulfilled, (state, action) => {
        state.reportsLoading = false;
        state.impactReports.unshift(action.payload);
        state.error = null;
      })
      .addCase(generateImpactReport.rejected, (state, action) => {
        state.reportsLoading = false;
        state.error = action.error.message || 'Failed to generate impact report';
      });

    // Fetch impact reports
    builder
      .addCase(fetchImpactReports.pending, (state) => {
        state.reportsLoading = true;
        state.error = null;
      })
      .addCase(fetchImpactReports.fulfilled, (state, action) => {
        state.reportsLoading = false;
        state.impactReports = action.payload;
        state.error = null;
      })
      .addCase(fetchImpactReports.rejected, (state, action) => {
        state.reportsLoading = false;
        state.error = action.error.message || 'Failed to fetch impact reports';
      });

    // Fetch dashboard config
    builder
      .addCase(fetchDashboardConfig.pending, (state) => {
        state.configLoading = true;
        state.error = null;
      })
      .addCase(fetchDashboardConfig.fulfilled, (state, action) => {
        state.configLoading = false;
        state.dashboardConfig = action.payload;
        state.error = null;
      })
      .addCase(fetchDashboardConfig.rejected, (state, action) => {
        state.configLoading = false;
        state.error = action.error.message || 'Failed to fetch dashboard config';
      });

    // Save dashboard config
    builder
      .addCase(saveDashboardConfig.fulfilled, (state, action) => {
        state.dashboardConfig = action.payload;
      });

    // Track analytics event (silent - no state changes needed)
    builder
      .addCase(trackAnalyticsEvent.fulfilled, () => {
        // Event tracked successfully - no state changes needed
      });
  },
});

export const {
  clearError,
  clearCommunityAnalytics,
  clearUserAnalytics,
  clearSurveys,
  clearFeedback,
  clearReports,
  updateDashboardConfig,
  addSurveyResponse,
} = analyticsSlice.actions;

export default analyticsSlice.reducer;