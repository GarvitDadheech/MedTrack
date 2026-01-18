import { Router } from 'express';
import { DoseController } from '../controllers/dose.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { z } from 'zod';

const router = Router();
const doseController = new DoseController();

const logDoseSchema = z.object({
  body: z.object({
    medicine_id: z.string().uuid('Invalid medicine ID'),
  }),
});

const getDoseHistorySchema = z.object({
  query: z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    medicine_id: z.string().uuid().optional(),
    status: z.enum(['taken', 'missed', 'pending']).optional(),
  }),
});

const validate = (schema: z.ZodSchema) => {
  return (req: any, res: any, next: any) => {
    try {
      schema.parse({ body: req.body, query: req.query, params: req.params });
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: error.errors,
        });
      } else {
        next(error);
      }
    }
  };
};

router.post('/', authenticate, validate(logDoseSchema), doseController.logDose);
router.get('/', authenticate, validate(getDoseHistorySchema), doseController.getDoseHistory);
router.get('/missed', authenticate, doseController.getMissedDoses);

export default router;
