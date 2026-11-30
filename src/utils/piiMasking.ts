import { Shipment } from '../models/shipment';

/**
 * Mask PII on public tracking responses satisfying NFR-002.
 * E.g., full street address "123 Main St, Apt 4B, Austin, TX 78701" -> "Austin, TX 78701" or masked street.
 * Recipient name "John Doe" -> "J. Doe" or masked.
 */
export function maskShipmentPii(shipment: Shipment): Shipment {
  const masked = { ...shipment };

  if (masked.recipientAddress) {
    masked.recipientAddress = maskAddress(masked.recipientAddress);
  }

  if (masked.recipientName) {
    masked.recipientName = maskName(masked.recipientName);
  }

  // Remove recipient email from public view entirely
  delete masked.recipientEmail;

  return masked;
}

function maskAddress(address: string): string {
  // If address has parts separated by commas, keep city, state, zip and mask street address
  const parts = address.split(',').map(p => p.trim());
  if (parts.length >= 3) {
    // e.g. ["123 Main St", "Apt 4B", "Austin", "TX 78701"] or similar
    const cityStateZip = parts.slice(-2).join(', ');
    return `[Masked Street], ${cityStateZip}`;
  } else if (parts.length === 2) {
    return `[Masked Street], ${parts[1]}`;
  }
  return '[Masked Address]';
}

function maskName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    const firstName = parts[0];
    const lastNameInitial = parts[parts.length - 1].charAt(0);
    return `${firstName} ${lastNameInitial}.`;
  }
  return '[Masked Name]';
}
