/**
 * Cross-feature contracts. Features are built in parallel sessions; these shapes are the
 * agreed boundary between them. Extend (add optional fields) freely; renaming/removing
 * requires updating every feature that uses it.
 */
import type { ID, ISODate } from './types.ts';

// ---------- Events & menus (owned by feature: kds) ----------
/** A hospitality event in one of the rooms. Several run simultaneously across all 16 rooms. */
export interface VenueEvent {
  id: ID;
  branchId: ID;
  roomId: ID;
  name: string;
  startsAt: ISODate;
  guestCount: number;
  status: 'planned' | 'live' | 'closed';
  /** Event account (billing) id – owned by feature: payments. */
  accountId: ID | null;
}

/** Category drives routing to kitchen stations and printers. */
export type DishCategory =
  | 'starter'
  | 'main'
  | 'side'
  | 'dessert'
  | 'drink_soft'
  | 'drink_alcohol'
  | 'bread'
  | 'other';

export interface MenuItem {
  id: ID;
  name: string;
  category: DishCategory;
  /** Free tags used by routing rules: 'meat', 'dairy', 'fish', 'cold', 'hot', 'vegan', 'gluten_free' … */
  tags: string[];
  priceAgorot: number; // money is always integer agorot (1 ₪ = 100)
  vatRate?: number; // overrides the default rate when set
}

export interface EventMenuLine {
  eventId: ID;
  menuItemId: ID;
  /** Portion size per guest, e.g. "200 גר׳" */
  portion: string;
  /** Planned quantity = guests × portions per guest (computed or overridden) */
  quantity: number;
  prepInstructions: string;
  course: number; // 1 = first course …
}

// ---------- Orders (owned by feature: kds; created by waiter/POS) ----------
export interface OrderItem {
  id: ID;
  menuItemId: ID;
  name: string;
  category: DishCategory;
  tags: string[];
  quantity: number;
  notes: string;
  course: number;
}

export interface Order {
  id: ID; // client-generated (uuid) so offline orders have stable ids
  branchId: ID;
  eventId: ID | null;
  roomId: ID | null;
  tableLabel: string | null;
  items: OrderItem[];
  createdBy: ID; // employee
  createdAt: ISODate;
  status: 'open' | 'sent' | 'closed' | 'void';
}

/** Mutation `orders.submit` payload. Idempotency key = order.id + ':' + version. */
export interface OrderSubmitPayload {
  order: Order;
  version: number;
}

// ---------- Kitchen stations (owned by feature: kds) ----------
export interface KitchenStation {
  id: ID;
  branchId: ID;
  name: string; // "מטבח חם", "קינוחים", "בר" …
  kind: 'kitchen' | 'bar' | 'prep' | 'pass'; // pass = food collection / expo
  /** Routing: an item goes to this station if it matches ANY rule. Empty = default station. */
  rules: StationRule[];
  roomIds: ID[] | null; // null = all rooms
  isDefault: boolean;
  printerId: ID | null; // optional paper ticket alongside the screen
}
export interface StationRule {
  categories?: DishCategory[];
  tagsAny?: string[];
}

// ---------- Printing (owned by feature: printing) ----------
export type PrintDocType =
  | 'receipt'
  | 'kitchen_ticket'
  | 'bar_ticket'
  | 'guest_list'
  | 'prep_instructions'
  | 'invoice'
  | 'z_report';

/** Request other features send to the printing service (server-side function `requestPrint`). */
export interface PrintRequest {
  docType: PrintDocType;
  /** Entity the document is about (order id, payment id, event id…) */
  entityId: ID;
  /** Bump when the content changes (e.g. order edited) – same version never prints twice. */
  version: number;
  branchId: ID;
  /** Routing hints */
  roomId?: ID | null;
  stationId?: ID | null;
  categories?: DishCategory[];
  /** Explicit target printer overrides rules (e.g. device's own printer). */
  printerId?: ID | null;
  /** Render model – printing feature turns this into ESC/POS / CloudPRNT. */
  doc: PrintDoc;
  copy?: boolean; // reprint: printed with "העתק"
}

export interface PrintDoc {
  title: string;
  lines: PrintLine[];
}
export type PrintLine =
  | { kind: 'text'; text: string; size?: 1 | 2; bold?: boolean; align?: 'start' | 'center' | 'end' }
  | { kind: 'pair'; left: string; right: string; bold?: boolean }
  | { kind: 'divider' }
  | { kind: 'qr'; data: string }
  | { kind: 'cut' }
  | { kind: 'drawer' }; // open cash drawer

// ---------- Payments (owned by feature: payments) ----------
export type PaymentState = 'created' | 'pending' | 'approved' | 'declined' | 'cancelled' | 'unknown' | 'failed';

export interface PaymentIntent {
  id: ID; // client-generated, also the idempotency anchor
  branchId: ID;
  accountId: ID; // event account or POS check
  amountAgorot: number;
  method: 'card_integrated' | 'card_standalone' | 'cash' | 'other';
  terminalId: ID | null;
  state: PaymentState;
  providerRef: string | null;
  approvalCode: string | null;
  cardLast4: string | null;
  createdBy: ID;
  createdAt: ISODate;
  updatedAt: ISODate;
}

// ---------- Guests (owned by feature: workstations / hostess) ----------
export interface GuestCheckIn {
  guestId: ID;
  eventId: ID;
  /** Unique (guestId,eventId) on the server – a second check-in returns the first one. */
  checkedInAt: ISODate;
  deviceId: ID;
  employeeId: ID;
  partySize: number;
}
