export type Priority = "high" | "medium" | "low";
export type TaskStatus = "pending" | "in_progress" | "completed";
export type LeaveStatus = "pending" | "approved" | "rejected" | "cancelled";
export type DataMode = "demo" | "supabase";
export type AttendanceStatus = "present" | "leave" | "weekly_off";
export type WorkType = "field_work" | "office_sitting" | "both";
export type WorkingArea = "city" | "ex_city" | "tour";
export type TravelMode = "private" | "public";
export type VisitFeedback = "good" | "average" | "poor";
export type ExpenseCategory = "travel" | "food" | "fuel" | "parking" | "toll" | "other";

export type AttendanceInput = {
  workType: WorkType;
  workingArea: WorkingArea;
  travelMode: TravelMode;
  remarks: string;
};

export type Profile = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  employeeCode: string;
  city: string;
  manager: string;
  joiningDate: string;
  avatarUrl: string;
  locationSharing: boolean;
  notifyTasks: boolean;
  notifyLeave: boolean;
  notifyAttendance: boolean;
};

export type Attendance = {
  id: string;
  workDate: string;
  isDailyRecord?: boolean;
  status?: AttendanceStatus;
  workType?: WorkType | null;
  workingArea?: WorkingArea | null;
  travelMode?: TravelMode | null;
  remarks?: string;
  checkIn: string | null;
  checkOut: string | null;
  checkInLat: number | null;
  checkInLng: number | null;
  checkInPhoto?: string;
  checkOutLat: number | null;
  checkOutLng: number | null;
  workMinutes: number | null;
  checkoutPhotos?: string[];
};

export type Distributor = {
  id: string;
  code: string;
  name: string;
  profileImage: string;
  mobile: string;
  landline: string;
  address: string;
  city: string;
  email: string;
  additionalInfo: string;
  lastVisitedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type DistributorInput = {
  code?: string;
  name: string;
  profileImage: string;
  mobile: string;
  landline: string;
  address: string;
  city: string;
  email: string;
  additionalInfo: string;
};

export type CustomerVisit = {
  id: string;
  attendanceId: string;
  distributorId: string;
  distributorName: string;
  checkIn: string;
  checkOut: string | null;
  checkInLat: number | null;
  checkInLng: number | null;
  checkOutLat: number | null;
  checkOutLng: number | null;
  durationMinutes: number | null;
  remarks: string;
  feedback: VisitFeedback | null;
  revisitDate: string | null;
  meetingTime: string | null;
  createdAt: string;
};

export type VisitCheckoutInput = {
  remarks: string;
  feedback: VisitFeedback;
  revisitDate: string | null;
  meetingTime: string | null;
};

export type Expense = {
  id: string;
  attendanceId: string;
  expenseDate: string;
  category: ExpenseCategory;
  travelMode: TravelMode | null;
  startLocation: string;
  destination: string;
  kilometers: number;
  ratePerKm: number;
  amount: number;
  description: string;
  receiptUrl: string;
  receiptName: string;
  createdAt: string;
};

export type ExpenseInput = {
  expenseDate: string;
  category: ExpenseCategory;
  travelMode: TravelMode | null;
  startLocation: string;
  destination: string;
  kilometers: number;
  ratePerKm: number;
  amount: number;
  description: string;
  receiptUrl: string;
  receiptName: string;
};

export type AdHocOrder = {
  id: string;
  attendanceId: string;
  visitId: string;
  distributorId: string;
  itemName: string;
  quantity: number;
  unit: string;
  notes: string;
  createdAt: string;
};

export type AdHocOrderInput = {
  distributorId: string;
  itemName: string;
  quantity: number;
  unit: string;
  notes: string;
};

export type LocationPing = {
  id: string;
  lat: number;
  lng: number;
  label: string;
  address: string;
  sharedAt: string;
};

export type Task = {
  id: string;
  title: string;
  priority: Priority;
  status: TaskStatus;
  dueDate: string;
  notes: string;
  createdAt: string;
};

export type Report = {
  id: string;
  title: string;
  summary: string;
  completed: string;
  pendingWork: string;
  remarks: string;
  attachmentName: string;
  attachmentUrl: string;
  createdAt: string;
};

export type LeaveRequest = {
  id: string;
  type: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: LeaveStatus;
  createdAt: string;
};

export type NotificationKind = "task" | "leave" | "attendance" | "announcement" | "general";

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  read: boolean;
  kind: NotificationKind;
  createdAt: string;
};

export type Bootstrap = {
  mode: DataMode;
  profile: Profile;
  attendance: Attendance[];
  distributors: Distributor[];
  visits: CustomerVisit[];
  expenses: Expense[];
  adHocOrders: AdHocOrder[];
  locations: LocationPing[];
  tasks: Task[];
  reports: Report[];
  leaves: LeaveRequest[];
  notifications: AppNotification[];
};

export type Database = {
  profile: Profile;
  password?: string;
  attendance: Attendance[];
  distributors?: Distributor[];
  visits?: CustomerVisit[];
  expenses?: Expense[];
  adHocOrders?: AdHocOrder[];
  locations: LocationPing[];
  tasks: Task[];
  reports: Report[];
  leaves: LeaveRequest[];
  notifications: AppNotification[];
};

export type LatLng = { lat: number; lng: number };

export type ProfilePatch = Partial<
  Pick<
    Profile,
    | "fullName"
    | "phone"
    | "city"
    | "avatarUrl"
    | "locationSharing"
    | "notifyTasks"
    | "notifyLeave"
    | "notifyAttendance"
  >
>;
