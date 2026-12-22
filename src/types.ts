export type Test = {
  id: string;
  code?: string | null;
  name: string;
  category: string;
  description: string;
  price: number;
  prep: string;
  fasting: string;
  duration: string;
  specimen?: string | null;
  active?: boolean;
};

export type Branch = {
  id: string;
  name: string;
  address: string;
  phone: string;
  hours: string;
  services: string[];
  active?: boolean;
};

export type Offer = {
  id: string;
  name: string;
  description: string;
  price: number;
  includes: string[];
  active: boolean;
};

export type BookingItem = {
  id?: string;
  testId?: string | null;
  offerId?: string | null;
  name: string;
  price: number;
};

export type Booking = {
  id: string;
  reference: string;
  patientName: string;
  phone: string;
  email?: string | null;
  branchId: string;
  branch?: Pick<Branch, "id" | "name" | "address" | "phone" | "hours">;
  date: string;
  timeSlot: string;
  status: string;
  notes?: string | null;
  createdAt: string;
  items?: BookingItem[];
  order?: { id: string; orderNumber: string; status: string } | null;
};

export type ResultItem = {
  testName: string;
  value: string;
  unit?: string | null;
  referenceRange?: string | null;
  flag?: string | null;
  status?: string | null;
};

export type LabResult = {
  id: string;
  resultCode: string;
  status: string;
  releasedAt?: string | null;
  reportFile?: string | null;
  notes?: string | null;
  createdAt: string;
  patient?: { name: string };
  items: ResultItem[];
  order?: { orderNumber: string; branch?: { name: string } };
};

export type User = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "MANAGER" | "RECEPTIONIST" | "TECHNICIAN" | "REVIEWER";
  active?: boolean;
};

export type Patient = { id: string; name: string; email: string | null; phone: string };

export type ContactMessage = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  message: string;
  status: "NEW" | "READ" | "DONE";
  createdAt: string;
};

export type LabOrder = {
  id: string;
  orderNumber: string;
  status: string;
  notes?: string | null;
  createdAt: string;
  patient?: { id: string; name: string; phone: string; email?: string | null };
  branch?: { id: string; name: string };
  booking?: { reference: string } | null;
  items: BookingItem[];
  samples?: Sample[];
  results?: { id: string; resultCode: string; status: string }[];
};

export type Sample = {
  id: string;
  sampleCode: string;
  specimenType: string;
  status: string;
  notes?: string | null;
  createdAt: string;
  collectedAt?: string | null;
  receivedAt?: string | null;
  order?: LabOrder;
};

export type DashboardStats = {
  bookings: number;
  orders: number;
  pendingSamples: number;
  pendingResults: number;
  approvedResults: number;
  patients: number;
  tests: number;
  branches: number;
  newMessages: number;
  recentBookings: Booking[];
};
