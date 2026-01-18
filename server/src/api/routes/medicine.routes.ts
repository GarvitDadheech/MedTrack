import { Router } from 'express';
import { MedicineController } from '../controllers/medicine.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { z } from 'zod';

const router = Router();
const medicineController = new MedicineController();

const createMedicineSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Medicine name is required'),
    dosage: z.string().min(1, 'Dosage is required'),
    frequency: z.enum(['once_daily', 'twice_daily', 'custom']),
    custom_times: z.array(z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)).optional(),
    start_date: z.string().transform((str) => new Date(str)),
    duration_days: z.number().int().positive(),
  }),
});

const updateMedicineSchema = z.object({
  body: z.object({
    name: z.string().min(1).optional(),
    dosage: z.string().min(1).optional(),
    frequency: z.enum(['once_daily', 'twice_daily', 'custom']).optional(),
    custom_times: z.array(z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)).optional(),
    start_date: z.string().transform((str) => new Date(str)).optional(),
    duration_days: z.number().int().positive().optional(),
  }),
  params: z.object({
    id: z.string().uuid('Invalid medicine ID'),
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

router.post('/', authenticate, validate(createMedicineSchema), medicineController.createMedicine);
router.get('/', authenticate, medicineController.getMedicines);
router.get('/:id', authenticate, medicineController.getMedicine);
router.put('/:id', authenticate, validate(updateMedicineSchema), medicineController.updateMedicine);
router.delete('/:id', authenticate, medicineController.deleteMedicine);

export default router;
