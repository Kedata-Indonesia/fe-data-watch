import { createContext, useContext } from 'react';

const fallback = {
  maybeAutoStart: () => {},
  start: () => Promise.resolve(),
  stop: () => {},
};

export const ProductTourContext = createContext(fallback);

export function useProductTour() {
  return useContext(ProductTourContext);
}
