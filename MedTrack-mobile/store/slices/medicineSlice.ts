import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import ApiService from '@/services/api';

export interface Medicine {
  id: string;
  name: string;
  dosage: string;
  frequency: 'once_daily' | 'twice_daily' | 'custom';
  custom_times?: string[] | null;
  start_date: string;
  duration_days: number;
  end_date: string;
  created_at?: string;
  updated_at?: string;
}

interface MedicineState {
  medicines: Medicine[];
  loading: boolean;
  error: string | null;
}

const initialState: MedicineState = {
  medicines: [],
  loading: false,
  error: null,
};

// Async thunks
export const fetchMedicines = createAsyncThunk(
  'medicines/fetchMedicines',
  async (_, { rejectWithValue }) => {
    try {
      const response = await ApiService.getMedicines();
      if (response.success) {
        return response.data;
      }
      return rejectWithValue('Failed to fetch medicines');
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Unknown error');
    }
  }
);

export const addMedicine = createAsyncThunk(
  'medicines/addMedicine',
  async (medicine: Medicine, { rejectWithValue }) => {
    try {
      return medicine;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to add medicine');
    }
  }
);

export const updateMedicine = createAsyncThunk(
  'medicines/updateMedicine',
  async (medicine: Medicine, { rejectWithValue }) => {
    try {
      return medicine;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to update medicine');
    }
  }
);

export const removeMedicine = createAsyncThunk(
  'medicines/removeMedicine',
  async (medicineId: string, { rejectWithValue }) => {
    try {
      return medicineId;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to remove medicine');
    }
  }
);

const medicineSlice = createSlice({
  name: 'medicines',
  initialState,
  reducers: {
    clearMedicines: (state) => {
      state.medicines = [];
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Fetch medicines
    builder
      .addCase(fetchMedicines.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMedicines.fulfilled, (state, action: PayloadAction<Medicine[]>) => {
        state.loading = false;
        state.medicines = action.payload;
        state.error = null;
      })
      .addCase(fetchMedicines.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Add medicine
    builder.addCase(addMedicine.fulfilled, (state, action: PayloadAction<Medicine>) => {
      state.medicines.unshift(action.payload);
    });

    // Update medicine
    builder.addCase(updateMedicine.fulfilled, (state, action: PayloadAction<Medicine>) => {
      const index = state.medicines.findIndex((m) => m.id === action.payload.id);
      if (index !== -1) {
        state.medicines[index] = action.payload;
      }
    });

    // Remove medicine
    builder.addCase(removeMedicine.fulfilled, (state, action: PayloadAction<string>) => {
      state.medicines = state.medicines.filter((m) => m.id !== action.payload);
    });
  },
});

export const { clearMedicines } = medicineSlice.actions;
export default medicineSlice.reducer;
