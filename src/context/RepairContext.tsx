import React, { createContext, useContext, useState } from 'react';

export type RequestStatus = 'pending' | 'accepted' | 'diagnosing' | 'ready';

export interface CustomerRepairRequest {
  id: string;
  token: string;
  customerName: string;
  phone: string;
  itemType: string;
  photoUri: string;
  note: string;
  status: RequestStatus;
  createdAt: string;
}

interface RepairContextType {
  requests: CustomerRepairRequest[];
  submitRequest: (data: {
    customerName: string;
    phone: string;
    itemType: string;
    photoUri: string;
    note: string;
  }) => CustomerRepairRequest;
  acceptRequest: (id: string) => void;
  pendingRequests: CustomerRepairRequest[];
  acceptedRequests: CustomerRepairRequest[];
}

const initialRequests: CustomerRepairRequest[] = [
  {
    id: 'demo-1',
    token: 'REP-1024',
    customerName: 'Ramesh Prasad',
    phone: '+91 8789581957',
    itemType: 'Fan',
    photoUri: '',
    note: 'Slow speed / capacitor check',
    status: 'accepted',
    createdAt: 'Today',
  },
];

const RepairContext = createContext<RepairContextType | undefined>(undefined);

export const RepairProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [requests, setRequests] = useState<CustomerRepairRequest[]>(initialRequests);

  const submitRequest = (data: {
    customerName: string;
    phone: string;
    itemType: string;
    photoUri: string;
    note: string;
  }): CustomerRepairRequest => {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const newReq: CustomerRepairRequest = {
      id: Date.now().toString(),
      token: `REP-${randomNum}`,
      customerName: data.customerName.trim(),
      phone: data.phone.trim(),
      itemType: data.itemType,
      photoUri: data.photoUri,
      note: data.note.trim(),
      status: 'pending',
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setRequests((prev) => [newReq, ...prev]);
    return newReq;
  };

  const acceptRequest = (id: string) => {
    setRequests((prev) =>
      prev.map((req) => (req.id === id ? { ...req, status: 'accepted' } : req))
    );
  };

  const pendingRequests = requests.filter((r) => r.status === 'pending');
  const acceptedRequests = requests.filter((r) => r.status !== 'pending');

  return (
    <RepairContext.Provider
      value={{
        requests,
        submitRequest,
        acceptRequest,
        pendingRequests,
        acceptedRequests,
      }}
    >
      {children}
    </RepairContext.Provider>
  );
};

export const useRepair = () => {
  const ctx = useContext(RepairContext);
  if (!ctx) throw new Error('useRepair must be used within RepairProvider');
  return ctx;
};