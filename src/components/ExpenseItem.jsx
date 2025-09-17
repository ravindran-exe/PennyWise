import { Link, useFetcher } from "react-router-dom";
import { TrashIcon, PencilIcon } from "@heroicons/react/24/solid";
import { useState } from "react";
import {
  formatCurrency,
  formatDateToLocaleString,
  getAllMatchingItems,
  fetchData,
} from "../helpers";

const ExpenseItem = ({ expense, showBudget }) => {
  const fetcher = useFetcher();
  const [isEditing, setIsEditing] = useState(false);

  const budget = getAllMatchingItems({
    category: "budgets",
    key: "id",
    value: expense.budgetId,
  })[0];

  const budgets = fetchData("budgets") ?? [];

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  const formatDateForInput = (timestamp) => {
    const date = new Date(timestamp);
    return date.toISOString().split('T')[0];
  };

  if (isEditing) {
    return (
      <>
        <td>
          <input
            type="text"
            name="expenseName"
            defaultValue={expense.name}
            className="expense-edit-input"
            form={`edit-form-${expense.id}`}
          />
        </td>
        <td>
          <input
            type="number"
            step="0.01"
            name="expenseAmount"
            defaultValue={expense.amount}
            className="expense-edit-input"
            form={`edit-form-${expense.id}`}
          />
        </td>
        <td>
          <input
            type="date"
            name="expenseDate"
            defaultValue={formatDateForInput(expense.createdAt)}
            className="expense-edit-input"
            form={`edit-form-${expense.id}`}
          />
        </td>
        {showBudget && (
          <td>
            <select
              name="expenseBudget"
              defaultValue={expense.budgetId}
              className="expense-edit-input"
              form={`edit-form-${expense.id}`}
            >
              {budgets.map((budgetOption) => (
                <option key={budgetOption.id} value={budgetOption.id}>
                  {budgetOption.name}
                </option>
              ))}
            </select>
          </td>
        )}
        <td>
          <div className="expense-edit-actions">
            <fetcher.Form method="post" id={`edit-form-${expense.id}`}>
              <input type="hidden" name="_action" value="updateExpense" />
              <input type="hidden" name="expenseId" value={expense.id} />
              {!showBudget && (
                <input type="hidden" name="expenseBudget" value={expense.budgetId} />
              )}
              <button type="submit" className="btn btn--small btn--dark">
                Save
              </button>
            </fetcher.Form>
            <button
              type="button"
              onClick={handleCancel}
              className="btn btn--small btn--outline"
            >
              Cancel
            </button>
          </div>
        </td>
      </>
    );
  }

  return (
    <>
      <td>{expense.name}</td>
      <td>{formatCurrency(expense.amount)}</td>
      <td>{formatDateToLocaleString(expense.createdAt)}</td>
      {showBudget && (
        <td>
          <Link
            to={`/budget/${budget.id}`}
            style={{
              "--accent": budget.color,
            }}
          >
            {budget.name}
          </Link>
        </td>
      )}
      <td>
        <div className="expense-actions">
          <button
            type="button"
            onClick={handleEdit}
            className="btn btn--small btn--outline"
            aria-label={`Edit ${expense.name} expense`}
          >
            <PencilIcon width={16} />
          </button>
          <fetcher.Form method="post">
            <input type="hidden" name="_action" value="deleteExpense" />
            <input type="hidden" name="expenseId" value={expense.id} />
            <button
              type="submit"
              className="btn btn--small btn--warning"
              aria-label={`Delete ${expense.name} expense`}
            >
              <TrashIcon width={16} />
            </button>
          </fetcher.Form>
        </div>
      </td>
    </>
  );
};
export default ExpenseItem;
