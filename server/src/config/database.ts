import { Pool, PoolConfig } from 'pg';
import logger from '../utils/logger';

class Database {
  private pool: Pool;

  constructor() {
    const config: PoolConfig = {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME || 'medtrack',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    };

    this.pool = new Pool(config);

    this.pool.on('error', (err) => {
      logger.error('Unexpected error on idle client', err);
    });
  }

  async query(text: string, params?: any[]) {
    try {
      const res = await this.pool.query(text, params);
      return res;
    } catch (error) {
      logger.error('Database query error', { text, error });
      throw error;
    }
  }

  async connect() {
    try {
      // Set timezone to IST (Asia/Kolkata)
      await this.pool.query("SET timezone = 'Asia/Kolkata'");
      const result = await this.pool.query('SELECT NOW()');
      logger.info('Database connected successfully', { 
        serverTime: result.rows[0].now,
        timezone: 'Asia/Kolkata (IST)' 
      });
    } catch (error) {
      logger.error('Database connection error', error);
      throw error;
    }
  }

  async close() {
    await this.pool.end();
    logger.info('Database connection closed');
  }

  getPool() {
    return this.pool;
  }
}

export default new Database();
