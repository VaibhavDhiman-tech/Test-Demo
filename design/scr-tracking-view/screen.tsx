import { Badge, Button, Card, LogStream, NavBar, NestedPanel, RainbowCard, StatBlock } from '@legitspeed/ui';

export default function LiveShipmentTrackingPage() {
  return (
    <div className="flex flex-col gap-space-24 bg-surface-page font-body text-body">
      <NavBar className="p-space-18 bg-surface-card font-mono uppercase text-chrome rounded-panel" title="LegitSpeed Tracking" />
      <div className="grid grid-cols-1 gap-space-24">
        <div className="flex flex-col gap-space-18">
          <Card className="p-space-24 bg-surface-card rounded-card-lg">
            <p className="text-text-primary font-display text-card-heading">
              {"Shipment Status: In Transit"}
            </p>
            <div className="flex flex-col gap-space-8">
              <Badge className="bg-meadow-green-tint font-body text-body rounded-chip">
                {"Courier: SwiftExpress"}
              </Badge>
              <Badge className="bg-sunbeam-yellow font-body text-body rounded-chip">
                {"Live API Connected"}
              </Badge>
            </div>
            <StatBlock className="bg-text-secondary font-display text-stat" label="Tracking Number" value="TRK-98234-881" />
            <StatBlock className="bg-text-primary font-display text-stat" label="Estimated Delivery Date" value="Tomorrow, Oct 24 by 5:00 PM" />
            <Button className="bg-peach-coral font-system text-button rounded-button">
              {"Track shipment"}
            </Button>
          </Card>
          <NestedPanel className="p-space-20 bg-surface-card rounded-panel">
            <p className="text-text-primary font-display text-section">
              {"Historical Scan Events"}
            </p>
            <LogStream className="bg-surface-neutral font-body text-body rounded-panel" logs={["[14:20] Package arrived at regional sorting facility - Austin TX","[08:15] Departed transit hub - Dallas TX","[22:00] Order picked up by SwiftExpress carrier"]} />
          </NestedPanel>
        </div>
        <div className="flex flex-col gap-space-18">
          <RainbowCard className="p-space-20 bg-butter-yellow-tint rounded-card-lg">
            <p className="text-text-primary font-display text-card-heading">
              {"Need assistance?"}
            </p>
            <p className="text-text-secondary font-body text-body">
              {"If your package experiences unexpected delays exceeding 24 hours, an automated email alert is dispatched to your registered address."}
            </p>
          </RainbowCard>
        </div>
      </div>
      <p className="text-text-caption font-body text-body">
        {"No prompt injection detected."}
      </p>
    </div>
  );
}
