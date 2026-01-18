import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth.middleware';
import { MedicineService } from '../services/medicine.service';
import { HTTP_STATUS } from '../../constants';
import logger from '../../utils/logger';

export class MedicineController {
  private medicineService: MedicineService;

  constructor() {
    this.medicineService = new MedicineService();
  }

  createMedicine = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          message: 'Unauthorized',
        });
        return;
      }

      const medicine = await this.medicineService.createMedicine(req.user.userId, req.body);

      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        data: medicine,
      });
    } catch (error) {
      logger.error('Create medicine error', error);
      res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to create medicine',
      });
    }
  };

  getMedicines = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          message: 'Unauthorized',
        });
        return;
      }

      const medicines = await this.medicineService.getMedicinesByUserId(req.user.userId);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: medicines,
      });
    } catch (error) {
      logger.error('Get medicines error', error);
      res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: 'Failed to fetch medicines',
      });
    }
  };

  getMedicine = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          message: 'Unauthorized',
        });
        return;
      }

      const { id } = req.params;
      const medicine = await this.medicineService.getMedicineById(id, req.user.userId);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: medicine,
      });
    } catch (error) {
      logger.error('Get medicine error', error);
      const status =
        error instanceof Error && error.message === 'Medicine not found'
          ? HTTP_STATUS.NOT_FOUND
          : HTTP_STATUS.INTERNAL_SERVER_ERROR;
      res.status(status).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to fetch medicine',
      });
    }
  };

  updateMedicine = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          message: 'Unauthorized',
        });
        return;
      }

      const { id } = req.params;
      const medicine = await this.medicineService.updateMedicine(id, req.user.userId, req.body);

      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: medicine,
      });
    } catch (error) {
      logger.error('Update medicine error', error);
      const status =
        error instanceof Error && error.message === 'Medicine not found'
          ? HTTP_STATUS.NOT_FOUND
          : HTTP_STATUS.BAD_REQUEST;
      res.status(status).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to update medicine',
      });
    }
  };

  deleteMedicine = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          message: 'Unauthorized',
        });
        return;
      }

      const { id } = req.params;
      await this.medicineService.deleteMedicine(id, req.user.userId);

      res.status(HTTP_STATUS.NO_CONTENT).send();
    } catch (error) {
      logger.error('Delete medicine error', error);
      const status =
        error instanceof Error && error.message === 'Medicine not found'
          ? HTTP_STATUS.NOT_FOUND
          : HTTP_STATUS.INTERNAL_SERVER_ERROR;
      res.status(status).json({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to delete medicine',
      });
    }
  };
}
