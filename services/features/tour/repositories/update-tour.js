import dataWatchHttp from '@/services/http/data-watch-http';

/**
 * @param {{ version: number, status: 'completed' | 'skipped' }} payload
 */
const updateTour = async payload => {
  const res = await dataWatchHttp().put('/auth/tour', payload);
  return res.data;
};

export default updateTour;
