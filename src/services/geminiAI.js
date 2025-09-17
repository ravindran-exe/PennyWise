const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

export async function callGeminiAPI(prompt, context = '') {
  if (!GEMINI_API_KEY) {
    throw new Error('Gemini API key is not configured. Please add VITE_GEMINI_API_KEY to your .env file.');
  }

  try {
    const response = await fetch(`${API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `${context}\n\nUser Query: ${prompt}`
          }]
        }]
      })
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`);
    }

    const data = await response.json();
    return data.candidates[0].content.parts[0].text.trim();
  } catch (error) {
    console.error('Gemini API call failed:', error);
    throw error;
  }
}

export async function analyzeTransactions(expenses, budgets, userQuery) {
  const context = `
You are PennyWise AI, a personal finance assistant. You have access to the user's transaction data.

CURRENT DATA:
Expenses: ${JSON.stringify(expenses, null, 2)}
Budgets: ${JSON.stringify(budgets, null, 2)}

INSTRUCTIONS:
- Be helpful, concise, and financial-focused
- Provide insights about spending patterns, trends, and recommendations
- Format currency in INR (₹)
- If asked about specific transactions, search through the data
- Suggest practical money-saving tips
- Be encouraging about good financial habits
- If data is limited, acknowledge it and provide general advice
- Keep responses under 200 words unless detailed analysis is requested

USER CONTEXT:
- This is a personal expense tracking app
- User tracks expenses across different budget categories
- Each expense has: name, amount, date, and budget category
- User wants to understand their spending better
`;

  return await callGeminiAPI(userQuery, context);
}

export async function createExpenseFromNaturalLanguage(userInput, budgets) {
  const context = `
You are an expense parser. Extract expense information from natural language input.

AVAILABLE BUDGETS:
${budgets.map(b => `- ${b.name} (ID: ${b.id})`).join('\n')}

TASK:
Parse the user input and return a JSON object with expense details. If you can't extract clear information, return null.

RESPONSE FORMAT (JSON only, no explanation):
{
  "name": "expense description",
  "amount": number,
  "budgetId": "budget_id_from_list_above",
  "date": "YYYY-MM-DD" (optional, today if not specified)
}

EXAMPLES:
Input: "I spent 50 rupees on coffee this morning"
Output: {"name": "Coffee", "amount": 50, "budgetId": "food_budget_id"}

Input: "Bought groceries for 1200 yesterday"
Output: {"name": "Groceries", "amount": 1200, "budgetId": "groceries_budget_id", "date": "yesterday"}

Return null if the input is not about creating an expense.
`;

  try {
    const response = await callGeminiAPI(userInput, context);

    // Try to parse JSON response
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);

      // Validate required fields
      if (parsed && parsed.name && parsed.amount && parsed.budgetId) {
        // Convert "yesterday" to actual date
        if (parsed.date === "yesterday") {
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          parsed.date = yesterday.toISOString().split('T')[0];
        }

        return parsed;
      }
    }

    return null;
  } catch (error) {
    console.error('Failed to parse expense from natural language:', error);
    return null;
  }
}

export async function getFinancialAdvice(expenses, budgets, specificQuery = '') {
  const totalSpent = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const monthlyAverage = totalSpent / Math.max(1, new Date().getDate());

  const context = `
You are a financial advisor AI. Provide personalized advice based on user's spending data.

SPENDING SUMMARY:
- Total Expenses: ₹${totalSpent}
- Daily Average: ₹${monthlyAverage.toFixed(2)}
- Number of Transactions: ${expenses.length}
- Budget Categories: ${budgets.map(b => b.name).join(', ')}

PROVIDE:
- Spending analysis
- Budget recommendations
- Money-saving tips
- Financial goals suggestions
- Warning about overspending (if applicable)

Keep advice practical and actionable. Be encouraging about progress.
${specificQuery ? `\nSPECIFIC QUESTION: ${specificQuery}` : ''}
`;

  return await callGeminiAPI('Provide financial advice based on my spending data', context);
}

export async function searchTransactions(expenses, budgets, searchQuery) {
  const context = `
You are a transaction search assistant. Help find specific transactions based on user queries.

TRANSACTION DATA:
${expenses.map(exp => {
  const budget = budgets.find(b => b.id === exp.budgetId);
  return `- ${exp.name}: ₹${exp.amount} on ${new Date(exp.createdAt).toLocaleDateString()} (${budget?.name || 'Unknown'})`;
}).join('\n')}

TASK:
Search through transactions and provide relevant results. Include:
- Matching transactions
- Total amounts for searched criteria
- Insights about the searched data
- Suggestions for related queries

Format currency in INR (₹).
`;

  return await callGeminiAPI(searchQuery, context);
}