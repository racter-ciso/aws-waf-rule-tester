import { useContext } from 'react';
import { AppContext } from './AppContextDef';

/**
 * Hook to use the app context
 */
export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
