export interface ShopReview {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
  dateLabel: string;
}

export const BUSINESS_CONFIG = {
  name: "Ajit Electronics",
  tradeName: "Ajit Electronics",
  tagline: "भरोसा भी, सेवा भी!",
  primaryPhone: "+91 8789581957",
  whatsappPhone: "918789581957",
  services: [
    "Electronics Sale & Service",
    "DJ | Sound | Light | Tent"
  ],
  location: "Bokaro, Jharkhand",
  workingHours: "9:00 AM - 8:30 PM (Daily)",
  googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Bokaro+Jharkhand",
  socialLinks: {
    instagram: "https://instagram.com",
    facebook: "https://facebook.com",
    youtube: "https://youtube.com",
  },
  storePhotos: [
    {
      id: "sp1",
      titleEn: "Main Counter & Display",
      titleHi: "मेन काउंटर व डिस्प्ले",
      uri: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=70",
    },
    {
      id: "sp2",
      titleEn: "Wiring, Lights & Spares",
      titleHi: "वायरिंग, लाइट्स व पार्ट्स",
      uri: "https://images.unsplash.com/photo-1555664424-778a1e5e1b48?auto=format&fit=crop&w=900&q=70",
    },
  ],
  initialReviews: [
    {
      id: "rev-1",
      customerName: "Ankit Verma",
      rating: 5,
      comment: "Genuine parts and honest repair estimate. Fan and wiring work done cleanly.",
      dateLabel: "Recent",
    },
    {
      id: "rev-2",
      customerName: "Suresh Mahato",
      rating: 5,
      comment: "Good rates for LED lights, MCB and switches. Helpful service at the shop.",
      dateLabel: "Recent",
    },
  ] as ShopReview[],
  repairCategories: [
    { id: "mobile", nameEn: "Mobile Phone", nameHi: "मोबाइल फोन" },
    { id: "laptop", nameEn: "Laptop & PC", nameHi: "लैपटॉप व कंप्यूटर" },
    { id: "tv", nameEn: "Television / LED", nameHi: "टीवी / एलईडी" },
    { id: "sound", nameEn: "DJ / Sound / Light", nameHi: "डीजे / साउंड / लाइट" },
    { id: "electronics", nameEn: "Other Electronics", nameHi: "अन्य इलेक्ट्रॉनिक्स" },
  ],
};