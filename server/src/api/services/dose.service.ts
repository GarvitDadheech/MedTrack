import db from '../../config/database';
import { DoseLog } from '../../models';
import logger from '../../utils/logger';

export interface CreateDoseLogDto {
  medicine_id: string;
  scheduled_time: Date;
}

export class DoseService {
  async logDose(userId: string, medicineId: string): Promise<DoseLog> {
    try {
      // First, find the next pending dose ID using a subquery
      const findResult = await db.query(
        `SELECT id FROM dose_logs
         WHERE user_id = $1 
           AND medicine_id = $2 
           AND status = 'pending'
           AND scheduled_time <= CURRENT_TIMESTAMP + INTERVAL '1 hour'
         ORDER BY scheduled_time ASC
         LIMIT 1`,
        [userId, medicineId]
      );

      if (findResult.rows.length === 0) {
        throw new Error('No pending dose found for this medicine');
      }

      const doseId = findResult.rows[0].id;

      // Then update that specific dose
      const result = await db.query(
        `UPDATE dose_logs
         SET taken_at = CURRENT_TIMESTAMP, status = 'taken', updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [doseId]
      );

      return result.rows[0];
    } catch (error) {
      logger.error('Error logging dose', error);
      throw error;
    }
  }

  async getDoseHistory(
    userId: string,
    options?: {
      date?: string; // YYYY-MM-DD format
      medicineId?: string;
      status?: 'taken' | 'missed' | 'pending';
    }
  ): Promise<DoseLog[]> {
    try {
      let query = 'SELECT dl.*, m.name as medicine_name, m.dosage FROM dose_logs dl JOIN medicines m ON dl.medicine_id = m.id WHERE dl.user_id = $1';
      const params: any[] = [userId];
      let paramCount = 2;

      if (options?.date) {
        query += ` AND DATE(dl.scheduled_time) = $${paramCount++}`;
        params.push(options.date);
      }

      if (options?.medicineId) {
        query += ` AND dl.medicine_id = $${paramCount++}`;
        params.push(options.medicineId);
      }

      if (options?.status) {
        query += ` AND dl.status = $${paramCount++}`;
        params.push(options.status);
      }

      query += ' ORDER BY dl.scheduled_time DESC';

      const result = await db.query(query, params);
      return result.rows;
    } catch (error) {
      logger.error('Error fetching dose history', error);
      throw error;
    }
  }

  async getMissedDoses(userId: string): Promise<DoseLog[]> {
    try {
      const result = await db.query(
        `SELECT dl.*, m.name as medicine_name, m.dosage 
         FROM dose_logs dl 
         JOIN medicines m ON dl.medicine_id = m.id 
         WHERE dl.user_id = $1 
           AND dl.status = 'missed'
           AND dl.scheduled_time >= CURRENT_DATE - INTERVAL '7 days'
         ORDER BY dl.scheduled_time DESC`,
        [userId]
      );

      return result.rows;
    } catch (error) {
      logger.error('Error fetching missed doses', error);
      throw error;
    }
  }

  async markMissedDoses(): Promise<number> {
    try {
      // Mark doses as missed if they are past their scheduled time by more than 1 hour
      // and still in pending status
      const result = await db.query(
        `UPDATE dose_logs
         SET status = 'missed', updated_at = CURRENT_TIMESTAMP
         WHERE status = 'pending'
           AND scheduled_time < CURRENT_TIMESTAMP - INTERVAL '1 hour'
         RETURNING id`
      );

      return result.rowCount || 0;
    } catch (error) {
      logger.error('Error marking missed doses', error);
      throw error;
    }
  }
}
