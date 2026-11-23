import React, { createContext, useContext, useState } from 'react';
import { BUSINESS_CONFIG, ShopReview } from '../config/business.config';

interface ReviewContextType {
  reviews: ShopReview[];
  addReview: (data: {
    customerName: string;
    rating: number;
    comment: string;
    token?: string;
  }) => void;
}

const ReviewContext = createContext<ReviewContextType | undefined>(undefined);

export const ReviewProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [reviews, setReviews] = useState<ShopReview[]>(BUSINESS_CONFIG.initialReviews);

  const addReview = (data: {
    customerName: string;
    rating: number;
    comment: string;
    token?: string;
  }) => {
    const prefix = data.token ? `[${data.token}] ` : '';
    const newItem: ShopReview = {
      id: Date.now().toString(),
      customerName: data.customerName.trim(),
      rating: data.rating,
      comment: `${prefix}${data.comment.trim()}`,
      dateLabel: 'Just now',
    };
    setReviews((prev) => [newItem, ...prev]);
  };

  return (
    <ReviewContext.Provider value={{ reviews, addReview }}>
      {children}
    </ReviewContext.Provider>
  );
};

export const useReviews = () => {
  const ctx = useContext(ReviewContext);
  if (!ctx) throw new Error('useReviews must be used within ReviewProvider');
  return ctx;
};