import cron from 'node-cron';
import { DoseService } from '../api/services/dose.service';
import logger from '../utils/logger';

export class MissedDoseJob {
  private doseService: DoseService;

  constructor() {
    this.doseService = new DoseService();
  }

  start(): void {
    // Run every hour to check for missed doses
    cron.schedule('0 * * * *', async () => {
      try {
        logger.info('Running missed dose detection job');
        const count = await this.doseService.markMissedDoses();
        logger.info(`Marked ${count} doses as missed`);
      } catch (error) {
        logger.error('Error in missed dose job', error);
      }
    });

    logger.info('Missed dose detection job scheduled (runs every hour)');
  }
}
