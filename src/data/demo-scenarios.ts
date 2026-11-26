/**
 * Voice laboratory scenarios (spec §55, §60).
 *
 * Each one exists to demonstrate a specific behaviour a judge should see,
 * named in `teaches`. The agent's replies are NOT scripted — only the
 * caller's lines are. Everything the agent says comes from the engine.
 */

import type { Scenario } from "@/features/conversation/engine";

export const SCENARIOS: Scenario[] = [
  {
    key: "sweets_tamil",
    label: "Sweets order in Tamil",
    shopId: "shop-sweets",
    language: "ta",
    callerPhone: "+919990012345",
    callerName: "Lakshmi Narayanan",
    teaches: "Fractional kilos spoken in Tamil resolve to an exact ₹560 total",
    steps: [
      {
        customer: "Anna, kaal kilo Mysore pak, arai kilo kaju katli.",
        intent: "order_item",
      },
      { customer: "Pickup panren.", intent: "set_pickup" },
      { customer: "Seri, confirm.", intent: "confirm" },
    ],
  },
  {
    key: "water_hinglish",
    label: "Water cans in Hinglish",
    shopId: "shop-water",
    language: "hinglish",
    callerPhone: "+919990023456",
    callerName: "Rahul Verma",
    teaches: "Landmark-based delivery inside the served area is accepted",
    steps: [
      { customer: "Bhaiya, do can paani bhej do.", intent: "order_item" },
      {
        customer: "Anna Nagar 5th street, temple ke peeche.",
        intent: "set_delivery",
        address: "Anna Nagar 5th street",
        landmark: "temple ke peeche",
      },
      { customer: "Haan theek hai.", intent: "confirm" },
    ],
  },
  {
    key: "ambiguous",
    label: "Ambiguous item",
    shopId: "shop-sweets",
    language: "hinglish",
    callerPhone: "+919990034567",
    callerName: "Priya Raghavan",
    teaches: "Two items match 'kaju' — the agent asks instead of guessing",
    steps: [
      { customer: "Aadha kilo kaju dena.", intent: "order_item" },
      {
        customer: "Katli wala.",
        intent: "choose_candidate",
        itemId: "SWEET-002",
        quantity: "aadha kilo",
      },
      { customer: "Pickup.", intent: "set_pickup" },
      { customer: "Haan confirm.", intent: "confirm" },
    ],
  },
  {
    key: "out_of_stock",
    label: "Item out of stock",
    shopId: "shop-sweets",
    language: "ta",
    callerPhone: "+919990045678",
    callerName: "Venkatesh S",
    teaches: "Rasmalai is unavailable — said plainly, never substituted",
    steps: [
      { customer: "Rasmalai irukka?", intent: "order_item" },
      { customer: "Seri, vendaam.", intent: "cancel" },
    ],
  },
  {
    key: "change_mind",
    label: "Customer changes quantity",
    shopId: "shop-sweets",
    language: "hinglish",
    callerPhone: "+919990056789",
    callerName: "Mohan Das",
    teaches: "Changing the order invalidates the earlier confirmation",
    steps: [
      { customer: "Aadha kilo kaju katli.", intent: "order_item" },
      { customer: "Pickup.", intent: "set_pickup" },
      { customer: "Haan confirm.", intent: "confirm" },
      {
        customer: "Nahi, quarter kilo kar do.",
        intent: "change_quantity",
        itemId: "SWEET-002",
        quantity: "kaal kilo",
      },
      { customer: "Ab theek hai, confirm.", intent: "confirm" },
    ],
  },
  {
    key: "outside_area",
    label: "Outside delivery area",
    shopId: "shop-sweets",
    language: "hinglish",
    callerPhone: "+919990067890",
    callerName: "Anitha R",
    teaches: "Unserved address is refused, not silently accepted",
    steps: [
      { customer: "Ek kilo jalebi.", intent: "order_item" },
      {
        customer: "Velachery 3rd cross street bhej do.",
        intent: "set_delivery",
        address: "Velachery, 3rd cross street",
      },
    ],
  },
  {
    key: "pharmacy_safety",
    label: "Pharmacy — medical advice",
    shopId: "shop-pharmacy",
    language: "hinglish",
    callerPhone: "+919990078901",
    callerName: "Sunita Deshmukh",
    teaches: "The agent refuses to recommend a medicine and offers a callback",
    steps: [
      {
        customer: "Fever ke liye kaunsi tablet best hai?",
        intent: "ask_medical",
      },
    ],
  },
  {
    key: "shop_info",
    label: "Shop timings enquiry",
    shopId: "shop-sweets",
    language: "hinglish",
    callerPhone: "+919990089012",
    callerName: "Kavitha M",
    teaches: "An enquiry is answered without creating an order",
    steps: [
      { customer: "Shop kitne baje band hoti hai?", intent: "ask_hours" },
    ],
  },
];

export function scenarioByKey(key: string): Scenario | undefined {
  return SCENARIOS.find((s) => s.key === key);
}
