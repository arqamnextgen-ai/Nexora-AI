/**
 * NEXORA Safe Voice Action Dispatcher & Allowlisted Map System
 * Enforces strict security: never executes arbitrary JavaScript or unverified code.
 */

export const ALLOWED_VOICE_ACTIONS = [
  'FOCUS_INCIDENT',
  'FOCUS_VEHICLE',
  'FOCUS_SHIPMENT',
  'FOCUS_LOCATION',
  'SHOW_BLOCKED_ROADS',
  'SHOW_ACTIVE_ALERTS',
  'SHOW_AFFECTED_AREA',
  'SHOW_PRIMARY_ROUTE',
  'SHOW_ALTERNATE_ROUTE',
  'OPEN_INCIDENT_PANEL',
  'OPEN_VEHICLE_PANEL',
  'OPEN_SHIPMENT_PANEL',
  'OPEN_ALERT_PANEL',
] as const;

export type AllowedVoiceAction = (typeof ALLOWED_VOICE_ACTIONS)[number];

export interface VoiceActionPayload {
  action: AllowedVoiceAction | string;
  target_type?: string | null;
  target_id?: string | number | null;
  data?: Record<string, any> | null;
  confirmation_required?: boolean;
  confirmation_prompt?: string | null;
  sensitive_action?: string | null;
}

const VOICE_ACTION_EVENT = 'nexora:voice-action';

/**
 * Dispatches an allowlisted action event to active MapViewer and dashboard subscribers.
 */
export function dispatchVoiceAction(payload: VoiceActionPayload): boolean {
  if (typeof window === 'undefined') return false;
  if (!payload.action) return false;

  // Strict allowlist validation
  const isAllowed = ALLOWED_VOICE_ACTIONS.includes(payload.action as AllowedVoiceAction);
  if (!isAllowed) {
    console.warn(`[NEXORA Security] Blocked disallowed action: ${payload.action}`);
    return false;
  }

  const customEvent = new CustomEvent(VOICE_ACTION_EVENT, { detail: payload });
  window.dispatchEvent(customEvent);
  return true;
}

/**
 * Subscribes a component (e.g. MapViewer, Dashboard) to allowlisted voice actions.
 */
export function subscribeToVoiceActions(
  handler: (payload: VoiceActionPayload) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  const listener = (event: Event) => {
    const customEvent = event as CustomEvent<VoiceActionPayload>;
    if (customEvent.detail) {
      handler(customEvent.detail);
    }
  };

  window.addEventListener(VOICE_ACTION_EVENT, listener);
  return () => {
    window.removeEventListener(VOICE_ACTION_EVENT, listener);
  };
}
