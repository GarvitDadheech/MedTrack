import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth.middleware';
import { DoseService } from '../services/dose.service';
import { HTTP_STATUS } from '../../constants';
import logger from '../../utils/logger';

export class DoseController {
  private doseService: DoseService;

  constructor() {
    this.doseService = new DoseService();
  }

  logDose = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          message: 'Unauthorized',
        });
        return;
      }

      const { medicine_id } = req.body;

      if (!medicine_id) {
        res.status(HTTP_STATUS.BAD_REQUEST).json({
          success: false,
          message: 'Medicine ID is required',
        });
        return;
      }

      const doseLog = await this.doseService.logDose(req.user.userId, medicine_id);

      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        data: doseLog,
      });
    } catch (error) {
      logger.error('Log dose error', error);
      res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to log dose',
      });
    }
  };

  getDoseHistory = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          message: 'Unauthorized',
        });
        return;
      }

      const { date, medicine_id, status } = req.query;

      const doseHistory = await this.doseService.getDoseHistory(req.user.userId, {
        date: date as string,
        medicineId: medicine_id as string,
        status: status as 'taken' | 'missed' | 'pending',
      });

      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: doseHistory,
      });
    } catch (error) {
      logger.error('Get dose history error', error);
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: 'Failed to fetch dose history',
      });
    }
  };

  getMissedDoses = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          message: 'Unauthorized',
        });
        return;
      }

      const missedDoses = await this.doseService.getMissedDoses(req.user.userId);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: missedDoses,
      });
    } catch (error) {
      logger.error('Get missed doses error', error);
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: 'Failed to fetch missed doses',
      });
    }
  };
}
