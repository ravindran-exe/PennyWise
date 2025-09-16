import { useState, useEffect } from "react";

const SearchFilter = ({ 
  expenses, 
  budgets, 
  onFilteredExpenses, 
  className = "" 
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBudget, setSelectedBudget] = useState("");
  const [sortBy, setSortBy] = useState("date-desc");
  const [dateRange, setDateRange] = useState({
    start: "",
    end: ""
  });

  const handleFilterChange = () => {
    let filtered = [...expenses];

    // Search by name or amount
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(expense => 
        expense.name.toLowerCase().includes(term) ||
        expense.amount.toString().includes(term)
      );
    }

    // Filter by budget category
    if (selectedBudget) {
      filtered = filtered.filter(expense => expense.budgetId === selectedBudget);
    }

    // Filter by date range
    if (dateRange.start) {
      const startDate = new Date(dateRange.start).getTime();
      filtered = filtered.filter(expense => expense.createdAt >= startDate);
    }
    
    if (dateRange.end) {
      const endDate = new Date(dateRange.end).getTime() + (24 * 60 * 60 * 1000 - 1); // End of day
      filtered = filtered.filter(expense => expense.createdAt <= endDate);
    }

    // Sort expenses
    switch (sortBy) {
      case "date-desc":
        filtered.sort((a, b) => b.createdAt - a.createdAt);
        break;
      case "date-asc":
        filtered.sort((a, b) => a.createdAt - b.createdAt);
        break;
      case "amount-desc":
        filtered.sort((a, b) => b.amount - a.amount);
        break;
      case "amount-asc":
        filtered.sort((a, b) => a.amount - b.amount);
        break;
      case "name-asc":
        filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "name-desc":
        filtered.sort((a, b) => b.name.localeCompare(a.name));
        break;
      default:
        break;
    }

    onFilteredExpenses(filtered);
  };

  // Call filter function whenever any filter changes
  useEffect(() => {
    handleFilterChange();
  }, [searchTerm, selectedBudget, sortBy, dateRange, expenses]);

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleBudgetChange = (e) => {
    setSelectedBudget(e.target.value);
  };

  const handleSortChange = (e) => {
    setSortBy(e.target.value);
  };

  const handleDateChange = (field, value) => {
    setDateRange(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedBudget("");
    setSortBy("date-desc");
    setDateRange({ start: "", end: "" });
  };

  return (
    <div className={`search-filter ${className}`}>
      <h3>Search & Filter</h3>
      
      <div className="filter-controls">
        {/* Search Input */}
        <div className="filter-group">
          <label htmlFor="search">Search Expenses</label>
          <input
            type="text"
            id="search"
            placeholder="Search by name or amount..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="filter-input"
          />
        </div>

        {/* Budget Filter */}
        <div className="filter-group">
          <label htmlFor="budget-filter">Filter by Budget</label>
          <select
            id="budget-filter"
            value={selectedBudget}
            onChange={handleBudgetChange}
            className="filter-select"
          >
            <option value="">All Budgets</option>
            {budgets.map(budget => (
              <option key={budget.id} value={budget.id}>
                {budget.name}
              </option>
            ))}
          </select>
        </div>

        {/* Sort Options */}
        <div className="filter-group">
          <label htmlFor="sort">Sort By</label>
          <select
            id="sort"
            value={sortBy}
            onChange={handleSortChange}
            className="filter-select"
          >
            <option value="date-desc">Date (Newest First)</option>
            <option value="date-asc">Date (Oldest First)</option>
            <option value="amount-desc">Amount (Highest First)</option>
            <option value="amount-asc">Amount (Lowest First)</option>
            <option value="name-asc">Name (A-Z)</option>
            <option value="name-desc">Name (Z-A)</option>
          </select>
        </div>

        {/* Date Range */}
        <div className="filter-group date-range">
          <label>Date Range</label>
          <div className="date-inputs">
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => handleDateChange("start", e.target.value)}
              className="filter-input date-input"
              placeholder="Start Date"
            />
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => handleDateChange("end", e.target.value)}
              className="filter-input date-input"
              placeholder="End Date"
            />
          </div>
        </div>

        {/* Clear Filters Button */}
        <div className="filter-group">
          <button 
            onClick={clearFilters}
            className="btn btn--outline clear-filters-btn"
            type="button"
          >
            Clear Filters
          </button>
        </div>
      </div>
    </div>
  );
};

export default SearchFilter;