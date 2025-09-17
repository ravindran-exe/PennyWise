// rrd imports
import { useLoaderData } from "react-router-dom";
import { useState } from "react";

// library import
import { toast } from "react-toastify";

// component imports
import Table from "../components/Table";
import SearchFilter from "../components/SearchFilter";

// helpers
import { deleteItem, fetchData, updateExpense } from "../helpers";

// loader
export async function expensesLoader() {
  const expenses = fetchData("expenses");
  const budgets = fetchData("budgets");
  return { expenses, budgets };
}

// action
export async function expensesAction({ request }) {
  const data = await request.formData();
  const { _action, ...values } = Object.fromEntries(data);

  if (_action === "deleteExpense") {
    try {
      deleteItem({
        key: "expenses",
        id: values.expenseId,
      });
      return toast.success("Expense deleted!");
    } catch (e) {
      throw new Error("There was a problem deleting your expense.");
    }
  }

  if (_action === "updateExpense") {
    try {
      updateExpense({
        id: values.expenseId,
        name: values.expenseName,
        amount: values.expenseAmount,
        budgetId: values.expenseBudget,
        date: values.expenseDate,
      });
      return toast.success("Expense updated!");
    } catch (e) {
      throw new Error("There was a problem updating your expense.");
    }
  }
}

const ExpensesPage = () => {
  const { expenses, budgets } = useLoaderData();
  const [filteredExpenses, setFilteredExpenses] = useState(expenses || []);

  return (
    <div className="grid-lg">
      <h1>All Expenses</h1>
      {expenses && expenses.length > 0 ? (
        <div className="grid-md">
          <SearchFilter 
            expenses={expenses}
            budgets={budgets || []}
            onFilteredExpenses={setFilteredExpenses}
          />
          <h2>
            Expenses <small>({filteredExpenses.length} of {expenses.length} total)</small>
          </h2>
          <Table expenses={filteredExpenses} />
        </div>
      ) : (
        <p>No Expenses to show</p>
      )}
    </div>
  );
};

export default ExpensesPage;
