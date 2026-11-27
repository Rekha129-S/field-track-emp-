"use client";

import { AreaField, Card, PageTitle, PrimaryButton, SelectField, TextField } from "@/components/ui";
import { usePortal } from "@/context/PortalContext";
import { formatDate, formatDateTime, todayKey } from "@/lib/format";
import type { ExpenseCategory, ExpenseInput, TravelMode } from "@/lib/types";
import { useState, type FormEvent } from "react";

const INITIAL = {
  expenseDate: todayKey(),
  category: "travel" as ExpenseCategory,
  travelMode: "private" as TravelMode,
  startLocation: "",
  destination: "",
  kilometers: "",
  ratePerKm: "2",
  amount: "",
  description: "",
};

const CATEGORIES: { value: ExpenseCategory; label: string }[] = [
  { value: "travel", label: "Travel" },
  { value: "food", label: "Food" },
  { value: "fuel", label: "Fuel" },
  { value: "parking", label: "Parking" },
  { value: "toll", label: "Toll" },
  { value: "other", label: "Other" },
];

export default function ExpensesPage() {
  const { data, pending, createExpense } = usePortal();
  const [form, setForm] = useState(INITIAL);
  const [receipt, setReceipt] = useState<File | null>(null);
  const [receiptError, setReceiptError] = useState("");
  if (!data) return null;

  const eligibleAttendance = data.attendance
    .filter((row) => row.isDailyRecord && row.status === "present" && row.checkIn)
    .sort((a, b) => b.workDate.localeCompare(a.workDate));
  const attendanceForDate = eligibleAttendance.find((row) => row.workDate === form.expenseDate);
  const expenses = data.expenses.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const currentMonth = todayKey().slice(0, 7);
  const monthlyExpenses = data.expenses
    .filter((expense) => expense.expenseDate.slice(0, 7) === currentMonth)
    .reduce((sum, expense) => sum + expense.amount, 0);
  const dailyExpenses = data.expenses.filter((expense) => expense.expenseDate === form.expenseDate);
  const kilometers = Number(form.kilometers) || 0;
  const rate = Number(form.ratePerKm) || 0;
  const calculatedTravel = Math.round(kilometers * rate * 100) / 100;
  const total = form.category === "travel" ? calculatedTravel : Number(form.amount) || 0;
  const fmtMoney = (value: number) => value.toLocaleString("en-IN", { style: "currency", currency: "INR" });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setReceiptError("");
    if (!attendanceForDate) return;
    if (receipt && receipt.size > 4 * 1024 * 1024) {
      setReceiptError("The receipt must be 4 MB or smaller.");
      return;
    }
    if (form.category === "travel" && (!form.startLocation.trim() || !form.destination.trim() || kilometers <= 0 || rate <= 0)) {
      setReceiptError("Enter the route, kilometres, and a rate greater than zero.");
      return;
    }
    if (form.category !== "travel" && Number(form.amount) <= 0) {
      setReceiptError("Enter an expense amount greater than zero.");
      return;
    }

    const input: ExpenseInput = {
      expenseDate: form.expenseDate,
      category: form.category,
      travelMode: form.category === "travel" ? form.travelMode : null,
      startLocation: form.category === "travel" ? form.startLocation : "",
      destination: form.category === "travel" ? form.destination : "",
      kilometers: form.category === "travel" ? kilometers : 0,
      ratePerKm: form.category === "travel" ? rate : 2,
      amount: total,
      description: form.description,
      receiptUrl: "",
      receiptName: "",
    };
    if (await createExpense(input, receipt)) {
      setForm({ ...INITIAL, expenseDate: form.expenseDate });
      setReceipt(null);
      const inputElement = document.getElementById("expense-receipt") as HTMLInputElement | null;
      if (inputElement) inputElement.value = "";
    }
  }

  return (
    <div>
      <PageTitle title="Expenses" subtitle="Submit multiple expenses against a Present attendance day. Travel is calculated as kilometres × your rate per kilometre." />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Metric label="Today's expenses" value={fmtMoney(data.expenses.filter((expense) => expense.expenseDate === todayKey()).reduce((sum, expense) => sum + expense.amount, 0))} />
        <Metric label="Today's kilometres" value={`${data.expenses.filter((expense) => expense.expenseDate === todayKey() && expense.category === "travel").reduce((sum, expense) => sum + expense.kilometers, 0)} km`} />
        <Metric label="Monthly expenses" value={fmtMoney(monthlyExpenses)} />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)]">
        <Card>
          <h3 className="mb-4 font-semibold text-ink">Submit an expense</h3>
          {eligibleAttendance.length === 0 ? (
            <p className="text-sm text-slate-600">Mark Present attendance before submitting expenses. <a href="/attendance" className="font-semibold text-emerald-700">Go to Attendance</a></p>
          ) : (
            <form onSubmit={(event) => void submit(event)} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <SelectField label="Expense date / daily report" value={form.expenseDate} onChange={(event) => setForm((current) => ({ ...current, expenseDate: event.target.value }))}>
                  {eligibleAttendance.map((row) => <option key={row.id} value={row.workDate}>{formatDate(row.workDate)}</option>)}
                </SelectField>
                <SelectField label="Category" value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value as ExpenseCategory }))}>
                  {CATEGORIES.map((category) => <option key={category.value} value={category.value}>{category.label}</option>)}
                </SelectField>
              </div>

              {form.category === "travel" ? (
                <>
                  <SelectField label="Travel type" value={form.travelMode} onChange={(event) => setForm((current) => ({ ...current, travelMode: event.target.value as TravelMode }))}>
                    <option value="private">Private</option>
                    <option value="public">Public</option>
                  </SelectField>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <TextField label="Starting location" value={form.startLocation} onChange={(event) => setForm((current) => ({ ...current, startLocation: event.target.value }))} required maxLength={160} />
                    <TextField label="Destination" value={form.destination} onChange={(event) => setForm((current) => ({ ...current, destination: event.target.value }))} required maxLength={160} />
                    <TextField label="Total kilometres" type="number" min="0.01" step="0.01" value={form.kilometers} onChange={(event) => setForm((current) => ({ ...current, kilometers: event.target.value }))} required />
                    <TextField label="Rate per KM (₹)" type="number" min="0.01" step="0.01" value={form.ratePerKm} onChange={(event) => setForm((current) => ({ ...current, ratePerKm: event.target.value }))} required />
                  </div>
                </>
              ) : (
                <TextField label="Expense amount (₹)" type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))} required />
              )}

              <AreaField label="Description" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder="Describe this expense." required maxLength={500} />
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-slate-600">Bill / receipt (optional, max 4 MB)</span>
                <input id="expense-receipt" type="file" accept="image/*,.pdf" onChange={(event) => setReceipt(event.target.files?.[0] ?? null)} className="block w-full text-sm text-slate-600" />
              </label>
              {receiptError ? <p role="alert" className="text-sm text-rose-700">{receiptError}</p> : null}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3">
                <span className="text-sm text-slate-600">{form.category === "travel" ? `${kilometers || 0} km × ${fmtMoney(rate)} / km` : `${form.category[0].toUpperCase()}${form.category.slice(1)} expense`}</span>
                <span className="text-lg font-bold text-ink">{fmtMoney(total)}</span>
              </div>
              <PrimaryButton type="submit" disabled={pending !== null || !attendanceForDate}>
                {pending === "expense" ? "Submitting…" : "Submit Expense"}
              </PrimaryButton>
            </form>
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <h3 className="font-semibold text-ink">{formatDate(form.expenseDate)} expense total</h3>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{fmtMoney(dailyExpenses.reduce((sum, expense) => sum + expense.amount, 0))}</p>
            <p className="mt-1 text-xs text-slate-500">{dailyExpenses.length} entr{dailyExpenses.length === 1 ? "y" : "ies"} linked to the same attendance report.</p>
          </Card>
          <Card>
            <h3 className="font-semibold text-ink">Expense history</h3>
            {expenses.length === 0 ? <p className="mt-2 text-sm text-slate-500">No expense entries yet.</p> : null}
            <ul className="mt-2 divide-y divide-slate-100">
              {expenses.map((expense) => (
                <li key={expense.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium capitalize text-ink">{expense.category} · {formatDate(expense.expenseDate)}</p>
                      <p className="mt-1 text-xs text-slate-500">{expense.description}</p>
                      {expense.category === "travel" ? <p className="mt-1 text-xs text-slate-500">{expense.startLocation} → {expense.destination} · {expense.kilometers} km × {fmtMoney(expense.ratePerKm)}/km · {expense.travelMode}</p> : null}
                      {expense.receiptUrl ? <a href={expense.receiptUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs font-semibold text-emerald-700">{expense.receiptName || "View receipt"}</a> : null}
                    </div>
                    <span className="shrink-0 font-semibold text-ink">{fmtMoney(expense.amount)}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">Submitted {formatDateTime(expense.createdAt)}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <Card><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-1 text-xl font-bold text-ink">{value}</p></Card>;
}
