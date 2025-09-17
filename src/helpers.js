export const waait = () =>
  new Promise((res) => setTimeout(res, Math.random() * 800));
const generateRandomColor = () => {
  const existingBudgetLength = fetchData("budgets")?.length ?? 0;
  return `${existingBudgetLength * 34} 65% 50%`;
};

export const fetchData = (key) => {
  return JSON.parse(localStorage.getItem(key));
};


export const getAllMatchingItems = ({ category, key, value }) => {
  const data = fetchData(category) ?? [];
  return data.filter((item) => item[key] === value);
};

export const deleteItem = ({ key, id }) => {
  const existingData = fetchData(key);
  if (id) {
    const newData = existingData.filter((item) => item.id !== id);
    return localStorage.setItem(key, JSON.stringify(newData));
  }
  return localStorage.removeItem(key);
};

export const createBudget = ({ name, amount }) => {
  const newItem = {
    id: crypto.randomUUID(),
    name: name,
    createdAt: Date.now(),
    amount: +amount,
    color: generateRandomColor(),
  };
  const existingBudgets = fetchData("budgets") ?? [];
  return localStorage.setItem(
    "budgets",
    JSON.stringify([...existingBudgets, newItem])
  );
};

export const createExpense = ({ name, amount, budgetId, date }) => {
  const expenseDate = date ? new Date(date).getTime() : Date.now();
  const newItem = {
    id: crypto.randomUUID(),
    name: name,
    createdAt: expenseDate,
    amount: +amount,
    budgetId: budgetId,
  };
  const existingExpenses = fetchData("expenses") ?? [];
  return localStorage.setItem(
    "expenses",
    JSON.stringify([...existingExpenses, newItem])
  );
};

export const calculateSpentByBudget = (budgetId) => {
  const expenses = fetchData("expenses") ?? [];
  const budgetSpent = expenses.reduce((acc, expense) => {
    if (expense.budgetId !== budgetId) return acc;
    return (acc += expense.amount);
  }, 0);
  return budgetSpent;
};

// FORMATTING
export const formatDateToLocaleString = (epoch) =>
  new Date(epoch).toLocaleDateString();

export const formatPercentage = (amt) => {
  return amt.toLocaleString(undefined, {
    style: "percent",
    minimumFractionDigits: 0,
  });
};

export const formatCurrency = (amt) => {
  return amt.toLocaleString(undefined, {
    style: "currency",
    currency: "INR",
  });
};

// CSV Export functionality
export const exportToCSV = (data, filename) => {
  if (!data || data.length === 0) {
    throw new Error("No data to export");
  }

  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(","),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        if (typeof value === 'string' && value.includes(',')) {
          return `"${value}"`;
        }
        return value;
      }).join(",")
    )
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const updateExpense = ({ id, name, amount, budgetId, date }) => {
  const existingExpenses = fetchData("expenses") ?? [];
  const updatedExpenses = existingExpenses.map(expense => {
    if (expense.id === id) {
      return {
        ...expense,
        name: name || expense.name,
        amount: amount !== undefined ? +amount : expense.amount,
        budgetId: budgetId || expense.budgetId,
        createdAt: date ? new Date(date).getTime() : expense.createdAt,
      };
    }
    return expense;
  });
  return localStorage.setItem("expenses", JSON.stringify(updatedExpenses));
};

export const prepareExpensesForExport = () => {
  const expenses = fetchData("expenses") ?? [];
  const budgets = fetchData("budgets") ?? [];

  return expenses.map(expense => {
    const budget = budgets.find(b => b.id === expense.budgetId);
    return {
      "Expense Name": expense.name,
      "Amount (INR)": expense.amount,
      "Budget": budget ? budget.name : "Unknown",
      "Date": formatDateToLocaleString(expense.createdAt),
      "Created At": new Date(expense.createdAt).toISOString()
    };
  });
};
