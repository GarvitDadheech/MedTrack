# Timezone Handling in MedTrack

## Current Implementation

### Backend (Server)
- **Database**: PostgreSQL stores `TIMESTAMP` in UTC by default
- **Server Timezone**: Uses server's system timezone (likely UTC or server local time)
- **Date Comparisons**: Uses PostgreSQL's `CURRENT_TIMESTAMP` which returns server timezone
- **Date Storage**: 
  - `start_date` and `end_date` in `medicines` table: `DATE` type (no timezone, just date)
  - `scheduled_time` in `dose_logs` table: `TIMESTAMP` type (stored in UTC)

### Frontend (Mobile App)
- **Device Timezone**: Uses device's local timezone (e.g., IST for Indian users)
- **Date Creation**: `new Date()` creates dates in device's local timezone
- **Date Comparisons**: All comparisons use local time
- **Date Format**: Dates sent to backend as `YYYY-MM-DD` strings (date only, no timezone)

## How It Works

### Adding a Medicine
1. **User selects date**: Frontend uses local timezone (e.g., IST)
2. **Date sent to backend**: As `YYYY-MM-DD` string (e.g., "2026-01-21")
3. **Backend stores**: As `DATE` type (no timezone, just the date)
4. **Backend generates dose logs**: 
   - Creates `TIMESTAMP` entries using local server timezone
   - Example: If start_date is "2026-01-21" and time is "09:00"
   - Creates: `2026-01-21 09:00:00` in server timezone
   - PostgreSQL stores this as UTC internally

### Scheduling Notifications
1. **Frontend receives**: Medicine data with `start_date` as date string
2. **Frontend creates notifications**: 
   - Parses date string and combines with time (e.g., "09:00")
   - Creates JavaScript `Date` object in device's local timezone
   - Schedules notification for that local time

### Logging a Dose
1. **Backend query**: Finds pending doses where `scheduled_time <= CURRENT_TIMESTAMP + 1 hour`
2. **Comparison**: Uses server's `CURRENT_TIMESTAMP` (server timezone)
3. **Issue**: If server is in UTC and device is in IST (UTC+5:30), there's a 5.5 hour difference

## Potential Issues

### Timezone Mismatch
- **Problem**: Server might be in UTC, device in IST
- **Impact**: 
  - Dose logs might be created with wrong timestamps
  - "Mark as Taken" might not find the correct dose
  - Missed dose detection might be off by timezone offset

### Example Scenario
- **User in IST (UTC+5:30)**:
  - Current time: 2:00 PM IST (8:30 AM UTC)
  - Schedules medicine for 3:00 PM IST
  - Backend stores: 3:00 PM in server timezone (could be UTC or IST)
  - If server is UTC: Stored as 9:30 AM UTC
  - Notification fires: 3:00 PM IST (correct)
  - User marks taken: Backend compares with UTC time (might be wrong)

## Recommendations

### Option 1: Store Everything in UTC (Recommended)
- Backend always converts to UTC before storing
- Frontend converts UTC to local time for display
- All comparisons use UTC

### Option 2: Store in Device Timezone
- Backend stores timezone offset with each user
- All times stored relative to user's timezone
- More complex but matches user expectations

### Current Behavior (What We Have)
- Dates (start_date, end_date): Stored as DATE (no timezone) - works fine
- Timestamps (scheduled_time): Stored as TIMESTAMP (UTC in PostgreSQL)
- Comparisons: Use server's CURRENT_TIMESTAMP (server timezone)
- **This works if server and users are in same timezone, or if we handle conversion**

## Date Picker Fix

The date picker now:
- **Allows selecting today's date**: Compares dates only (not time)
- **Allows future times on today**: When start_date is today, custom times can be future times
- **Backend handles**: Only creates dose logs for future times (already implemented)

## Summary

- **Dates**: No timezone issues (DATE type, just YYYY-MM-DD)
- **Timestamps**: Stored in UTC by PostgreSQL, but comparisons use server timezone
- **Frontend**: Uses device local timezone for all date/time operations
- **Recommendation**: Ensure server timezone matches user timezone, or implement UTC conversion
