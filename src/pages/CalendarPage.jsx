import { useLoaderData } from "react-router-dom";
import { useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { fetchData, formatCurrency, formatDateToLocaleString } from "../helpers";

export function calendarLoader() {
  const expenses = fetchData("expenses");
  const budgets = fetchData("budgets");
  return { expenses, budgets };
}

const CalendarPage = () => {
  const { expenses, budgets } = useLoaderData();
  const [currentDate, setCurrentDate] = useState(new Date());

  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

  const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
  const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);
  const firstDayOfWeek = firstDayOfMonth.getDay();
  const daysInMonth = lastDayOfMonth.getDate();

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const getExpensesForDate = (day) => {
    if (!expenses) return [];

    const targetDate = new Date(currentYear, currentMonth, day);
    const targetDateString = targetDate.toDateString();

    return expenses.filter(expense => {
      const expenseDate = new Date(expense.createdAt);
      return expenseDate.toDateString() === targetDateString;
    });
  };

  const getTotalForDate = (day) => {
    const dayExpenses = getExpensesForDate(day);
    return dayExpenses.reduce((total, expense) => total + expense.amount, 0);
  };

  const getMonthlyTotal = () => {
    if (!expenses) return 0;

    return expenses
      .filter(expense => {
        const expenseDate = new Date(expense.createdAt);
        return expenseDate.getMonth() === currentMonth &&
               expenseDate.getFullYear() === currentYear;
      })
      .reduce((total, expense) => total + expense.amount, 0);
  };

  const getMonthlyExpenseCount = () => {
    if (!expenses) return 0;

    return expenses.filter(expense => {
      const expenseDate = new Date(expense.createdAt);
      return expenseDate.getMonth() === currentMonth &&
             expenseDate.getFullYear() === currentYear;
    }).length;
  };

  const getSpendingAnalytics = () => {
    if (!expenses) return { averageDaily: 0, highestDay: 0, spendingDays: 0, weekdaySpending: 0, weekendSpending: 0 };

    const monthExpenses = expenses.filter(expense => {
      const expenseDate = new Date(expense.createdAt);
      return expenseDate.getMonth() === currentMonth &&
             expenseDate.getFullYear() === currentYear;
    });

    const dailyTotals = {};
    let weekdaySpending = 0;
    let weekendSpending = 0;

    monthExpenses.forEach(expense => {
      const date = new Date(expense.createdAt);
      const day = date.getDate();
      const dayOfWeek = date.getDay();

      if (!dailyTotals[day]) dailyTotals[day] = 0;
      dailyTotals[day] += expense.amount;

      if (dayOfWeek === 0 || dayOfWeek === 6) {
        weekendSpending += expense.amount;
      } else {
        weekdaySpending += expense.amount;
      }
    });

    const dailyAmounts = Object.values(dailyTotals);
    const spendingDays = dailyAmounts.length;
    const totalSpent = getMonthlyTotal();
    const averageDaily = spendingDays > 0 ? totalSpent / spendingDays : 0;
    const highestDay = Math.max(0, ...dailyAmounts);

    return {
      averageDaily,
      highestDay,
      spendingDays,
      weekdaySpending,
      weekendSpending,
      totalSpent
    };
  };

  const analytics = getSpendingAnalytics();

  const getBudgetForExpense = (expenseId) => {
    if (!budgets) return null;
    const expense = expenses.find(exp => exp.id === expenseId);
    return budgets.find(budget => budget.id === expense?.budgetId);
  };

  const renderCalendarDays = () => {
    const days = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      days.push(
        <div key={`empty-${i}`} className="calendar-day empty"></div>
      );
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dayExpenses = getExpensesForDate(day);
      const dayTotal = getTotalForDate(day);
      const isToday = new Date().toDateString() === new Date(currentYear, currentMonth, day).toDateString();

      days.push(
        <div key={day} className={`calendar-day ${isToday ? 'today' : ''}`}>
          <div className="day-number">{day}</div>
          {dayExpenses.length > 0 && (
            <div className="day-expenses">
              <div className="day-total-container">
                <div className="day-total">{formatCurrency(dayTotal)}</div>
                <div className="expense-count">{dayExpenses.length} items</div>
              </div>
              <div className="expense-list">
                {dayExpenses.slice(0, 2).map((expense, index) => {
                  const budget = getBudgetForExpense(expense.id);
                  return (
                    <div
                      key={expense.id}
                      className="expense-item"
                      style={{
                        backgroundColor: budget?.color || '#e5e7eb',
                        borderLeft: `3px solid ${budget?.color || '#6b7280'}`
                      }}
                      title={`${expense.name} - ${formatCurrency(expense.amount)}`}
                    >
                      <span className="expense-name">{expense.name}</span>
                      <span className="expense-amount">{formatCurrency(expense.amount)}</span>
                    </div>
                  );
                })}
                {dayExpenses.length > 2 && (
                  <div className="more-expenses" title={`${dayExpenses.length - 2} more expenses`}>
                    +{dayExpenses.length - 2} more
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      );
    }

    return days;
  };

  return (
    <div className="calendar-page">
      <div className="calendar-header">
        <div className="calendar-navigation">
          <button onClick={goToPreviousMonth} className="nav-btn">
            <ChevronLeftIcon />
          </button>
          <h1 className="calendar-title">
            {monthNames[currentMonth]} {currentYear}
          </h1>
          <button onClick={goToNextMonth} className="nav-btn">
            <ChevronRightIcon />
          </button>
        </div>

        <div className="month-summary">
          <div className="summary-item">
            <span className="summary-label">Total Spent:</span>
            <span className="summary-value accent">{formatCurrency(getMonthlyTotal())}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Transactions:</span>
            <span className="summary-value">{getMonthlyExpenseCount()}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Avg Daily:</span>
            <span className="summary-value">{formatCurrency(analytics.averageDaily)}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Highest Day:</span>
            <span className="summary-value">{formatCurrency(analytics.highestDay)}</span>
          </div>
        </div>
      </div>

      <div className="analytics-section">
        <div className="analytics-card">
          <h3>📊 Spending Insights</h3>
          <div className="insights-grid">
            <div className="insight-item">
              <span className="insight-label">Active Spending Days:</span>
              <span className="insight-value">{analytics.spendingDays} days</span>
            </div>
            <div className="insight-item">
              <span className="insight-label">Weekday Spending:</span>
              <span className="insight-value">{formatCurrency(analytics.weekdaySpending)}</span>
            </div>
            <div className="insight-item">
              <span className="insight-label">Weekend Spending:</span>
              <span className="insight-value">{formatCurrency(analytics.weekendSpending)}</span>
            </div>
            <div className="insight-item">
              <span className="insight-label">Spending Ratio:</span>
              <span className="insight-value">
                {analytics.totalSpent > 0
                  ? `${Math.round((analytics.weekdaySpending / analytics.totalSpent) * 100)}% weekday`
                  : 'No data'
                }
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="calendar-container">
        <div className="calendar-grid">
          <div className="day-headers">
            {dayNames.map(day => (
              <div key={day} className="day-header">{day}</div>
            ))}
          </div>
          <div className="calendar-days">
            {renderCalendarDays()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CalendarPage;