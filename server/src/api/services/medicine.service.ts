import db from '../../config/database';
import { Medicine } from '../../models';
import logger from '../../utils/logger';
import { DEFAULT_NOTIFICATION_TIMES } from '../../constants';

export interface CreateMedicineDto {
  name: string;
  dosage: string;
  frequency: 'once_daily' | 'twice_daily' | 'custom';
  custom_times?: string[];
  start_date: Date;
  duration_days: number;
}

export interface UpdateMedicineDto extends Partial<CreateMedicineDto> {}

export class MedicineService {
  async createMedicine(userId: string, data: CreateMedicineDto): Promise<Medicine> {
    try {
      const endDate = new Date(data.start_date);
      endDate.setDate(endDate.getDate() + data.duration_days - 1);

      // Validate custom times if frequency is custom
      if (data.frequency === 'custom' && (!data.custom_times || data.custom_times.length === 0)) {
        throw new Error('Custom times are required when frequency is custom');
      }

      const customTimes = data.frequency === 'custom' ? JSON.stringify(data.custom_times) : null;

      const result = await db.query(
        `INSERT INTO medicines (user_id, name, dosage, frequency, custom_times, start_date, duration_days, end_date)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          userId,
          data.name,
          data.dosage,
          data.frequency,
          customTimes,
          data.start_date,
          data.duration_days,
          endDate,
        ]
      );

      const medicine = result.rows[0];
      // Safely parse custom_times if it exists
      if (medicine.custom_times) {
        try {
          // If it's already an array (from JSONB), use it directly
          if (Array.isArray(medicine.custom_times)) {
            // Already parsed, keep as is
          } else if (typeof medicine.custom_times === 'string') {
            // Parse JSON string
            medicine.custom_times = JSON.parse(medicine.custom_times);
          } else {
            // Unexpected type, set to null
            medicine.custom_times = null;
          }
        } catch (parseError) {
          logger.error('Error parsing custom_times', { custom_times: medicine.custom_times, error: parseError });
          medicine.custom_times = null;
        }
      } else {
        medicine.custom_times = null;
      }

      // Generate scheduled dose logs for the medicine
      await this.generateDoseLogs(userId, medicine.id, medicine);

      return medicine;
    } catch (error) {
      logger.error('Error creating medicine', error);
      throw error;
    }
  }

  async getMedicinesByUserId(userId: string): Promise<Medicine[]> {
    try {
      const result = await db.query(
        'SELECT * FROM medicines WHERE user_id = $1 ORDER BY created_at DESC',
        [userId]
      );

      return result.rows.map((row) => {
        let customTimes = null;
        if (row.custom_times) {
          try {
            if (Array.isArray(row.custom_times)) {
              customTimes = row.custom_times;
            } else if (typeof row.custom_times === 'string') {
              customTimes = JSON.parse(row.custom_times);
            }
          } catch (parseError) {
            logger.error('Error parsing custom_times in getMedicinesByUserId', { custom_times: row.custom_times, error: parseError });
            customTimes = null;
          }
        }
        return {
          ...row,
          custom_times: customTimes,
        };
      });
    } catch (error) {
      logger.error('Error fetching medicines', error);
      throw error;
    }
  }

  async getMedicineById(medicineId: string, userId: string): Promise<Medicine> {
    try {
      const result = await db.query(
        'SELECT * FROM medicines WHERE id = $1 AND user_id = $2',
        [medicineId, userId]
      );

      if (result.rows.length === 0) {
        throw new Error('Medicine not found');
      }

      const medicine = result.rows[0];
      // Safely parse custom_times if it exists
      if (medicine.custom_times) {
        try {
          if (Array.isArray(medicine.custom_times)) {
            // Already parsed, keep as is
          } else if (typeof medicine.custom_times === 'string') {
            medicine.custom_times = JSON.parse(medicine.custom_times);
          } else {
            medicine.custom_times = null;
          }
        } catch (parseError) {
          logger.error('Error parsing custom_times in getMedicineById', { custom_times: medicine.custom_times, error: parseError });
          medicine.custom_times = null;
        }
      } else {
        medicine.custom_times = null;
      }

      return medicine;
    } catch (error) {
      logger.error('Error fetching medicine', error);
      throw error;
    }
  }

  async updateMedicine(
    medicineId: string,
    userId: string,
    data: UpdateMedicineDto
  ): Promise<Medicine> {
    try {
      const existingMedicine = await this.getMedicineById(medicineId, userId);

      const updates: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (data.name !== undefined) {
        updates.push(`name = $${paramCount++}`);
        values.push(data.name);
      }
      if (data.dosage !== undefined) {
        updates.push(`dosage = $${paramCount++}`);
        values.push(data.dosage);
      }
      if (data.frequency !== undefined) {
        updates.push(`frequency = $${paramCount++}`);
        values.push(data.frequency);
      }
      if (data.custom_times !== undefined) {
        updates.push(`custom_times = $${paramCount++}`);
        values.push(data.frequency === 'custom' ? JSON.stringify(data.custom_times) : null);
      }
      if (data.start_date !== undefined) {
        updates.push(`start_date = $${paramCount++}`);
        values.push(data.start_date);
      }
      if (data.duration_days !== undefined) {
        updates.push(`duration_days = $${paramCount++}`);
        values.push(data.duration_days);
      }

      if (updates.length === 0) {
        return existingMedicine;
      }

      // Recalculate end_date if start_date or duration_days changed
      const startDate = data.start_date || existingMedicine.start_date;
      const durationDays = data.duration_days || existingMedicine.duration_days;
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + durationDays - 1);

      updates.push(`end_date = $${paramCount++}`);
      values.push(endDate);

      updates.push(`updated_at = CURRENT_TIMESTAMP`);
      
      // Add WHERE clause parameters
      values.push(medicineId, userId);

      const result = await db.query(
        `UPDATE medicines SET ${updates.join(', ')} WHERE id = $${paramCount++} AND user_id = $${paramCount++} RETURNING *`,
        values
      );

      const medicine = result.rows[0];
      // Safely parse custom_times if it exists
      if (medicine.custom_times) {
        try {
          if (Array.isArray(medicine.custom_times)) {
            // Already parsed (JSONB returns as array), keep as is
          } else if (typeof medicine.custom_times === 'string') {
            medicine.custom_times = JSON.parse(medicine.custom_times);
          } else {
            medicine.custom_times = null;
          }
        } catch (parseError) {
          logger.error('Error parsing custom_times in updateMedicine', { custom_times: medicine.custom_times, error: parseError });
          medicine.custom_times = null;
        }
      } else {
        medicine.custom_times = null;
      }

      // Regenerate dose logs if schedule changed
      if (data.start_date || data.duration_days || data.frequency || data.custom_times) {
        // Delete existing pending/missed logs
        await db.query(
          `DELETE FROM dose_logs WHERE medicine_id = $1 AND status IN ('pending', 'missed')`,
          [medicineId]
        );
        // Generate new logs
        await this.generateDoseLogs(userId, medicineId, medicine);
      }

      return medicine;
    } catch (error) {
      logger.error('Error updating medicine', error);
      throw error;
    }
  }

  async deleteMedicine(medicineId: string, userId: string): Promise<void> {
    try {
      const result = await db.query(
        'DELETE FROM medicines WHERE id = $1 AND user_id = $2 RETURNING id',
        [medicineId, userId]
      );

      if (result.rows.length === 0) {
        throw new Error('Medicine not found');
      }
    } catch (error) {
      logger.error('Error deleting medicine', error);
      throw error;
    }
  }

  private async generateDoseLogs(
    userId: string,
    medicineId: string,
    medicine: Medicine
  ): Promise<void> {
    try {
      const times: string[] =
        medicine.frequency === 'custom' && medicine.custom_times
          ? [...medicine.custom_times]
          : medicine.frequency === 'once_daily'
          ? [...DEFAULT_NOTIFICATION_TIMES.ONCE_DAILY]
          : [...DEFAULT_NOTIFICATION_TIMES.TWICE_DAILY];

      const startDate = new Date(medicine.start_date);
      const endDate = new Date(medicine.end_date);
      const logs: Array<{ scheduled_time: Date }> = [];

      const now = new Date();
      
      for (let date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
        for (const time of times) {
          const [hours, minutes] = time.split(':').map(Number);
          const scheduledTime = new Date(date);
          scheduledTime.setHours(hours, minutes, 0, 0);

          // Only create logs for future times
          // If date is today, allow future times; if date is future, allow all times
          if (scheduledTime > now) {
            logs.push({ scheduled_time: scheduledTime });
          }
        }
      }

      if (logs.length > 0) {
        // Use batch insert with proper parameterization
        const values: any[] = [];
        const placeholders: string[] = [];
        
        logs.forEach((log, index) => {
          const baseIndex = index * 3;
          placeholders.push(`($${baseIndex + 1}, $${baseIndex + 2}, $${baseIndex + 3}, 'pending')`);
          values.push(userId, medicineId, log.scheduled_time);
        });

        await db.query(
          `INSERT INTO dose_logs (user_id, medicine_id, scheduled_time, status)
           VALUES ${placeholders.join(', ')}`,
          values
        );
      }
    } catch (error) {
      logger.error('Error generating dose logs', error);
      throw error;
    }
  }
}
