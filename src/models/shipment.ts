export interface ScanEvent {
  timestamp: string;
  description: string;
  location: string;
}

export interface Shipment {
  trackingReference: string;
  orderId: string;
  courierName: string;
  status: 'In Transit' | 'Delivered' | 'Delayed' | 'Exception' | 'Processing';
  estimatedDeliveryDate: string;
  recipientName?: string;
  recipientAddress?: string; // e.g. "123 Main St, Apt 4B, Austin, TX 78701"
  recipientEmail?: string;
  scanEvents: ScanEvent[];
  lastUpdated?: string;
}
