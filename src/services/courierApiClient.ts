import { Shipment } from '../models/shipment';

export interface CacheEntry {
  data: Shipment;
  timestamp: number;
}

export class CourierApiClient {
  private cache: Map<string, CacheEntry> = new Map();
  private cacheTtlMs: number;

  constructor(cacheTtlMs: number = 60 * 1000) { // default 1 minute cache TTL
    this.cacheTtlMs = cacheTtlMs;
  }

  /**
   * Fetch live shipment status from courier API or fallback to cache / mock store.
   */
  async getShipment(trackingReference: string, mockStore: Map<string, Shipment>): Promise<Shipment> {
    const cached = this.cache.get(trackingReference);
    const now = Date.now();

    // If cache is valid, return cached data (caching fallback / reliability)
    if (cached && (now - cached.timestamp < this.cacheTtlMs)) {
      return cached.data;
    }

    try {
      // Simulate external courier API call
      // In a real integration, this calls third-party carrier endpoint
      const shipment = mockStore.get(trackingReference);
      if (!shipment) {
        throw new Error(`Shipment not found for reference: ${trackingReference}`);
      }

      // Update cache
      this.cache.set(trackingReference, {
        data: shipment,
        timestamp: now,
      });

      return shipment;
    } catch (error) {
      // Graceful error handling: if live courier API fails or times out, fallback to cached data if available
      if (cached) {
        console.warn(`Courier API error for ${trackingReference}. Falling back to cached data. Error:`, error);
        return cached.data;
      }
      throw error;
    }
  }

  /**
   * Clear cache or invalidate entry
   */
  invalidateCache(trackingReference: string): void {
    this.cache.delete(trackingReference);
  }
}
