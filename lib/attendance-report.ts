import type { Attendance, Bootstrap, CustomerVisit, Expense } from "./types";

export type DailyAttendanceReport = {
  attendance: Attendance;
  visits: CustomerVisit[];
  expenses: Expense[];
  completedVisits: number;
  pendingVisits: number;
  remainingVisitSlots: number;
  totalKilometers: number;
  travelExpenses: number;
  totalExpenses: number;
  workingMinutes: number;
};

function workingMinutes(attendance: Attendance, now: number) {
  if (attendance.status !== "present") return 0;
  if (attendance.workMinutes != null) return attendance.workMinutes;
  if (!attendance.checkIn) return 0;
  const end = attendance.checkOut ? new Date(attendance.checkOut).getTime() : now;
  return Math.max(0, Math.floor((end - new Date(attendance.checkIn).getTime()) / 60000));
}

export function dailyAttendanceReports(data: Pick<Bootstrap, "attendance" | "visits" | "expenses">, now = Date.now()) {
  return data.attendance
    .filter((attendance) => attendance.isDailyRecord)
    .map((attendance): DailyAttendanceReport => {
      const visits = data.visits
        .filter((visit) => visit.attendanceId === attendance.id)
        .sort((a, b) => a.checkIn.localeCompare(b.checkIn));
      const expenses = data.expenses
        .filter((expense) => expense.attendanceId === attendance.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const completedVisits = visits.filter((visit) => visit.checkOut !== null).length;
      const pendingVisits = visits.filter((visit) => visit.checkOut === null).length;
      const travelExpenses = expenses
        .filter((expense) => expense.category === "travel")
        .reduce((sum, expense) => sum + expense.amount, 0);
      return {
        attendance,
        visits,
        expenses,
        completedVisits,
        pendingVisits,
        remainingVisitSlots: Math.max(0, 5 - visits.length),
        totalKilometers: expenses
          .filter((expense) => expense.category === "travel")
          .reduce((sum, expense) => sum + expense.kilometers, 0),
        travelExpenses,
        totalExpenses: expenses.reduce((sum, expense) => sum + expense.amount, 0),
        workingMinutes: workingMinutes(attendance, now),
      };
    })
    .sort((a, b) => b.attendance.workDate.localeCompare(a.attendance.workDate));
}
