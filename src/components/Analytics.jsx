import { useMemo } from "react";
import { fetchData, formatCurrency, formatDateToLocaleString } from "../helpers";

const Analytics = ({ budgets, expenses }) => {
  const analyticsData = useMemo(() => {
    if (!expenses || !budgets) return null;

    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth();

    // Monthly spending trends (last 6 months)
    const monthlyTrends = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date(currentYear, currentMonth - i, 1);
      const monthExpenses = expenses.filter(expense => {
        const expenseDate = new Date(expense.createdAt);
        return expenseDate.getMonth() === date.getMonth() && 
               expenseDate.getFullYear() === date.getFullYear();
      });
      
      monthlyTrends.push({
        month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        amount: monthExpenses.reduce((sum, exp) => sum + exp.amount, 0),
        count: monthExpenses.length
      });
    }

    // Budget vs Actual spending
    const budgetAnalysis = budgets.map(budget => {
      const budgetExpenses = expenses.filter(exp => exp.budgetId === budget.id);
      const totalSpent = budgetExpenses.reduce((sum, exp) => sum + exp.amount, 0);
      const percentage = budget.amount > 0 ? (totalSpent / budget.amount) * 100 : 0;
      
      return {
        name: budget.name,
        budgeted: budget.amount,
        spent: totalSpent,
        remaining: budget.amount - totalSpent,
        percentage: Math.min(percentage, 100),
        status: percentage >= 100 ? 'over' : percentage >= 80 ? 'warning' : 'good'
      };
    });

    // Category breakdown (by budget)
    const categoryBreakdown = budgets.map(budget => {
      const budgetExpenses = expenses.filter(exp => exp.budgetId === budget.id);
      const totalSpent = budgetExpenses.reduce((sum, exp) => sum + exp.amount, 0);
      
      return {
        name: budget.name,
        amount: totalSpent,
        color: `hsl(${budget.color})`,
        percentage: expenses.length > 0 ? (totalSpent / expenses.reduce((sum, exp) => sum + exp.amount, 0)) * 100 : 0
      };
    }).filter(item => item.amount > 0);

    return {
      monthlyTrends,
      budgetAnalysis,
      categoryBreakdown,
      totalSpent: expenses.reduce((sum, exp) => sum + exp.amount, 0),
      totalBudgeted: budgets.reduce((sum, budget) => sum + budget.amount, 0)
    };
  }, [budgets, expenses]);

  if (!analyticsData || !expenses?.length) {
    return (
      <div className="analytics">
        <h2>Analytics</h2>
        <p>No expense data available for analysis.</p>
      </div>
    );
  }

  const { monthlyTrends, budgetAnalysis, categoryBreakdown, totalSpent, totalBudgeted } = analyticsData;

  return (
    <div className="analytics">
      <h2>Analytics Dashboard</h2>
      
      {/* Summary Cards */}
      <div className="analytics-summary">
        <div className="summary-card">
          <h3>Total Spent</h3>
          <p className="amount">{formatCurrency(totalSpent)}</p>
        </div>
        <div className="summary-card">
          <h3>Total Budgeted</h3>
          <p className="amount">{formatCurrency(totalBudgeted)}</p>
        </div>
        <div className="summary-card">
          <h3>Remaining</h3>
          <p className={`amount ${totalBudgeted - totalSpent < 0 ? 'negative' : 'positive'}`}>
            {formatCurrency(totalBudgeted - totalSpent)}
          </p>
        </div>
      </div>

      {/* Monthly Trends Chart */}
      <div className="chart-section">
        <h3>Monthly Spending Trends</h3>
        <div className="bar-chart">
          {monthlyTrends.map((month, index) => {
            const maxAmount = Math.max(...monthlyTrends.map(m => m.amount));
            const minHeight = 4;
            const maxHeight = 180;
            const height = maxAmount > 0
              ? Math.max(minHeight, (month.amount / maxAmount) * maxHeight)
              : minHeight;

            return (
              <div key={index} className="bar-container">
                <div
                  className="bar"
                  style={{
                    height: `${height}px`,
                    backgroundColor: `hsl(${(index * 60) % 360} 65% 50%)`
                  }}
                  title={`${month.month}: ${formatCurrency(month.amount)}`}
                ></div>
                <span className="bar-label">{month.month}</span>
                <span className="bar-value">{formatCurrency(month.amount)}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Budget vs Actual */}
      <div className="chart-section">
        <h3>Budget vs Actual Spending</h3>
        <div className="budget-comparison">
          {budgetAnalysis.map((budget, index) => (
            <div key={index} className="budget-item">
              <div className="budget-header">
                <span className="budget-name">{budget.name}</span>
                <span className={`budget-status ${budget.status}`}>
                  {budget.percentage.toFixed(1)}%
                </span>
              </div>
              <div className="budget-bar">
                <div 
                  className={`budget-progress ${budget.status}`}
                  style={{ width: `${Math.min(budget.percentage, 100)}%` }}
                ></div>
              </div>
              <div className="budget-details">
                <span>Spent: {formatCurrency(budget.spent)}</span>
                <span>Budget: {formatCurrency(budget.budgeted)}</span>
                <span className={budget.remaining >= 0 ? 'positive' : 'negative'}>
                  {budget.remaining >= 0 ? 'Remaining' : 'Over'}: {formatCurrency(Math.abs(budget.remaining))}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="chart-section">
        <h3>Spending by Category</h3>
        <div className="pie-chart-container">
          <div className="category-list">
            {categoryBreakdown.map((category, index) => (
              <div key={index} className="category-item">
                <div 
                  className="category-color" 
                  style={{ backgroundColor: category.color }}
                ></div>
                <span className="category-name">{category.name}</span>
                <span className="category-amount">{formatCurrency(category.amount)}</span>
                <span className="category-percentage">({category.percentage.toFixed(1)}%)</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;