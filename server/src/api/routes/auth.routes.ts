import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { z } from 'zod';

const router = Router();
const authController = new AuthController();

const googleLoginSchema = z.object({
  body: z.object({
    idToken: z.string().min(1, 'Google ID token is required'),
  }),
});

// Validation middleware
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

router.post('/google', validate(googleLoginSchema), authController.googleLogin);
router.get('/me', authenticate, authController.getCurrentUser);

export default router;
