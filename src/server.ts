import express, { Request, Response } from 'express';
import { Shipment } from './models/shipment';
import { CourierApiClient } from './services/courierApiClient';
import { maskShipmentPii } from './utils/piiMasking';

export function createServer(courierClient?: CourierApiClient) {
  const app = express();
  app.use(express.json());

  const client = courierClient || new CourierApiClient();

  // In-memory store of shipments for demonstration / testing
  const shipmentStore = new Map<string, Shipment>();

  // Seed initial mock shipment matching mockup data
  shipmentStore.set('TRK-98234-881', {
    trackingReference: 'TRK-98234-881',
    orderId: 'ORD-55421',
    courierName: 'SwiftExpress',
    status: 'In Transit',
    estimatedDeliveryDate: 'Tomorrow, Oct 24 by 5:00 PM',
    recipientName: 'John Doe',
    recipientAddress: '123 Main St, Apt 4B, Austin, TX 78701',
    recipientEmail: 'john.doe@example.com',
    scanEvents: [
      { timestamp: '14:20', description: 'Package arrived at regional sorting facility', location: 'Austin TX' },
      { timestamp: '08:15', description: 'Departed transit hub', location: 'Dallas TX' },
      { timestamp: '22:00', description: 'Order picked up by SwiftExpress carrier', location: 'Origin Facility' }
    ]
  });

  // Health check endpoint
  app.get('/health', (req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  // Tracking reference lookup endpoint (FR-001, FR-002, NFR-002)
  app.get('/api/shipments/:ref', async (req: Request, res: Response) => {
    try {
      const ref = req.params.ref;
      const publicView = req.query.public !== 'false'; // default true for public PII masking

      // Search by tracking reference or order ID
      let shipment: Shipment | undefined = shipmentStore.get(ref);
      if (!shipment) {
        // Try finding by order ID
        for (const s of shipmentStore.values()) {
          if (s.orderId === ref) {
            shipment = s;
            break;
          }
        }
      }

      if (!shipment) {
        // Also query via courier client (which may handle external lookup)
        try {
          shipment = await client.getShipment(ref, shipmentStore);
        } catch {
          // ignore error here and return 404 below
        }
      }

      if (!shipment) {
        return res.status(404).json({ error: 'Shipment not found' });
      }

      // Fetch latest via courier client with caching & error handling
      try {
        shipment = await client.getShipment(shipment.trackingReference, shipmentStore);
      } catch (e) {
        // Fallback handled inside client or use existing shipment
      }

      const responseData = publicView ? maskShipmentPii(shipment) : shipment;
      return res.json(responseData);
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'Internal server error' });
    }
  });

  // Endpoint to seed or update shipments (useful for testing)
  app.post('/api/shipments', (req: Request, res: Response) => {
    const shipment: Shipment = req.body;
    if (!shipment.trackingReference) {
      return res.status(400).json({ error: 'trackingReference is required' });
    }
    shipmentStore.set(shipment.trackingReference, shipment);
    return res.status(201).json(shipment);
  });

  return { app, shipmentStore };
}
