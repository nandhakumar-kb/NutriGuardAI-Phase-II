export type Role =
  'manager' | 'student' | 'farmer' | 'processor' | 'driver' | 'store' | 'cook';
export type Actor = { name: string; role: Role };
export type Need = {
  crop: string;
  kg: number;
  stock: number;
  price: number;
  grams: number;
  yieldPct: number;
}; // kg NET to purchase after stock
export type Plan = {
  date: string;
  meal: string;
  menu: string;
  forecast: number;
  servings: number;
  needs: Need[];
  source: string;
  batch: number;
  [key: string]: unknown;
};
export type Vote = {
  date: string;
  meal: string;
  attend: boolean;
  preference: string;
};
export type Lot = {
  grower?: string;
  planted?: string;
  crop: string;
  farm: string;
  location: string;
  kg: number;
  ready: string;
  expiry: string;
  cost: number;
  freight: number;
  price: number;
}; // date YYYY-MM-DD, INR/kg
export type Quote = {
  lot: string;
  kg: number;
  price: number;
  buyer: 'hostel' | 'processor';
};
export type Order = { quote: string; kg: number; extra: number };
export type Dispatch = { order: string; kg: number };
export type Receipt = { dispatch: string; accepted: number; rejected: number };
export type Payment = { order: string; paid: number };
export type Price = {
  crop: string;
  location: string;
  date: string;
  price: number;
  source: string;
};
export type Batch = { servings: number; lots: string[] }; // receipt event IDs
export type Review = {
  served: number;
  short: number;
  pan: number;
  plate: number;
  redistributed: number;
  compost: number;
}; // kg pan and plate discards, plus separate redistribution kg. compost subset of pan+plate
export type Feedback = { rating: number; comment: string };
export type Payload = {
  plan: Plan;
  vote: Vote;
  lot: Lot;
  quote: Quote;
  order: Order;
  dispatch: Dispatch;
  receipt: Receipt;
  sent: Payment;
  payment: Payment;
  price: Price;
  batch: Batch;
  review: Review;
  feedback: Feedback;
};
export type Entry<K extends keyof Payload = keyof Payload> = {
  id: string;
  kind: K;
  data: Payload[K];
  actor: string;
  at: string;
};
export type Props = {
  carry?: { demand: number; meal: string; menu: string };
  actor: Actor;
  device?: boolean;
  demo: boolean;
  events: Entry[];
  post: <K extends keyof Payload>(
    kind: K,
    data: Payload[K],
  ) => Promise<boolean>;
};
export function rows<K extends keyof Payload>(events: Entry[], kind: K) {
  return events.filter((e) => e.kind === kind) as Entry<K>[];
}
export const latestPlan = (events: Entry[]) =>
  rows(events, 'plan').at(-1)?.data;
