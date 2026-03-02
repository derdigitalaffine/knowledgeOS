import { Queue } from 'bullmq';
import { getRedisConnection } from './redis-connection';

const connection = getRedisConnection();

export const skillQueue = new Queue('skill-queue', { connection });
export const compressionQueue = new Queue('compression-queue', { connection });
export const tuningQueue = new Queue('tuning-queue', { connection });

