import type { Shop, Customer } from "@/types";

export const DEMO_SHOPS: Shop[] = [
  {
    shopId: "shop-sweets",
    name: "Sri Krishna Sweets",
    type: "sweets",
    ownerName: "Ramesh Kumar",
    locality: "T. Nagar",
    city: "Chennai",
    defaultLanguage: "ta",
    supportedLanguages: ["ta", "hi", "hinglish", "en"],
    greeting: {
      ta: "Vanakkam, Sri Krishna Sweets. Naan oru automated order assistant. Enna order pannalaam?",
      hi: "Namaste, Sri Krishna Sweets. Main ek automated order assistant hoon. Aap kya order karna chahenge?",
      en: "Hello, Sri Krishna Sweets. I am the shop's automated order assistant. What would you like to order?",
    },
    deliveryAreas: ["T. Nagar", "Mambalam", "Kodambakkam", "Saidapet"],
    minOrderPaise: 10000,
    openHours: { open: "09:00", close: "21:30" },
    timezone: "Asia/Kolkata",
    catalogueVersion: 1,
  },
  {
    shopId: "shop-water",
    name: "Shree Balaji Water Supply",
    type: "water",
    ownerName: "Suresh Yadav",
    locality: "Anna Nagar",
    city: "Chennai",
    defaultLanguage: "ta",
    supportedLanguages: ["ta", "hi", "hinglish", "en"],
    greeting: {
      ta: "Vanakkam, Shree Balaji Water Supply. Naan automated assistant. Ethanai can venum?",
      hi: "Namaste, Shree Balaji Water Supply. Main automated assistant hoon. Kitne can chahiye?",
      en: "Hello, Shree Balaji Water Supply. I am the automated assistant. How many cans would you like?",
    },
    deliveryAreas: ["Anna Nagar", "Shenoy Nagar", "Aminjikarai", "Kilpauk"],
    minOrderPaise: 5000,
    openHours: { open: "07:00", close: "20:00" },
    timezone: "Asia/Kolkata",
    catalogueVersion: 1,
  },
  {
    shopId: "shop-pharmacy",
    name: "Aarogya Medical Store",
    type: "pharmacy",
    ownerName: "Amit Sharma",
    locality: "Andheri East",
    city: "Mumbai",
    defaultLanguage: "hinglish",
    supportedLanguages: ["hi", "hinglish", "en"],
    greeting: {
      hi: "Namaste, Aarogya Medical Store. Main automated assistant hoon, pharmacist nahi. Main aapki request note kar sakta hoon.",
      en: "Hello, Aarogya Medical Store. I am an automated assistant, not a pharmacist. I can note your request.",
    },
    deliveryAreas: ["Andheri East", "Marol", "Chakala"],
    minOrderPaise: 5000,
    openHours: { open: "08:30", close: "22:00" },
    timezone: "Asia/Kolkata",
    catalogueVersion: 1,
  },
];

export function getShop(shopId: string): Shop | undefined {
  return DEMO_SHOPS.find((s) => s.shopId === shopId);
}

/**
 * Demo customers.
 * Phone numbers use the 99900xxxxx reserved-style test range and are masked
 * in every table view. Never seed a number that could reach a real person.
 */
export const DEMO_CUSTOMERS: Customer[] = [
  {
    customerId: "cust-001",
    shopId: "shop-sweets",
    phoneNormalized: "+919990012345",
    name: "Lakshmi Narayanan",
    preferredLanguage: "ta",
    createdAt: "2026-09-02T10:15:00.000Z",
  },
  {
    customerId: "cust-002",
    shopId: "shop-water",
    phoneNormalized: "+919990023456",
    name: "Rahul Verma",
    preferredLanguage: "hinglish",
    createdAt: "2026-08-19T06:40:00.000Z",
  },
  {
    customerId: "cust-003",
    shopId: "shop-sweets",
    phoneNormalized: "+919990034567",
    name: "Priya Raghavan",
    preferredLanguage: "ta",
    createdAt: "2026-10-11T13:05:00.000Z",
  },
  {
    customerId: "cust-004",
    shopId: "shop-water",
    phoneNormalized: "+919990045678",
    name: "Imran Qureshi",
    preferredLanguage: "hinglish",
    createdAt: "2026-07-28T05:20:00.000Z",
  },
  {
    customerId: "cust-005",
    shopId: "shop-pharmacy",
    phoneNormalized: "+919990056789",
    name: "Sunita Deshmukh",
    preferredLanguage: "hi",
    createdAt: "2026-10-30T16:45:00.000Z",
  },
];

/** Mask a phone for table display: +919990012345 -> +9199900***45 */
export function maskPhone(phone: string): string {
  if (phone.length < 6) return "****";
  return `${phone.slice(0, -5)}***${phone.slice(-2)}`;
}
