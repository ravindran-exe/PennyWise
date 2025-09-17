import { useState, useRef, useEffect } from 'react';
import { useFetcher } from 'react-router-dom';
import {
  PaperAirplaneIcon,
  ChatBubbleLeftRightIcon,
  XMarkIcon,
  UserIcon,
  CpuChipIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  LightBulbIcon
} from '@heroicons/react/24/solid';
import { toast } from 'react-toastify';
import {
  analyzeTransactions,
  createExpenseFromNaturalLanguage,
  getFinancialAdvice,
  searchTransactions
} from '../services/geminiAI';
import { fetchData, createExpense } from '../helpers';

const FloatingChatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'ai',
      content: `Hello! I'm PennyWise AI 🤖💰

I can help you:
• Create expenses: "I spent 50 on coffee"
• Analyze spending patterns
• Search transactions
• Give financial advice

What can I help you with?`,
      timestamp: new Date()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [pendingExpense, setPendingExpense] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const expenses = fetchData("expenses") || [];
  const budgets = fetchData("budgets") || [];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const addMessage = (type, content) => {
    const newMessage = {
      id: Date.now(),
      type,
      content,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, newMessage]);
    return newMessage;
  };

  const findBestBudgetMatch = (expenseName, amount) => {
    const name = expenseName.toLowerCase();

    // Exact keyword matching
    const keywordMatches = {
      'food': ['food', 'meal', 'lunch', 'dinner', 'breakfast', 'snack', 'restaurant', 'cafe', 'coffee', 'tea'],
      'groceries': ['grocery', 'groceries', 'supermarket', 'vegetables', 'fruits', 'market'],
      'transport': ['petrol', 'gas', 'fuel', 'taxi', 'uber', 'bus', 'metro', 'transport', 'parking'],
      'entertainment': ['movie', 'cinema', 'game', 'entertainment', 'fun', 'party', 'club'],
      'shopping': ['shopping', 'clothes', 'shirt', 'shoes', 'dress', 'buy', 'purchase'],
      'bills': ['bill', 'electricity', 'water', 'internet', 'phone', 'rent', 'utility'],
      'healthcare': ['doctor', 'medicine', 'hospital', 'pharmacy', 'health', 'medical']
    };

    // Find budget matches
    for (const budget of budgets) {
      const budgetName = budget.name.toLowerCase();

      // Direct name match
      if (name.includes(budgetName) || budgetName.includes(name)) {
        return { budget, confidence: 'high' };
      }

      // Keyword matching
      for (const [category, keywords] of Object.entries(keywordMatches)) {
        if (budgetName.includes(category)) {
          for (const keyword of keywords) {
            if (name.includes(keyword)) {
              return { budget, confidence: 'medium' };
            }
          }
        }
      }
    }

    return null;
  };

  const handleBudgetSelection = (budgetId) => {
    if (pendingExpense) {
      try {
        createExpense({
          name: pendingExpense.name,
          amount: pendingExpense.amount,
          budgetId: budgetId,
          date: pendingExpense.date
        });

        const budget = budgets.find(b => b.id === budgetId);
        addMessage('ai', `✅ Perfect! I've added your expense:

**${pendingExpense.name}** - ₹${pendingExpense.amount}
Category: ${budget?.name}
${pendingExpense.date ? `Date: ${pendingExpense.date}` : 'Date: Today'}

The expense has been saved! Anything else I can help with?`);

        toast.success(`Expense "${pendingExpense.name}" created!`);
        setPendingExpense(null);

        // Refresh the page data
        setTimeout(() => window.location.reload(), 1000);

      } catch (error) {
        addMessage('ai', `Sorry, I couldn't save the expense. Error: ${error.message}`);
        setPendingExpense(null);
      }
    }
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage = inputValue.trim();
    setInputValue('');
    addMessage('user', userMessage);
    setIsLoading(true);

    try {
      // Check if user wants to create an expense
      if (userMessage.toLowerCase().includes('spent') ||
          userMessage.toLowerCase().includes('bought') ||
          userMessage.toLowerCase().includes('paid') ||
          userMessage.toLowerCase().includes('add expense')) {

        const expenseData = await createExpenseFromNaturalLanguage(userMessage, budgets);

        if (expenseData) {
          // Find best budget match
          const budgetMatch = findBestBudgetMatch(expenseData.name, expenseData.amount);

          if (budgetMatch && budgetMatch.confidence === 'high') {
            // High confidence match - create directly
            try {
              createExpense({
                name: expenseData.name,
                amount: expenseData.amount,
                budgetId: budgetMatch.budget.id,
                date: expenseData.date
              });

              addMessage('ai', `✅ Great! I've added your expense:

**${expenseData.name}** - ₹${expenseData.amount}
Category: ${budgetMatch.budget.name}
${expenseData.date ? `Date: ${expenseData.date}` : 'Date: Today'}

The expense has been saved! Is there anything else you'd like to know?`);

              toast.success(`Expense "${expenseData.name}" created by AI!`);
              setTimeout(() => window.location.reload(), 1000);

            } catch (error) {
              addMessage('ai', `I understood your expense but couldn't save it: ${error.message}`);
            }
          } else {
            // Ask user to choose budget
            setPendingExpense(expenseData);

            let suggestionText = '';
            if (budgetMatch && budgetMatch.confidence === 'medium') {
              suggestionText = `\n\n💡 I think **${budgetMatch.budget.name}** might be a good fit, but please confirm:`;
            } else {
              suggestionText = '\n\nPlease choose which budget category this belongs to:';
            }

            addMessage('ai', `I understood your expense: **${expenseData.name}** for ₹${expenseData.amount}${suggestionText}

${budgets.map((budget, index) => `${index + 1}. ${budget.name}`).join('\n')}

Just reply with the number of your choice!`);
          }
        } else {
          // Fallback to general analysis
          const response = await analyzeTransactions(expenses, budgets, userMessage);
          addMessage('ai', response);
        }
      }
      // Handle budget selection for pending expense
      else if (pendingExpense && /^\d+$/.test(userMessage.trim())) {
        const choice = parseInt(userMessage.trim()) - 1;
        if (choice >= 0 && choice < budgets.length) {
          handleBudgetSelection(budgets[choice].id);
        } else {
          addMessage('ai', `Please choose a number between 1 and ${budgets.length}.`);
        }
      }
      // Check if user wants to search transactions
      else if (userMessage.toLowerCase().includes('find') ||
               userMessage.toLowerCase().includes('search') ||
               userMessage.toLowerCase().includes('show me')) {

        const response = await searchTransactions(expenses, budgets, userMessage);
        addMessage('ai', response);
      }
      // Check if user wants financial advice
      else if (userMessage.toLowerCase().includes('advice') ||
               userMessage.toLowerCase().includes('tips') ||
               userMessage.toLowerCase().includes('save money') ||
               userMessage.toLowerCase().includes('budget')) {

        const response = await getFinancialAdvice(expenses, budgets, userMessage);
        addMessage('ai', response);
      }
      // General transaction analysis
      else {
        const response = await analyzeTransactions(expenses, budgets, userMessage);
        addMessage('ai', response);
      }

    } catch (error) {
      console.error('Chatbot error:', error);
      addMessage('ai', `I'm sorry, I encountered an error. ${error.message.includes('API key') ? 'Please make sure the Gemini API key is configured in your environment variables.' : 'Please try again later.'}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const quickActions = [
    {
      icon: MagnifyingGlassIcon,
      text: "Show spending",
      action: "Show me my spending this month"
    },
    {
      icon: LightBulbIcon,
      text: "Money tips",
      action: "Give me some money saving tips"
    },
    {
      icon: PlusIcon,
      text: "Add expense",
      action: "I spent 50 on coffee"
    }
  ];

  const handleQuickAction = (action) => {
    setInputValue(action);
    inputRef.current?.focus();
  };

  return (
    <>
      {/* Floating Button */}
      <button
        className={`floating-chat-btn ${isOpen ? 'open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Open AI Chat"
      >
        {isOpen ? <XMarkIcon /> : <ChatBubbleLeftRightIcon />}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="floating-chat-window">
          <div className="floating-chat-header">
            <div className="chat-header-info">
              <CpuChipIcon className="chat-ai-icon" />
              <div>
                <h3>PennyWise AI</h3>
                <span>{expenses.length} transactions, {budgets.length} budgets</span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="chat-close-btn"
              aria-label="Close chat"
            >
              <XMarkIcon />
            </button>
          </div>

          <div className="floating-messages-container">
            {messages.map((message) => (
              <div key={message.id} className={`floating-message ${message.type}`}>
                <div className="floating-message-avatar">
                  {message.type === 'user' ? <UserIcon /> : <CpuChipIcon />}
                </div>
                <div className="floating-message-content">
                  <div className="floating-message-text">
                    {message.content.split('\n').map((line, index) => {
                      const formattedLine = line
                        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                        .replace(/\*(.*?)\*/g, '<em>$1</em>');

                      return (
                        <p key={index} dangerouslySetInnerHTML={{ __html: formattedLine }} />
                      );
                    })}
                  </div>
                  <div className="floating-message-time">
                    {message.timestamp.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </div>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="floating-message ai">
                <div className="floating-message-avatar">
                  <CpuChipIcon />
                </div>
                <div className="floating-message-content">
                  <div className="floating-typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="floating-quick-actions">
            {quickActions.map((action, index) => (
              <button
                key={index}
                className="floating-quick-action-btn"
                onClick={() => handleQuickAction(action.action)}
                disabled={isLoading}
                title={action.text}
              >
                <action.icon />
              </button>
            ))}
          </div>

          <div className="floating-message-input">
            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={pendingExpense ? "Choose budget number..." : "Ask about your finances..."}
              disabled={isLoading}
              rows="1"
            />
            <button
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || isLoading}
              className="floating-send-btn"
            >
              <PaperAirplaneIcon />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default FloatingChatbot;