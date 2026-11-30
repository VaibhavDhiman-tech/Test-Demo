import request from 'supertest';
import { createServer } from '../src/server';
import { CourierApiClient } from '../src/services/courierApiClient';
import { maskShipmentPii } from '../src/utils/piiMasking';
import { Shipment } from '../src/models/shipment';

describe('Shipment Tracking API & Services (T-001)', () => {
  let app: any;
  let shipmentStore: Map<string, Shipment>;

  beforeEach(() => {
    const serverInstance = createServer();
    app = serverInstance.app;
    shipmentStore = serverInstance.shipmentStore;
  });

  test('GET /api/shipments/:ref retrieves shipment by tracking reference with PII masked by default', async () => {
    const res = await request(app).get('/api/shipments/TRK-98234-881');
    expect(res.status).toBe(200);
    expect(res.body.trackingReference).toBe('TRK-98234-881');
    expect(res.body.courierName).toBe('SwiftExpress');
    expect(res.body.status).toBe('In Transit');
    // NFR-002: PII masking on public endpoints
    expect(res.body.recipientAddress).not.toContain('123 Main St');
    expect(res.body.recipientAddress).toContain('Austin, TX 78701');
    expect(res.body.recipientName).toBe('John D.');
    expect(res.body.recipientEmail).toBeUndefined();
    expect(res.body.scanEvents.length).toBe(3);
  });

  test('GET /api/shipments/:ref retrieves shipment by order ID', async () => {
    const res = await request(app).get('/api/shipments/ORD-55421');
    expect(res.status).toBe(200);
    expect(res.body.trackingReference).toBe('TRK-98234-881');
    expect(res.body.orderId).toBe('ORD-55421');
  });

  test('GET /api/shipments/:ref?public=false returns unmasked PII for authorized view', async () => {
    const res = await request(app).get('/api/shipments/TRK-98234-881?public=false');
    expect(res.status).toBe(200);
    expect(res.body.recipientAddress).toBe('123 Main St, Apt 4B, Austin, TX 78701');
    expect(res.body.recipientName).toBe('John Doe');
  });

  test('GET /api/shipments/:ref returns 404 for non-existent reference', async () => {
    const res = await request(app).get('/api/shipments/NON-EXISTENT');
    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });

  test('POST /api/shipments adds new shipment and allows lookup', async () => {
    const newShipment: Shipment = {
      trackingReference: 'TRK-NEW-123',
      orderId: 'ORD-999',
      courierName: 'FastLogistics',
      status: 'Processing',
      estimatedDeliveryDate: 'Friday, Oct 27',
      recipientName: 'Jane Smith',
      recipientAddress: '456 Oak Rd, Suite 200, Seattle, WA 98101',
      recipientEmail: 'jane@example.com',
      scanEvents: []
    };

    const postRes = await request(app).post('/api/shipments').send(newShipment);
    expect(postRes.status).toBe(201);
    expect(postRes.body.trackingReference).toBe('TRK-NEW-123');

    const getRes = await request(app).get('/api/shipments/TRK-NEW-123');
    expect(getRes.status).toBe(200);
    expect(getRes.body.courierName).toBe('FastLogistics');
    expect(getRes.body.recipientAddress).toContain('Seattle, WA 98101');
    expect(getRes.body.recipientAddress).not.toContain('456 Oak Rd');
  });

  test('CourierApiClient caching and fallback handling', async () => {
    const client = new CourierApiClient(1000); // 1 sec TTL
    const store = new Map<string, Shipment>();
    const testShipment: Shipment = {
      trackingReference: 'TRK-CACHE-TEST',
      orderId: 'ORD-CACHE',
      courierName: 'CacheCourier',
      status: 'In Transit',
      estimatedDeliveryDate: 'Tomorrow',
      scanEvents: []
    };
    store.set('TRK-CACHE-TEST', testShipment);

    // Initial fetch
    const first = await client.getShipment('TRK-CACHE-TEST', store);
    expect(first.courierName).toBe('CacheCourier');

    // Mutate store
    store.set('TRK-CACHE-TEST', {
      ...testShipment,
      status: 'Delivered'
    });

    // Second fetch within TTL should return cached 'In Transit' status
    const cached = await client.getShipment('TRK-CACHE-TEST', store);
    expect(cached.status).toBe('In Transit');

    // Invalidate cache
    client.invalidateCache('TRK-CACHE-TEST');

    // Fetch after invalidation should get updated 'Delivered' status
    const refreshed = await client.getShipment('TRK-CACHE-TEST', store);
    expect(refreshed.status).toBe('Delivered');
  });

  test('PII Masking utility handles various address formats correctly', async () => {
    const shipment: Shipment = {
      trackingReference: 'TRK-PII',
      orderId: 'ORD-PII',
      courierName: 'Test',
      status: 'In Transit',
      estimatedDeliveryDate: 'Today',
      recipientName: 'Alice B. Johnson',
      recipientAddress: '789 Pine Blvd, Chicago, IL 60601',
      recipientEmail: 'alice@example.com',
      scanEvents: []
    };

    const masked = maskShipmentPii(shipment);
    expect(masked.recipientName).toBe('Alice J.');
    expect(masked.recipientAddress).toBe('[Masked Street], Chicago, IL 60601');
    expect(masked.recipientEmail).toBeUndefined();
  });
});
