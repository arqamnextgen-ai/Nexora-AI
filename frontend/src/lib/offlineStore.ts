import localforage from 'localforage';
import { OfflineIncidentReport } from './types';

// Configure localforage to use IndexedDB
localforage.config({
  name: 'NEXORA',
  storeName: 'offline_reports',
  description: 'Stores incident reports logged offline for automatic synchronization.',
});

const QUEUE_KEY = 'incident_queue';

export async function queueOfflineReport(report: Omit<OfflineIncidentReport, 'id'>): Promise<OfflineIncidentReport> {
  const reports = await getOfflineReports();
  const newReport: OfflineIncidentReport = {
    ...report,
    id: Math.random().toString(36).substr(2, 9), // Temporary ID
  };
  reports.push(newReport);
  await localforage.setItem(QUEUE_KEY, reports);
  return newReport;
}

export async function getOfflineReports(): Promise<OfflineIncidentReport[]> {
  try {
    const value = await localforage.getItem<OfflineIncidentReport[]>(QUEUE_KEY);
    return value || [];
  } catch (error) {
    console.error('Error fetching offline reports:', error);
    return [];
  }
}

export async function removeOfflineReport(id: string): Promise<void> {
  const reports = await getOfflineReports();
  const updated = reports.filter((r) => r.id !== id);
  await localforage.setItem(QUEUE_KEY, updated);
}

export async function clearOfflineReports(): Promise<void> {
  await localforage.setItem(QUEUE_KEY, []);
}