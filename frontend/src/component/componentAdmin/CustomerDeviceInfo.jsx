import React from 'react';

const CustomerDeviceInfo = ({ currentOrderData }) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm border border-border/60 rounded-lg p-3 bg-muted/30">
      <div className="flex flex-col gap-0.5">
        <span className="text-muted-foreground text-xs uppercase tracking-wider">
          IP Address
        </span>
        <span className="text-foreground break-all">
          {currentOrderData.ipAddress || '—'}
        </span>
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="text-muted-foreground text-xs uppercase tracking-wider">
          Device
        </span>
        <span
          className="text-foreground break-all"
          title={currentOrderData.deviceInfo || ''}
        >
          {currentOrderData.deviceInfo || '—'}
        </span>
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="text-muted-foreground text-xs uppercase tracking-wider">
          Order Source
        </span>
        <span className="text-foreground capitalize">
          {currentOrderData.orderSource || 'web'}
        </span>
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="text-muted-foreground text-xs uppercase tracking-wider">
          Order No
        </span>
        <span className="text-foreground font-mono">
          {currentOrderData.orderNo || '—'}
        </span>
      </div>
    </div>
  );
};

export default CustomerDeviceInfo;
