import { useEffect, useState, useCallback } from 'react';
import { getOfflineReports, removeOfflineReport } from '../lib/offlineStore';
import { api } from '../lib/api';

export function useOfflineSync() {
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [queueCount, setQueueCount] = useState<number>(0);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncErrors, setSyncErrors] = useState<string[]>([]);

  // Update connectivity status
  const updateOnlineStatus = useCallback(() => {
    setIsOnline(navigator.onLine);
  }, []);

  const refreshQueueCount = useCallback(async () => {
    const queue = await getOfflineReports();
    setQueueCount(queue.length);
  }, []);

  // Sync function to upload reports with photo support
  const triggerSync = useCallback(async () => {
    if (!navigator.onLine || syncing) return;

    const queue = await getOfflineReports();
    if (queue.length === 0) return;

    setSyncing(true);
    setSyncErrors([]);
    console.log(`[NEXORA Offline Sync] Connection restored! Syncing ${queue.length} offline incident reports...`);

    const errors: string[] = [];

    for (const report of queue) {
      try {
        // Build payload — include photo_url if photo_base64 available
        const payload: Record<string, any> = {
          incident_type: report.incident_type,
          severity: report.severity,
          description: `${report.description} [Offline Logged at ${report.timestamp}]`,
          longitude: report.longitude,
          latitude: report.latitude,
        };

        // If there's a base64 photo, attach it as photo_url
        // (In a real system, this would upload to file storage first and set the URL)
        if (report.photo_base64) {
          payload.photo_url = report.photo_base64.substring(0, 512); // Store first 512 chars as evidence reference
        }

        // Upload report to backend
        await api.post('/incidents', payload);

        console.log(`[NEXORA Offline Sync] Successfully synced offline report ${report.id} (${report.incident_type})`);

        // Remove successfully synced report from IndexedDB queue
        if (report.id) {
          await removeOfflineReport(report.id);
        }
      } catch (error: any) {
        const errMsg = `Failed to sync ${report.incident_type} (${report.id}): ${error?.message || 'Unknown error'}`;
        console.error('[NEXORA Offline Sync]', errMsg, error);
        errors.push(errMsg);
        // Keep failed items in the queue for retry on next reconnection
      }
    }

    const now = new Date().toLocaleTimeString('en-IN');
    setLastSyncedAt(now);
    setSyncErrors(errors);
    await refreshQueueCount();
    setSyncing(false);

    if (errors.length === 0) {
      console.log(`[NEXORA Offline Sync] All ${queue.length} reports synced successfully at ${now}`);
    } else {
      console.warn(`[NEXORA Offline Sync] Sync completed with ${errors.length} failures at ${now}`);
    }
  }, [syncing, refreshQueueCount]);

  useEffect(() => {
    // Initial check
    if (typeof window !== 'undefined') {
      setIsOnline(navigator.onLine);
      refreshQueueCount();

      window.addEventListener('online', updateOnlineStatus);
      window.addEventListener('offline', updateOnlineStatus);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', updateOnlineStatus);
        window.removeEventListener('offline', updateOnlineStatus);
      }
    };
  }, [updateOnlineStatus, refreshQueueCount]);

  // Trigger sync on transition to online
  useEffect(() => {
    if (isOnline) {
      triggerSync();
    }
  }, [isOnline, triggerSync]);

  return {
    isOnline,
    queueCount,
    syncing,
    lastSyncedAt,
    syncErrors,
    refreshQueueCount,
    triggerSync,
  };
}