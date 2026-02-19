/**
 * Admin formatting utilities for consistent data display across admin pages
 */

import type { Principal } from '@icp-sdk/core/principal';

/**
 * Truncate principal ID for display
 */
export function truncatePrincipal(principal: Principal, length: number = 8): string {
  const str = principal.toString();
  if (str.length <= length + 3) return str;
  return `${str.slice(0, length)}...`;
}

/**
 * Format timestamp to readable date
 */
export function formatDate(timestamp: bigint | number): string {
  const date = new Date(Number(timestamp) / 1000000);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Format timestamp to readable date and time
 */
export function formatDateTime(timestamp: bigint | number): string {
  const date = new Date(Number(timestamp) / 1000000);
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Format currency in INR
 */
export function formatINR(amount: number): string {
  return `₹${amount.toFixed(2)}`;
}

/**
 * Convert amount to INR using rate
 */
export function convertToINR(amount: number, rateToINR: number): number {
  return amount * rateToINR;
}

/**
 * Format coordinates for display
 */
export function formatCoordinates(lat: number, lng: number): string {
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}
