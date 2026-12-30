import { useQuery } from '@tanstack/react-query';
import getProfile from '../repositories/get-profile';

const useProfile = (options = {}) => {
  const query = useQuery({
    queryKey: ['profile'],
    queryFn: () => {
      return getProfile();
    },
    ...options,
  });

  return query;
};

export default useProfile;
