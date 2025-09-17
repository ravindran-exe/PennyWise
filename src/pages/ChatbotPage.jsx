import { useState, useRef, useEffect } from 'react';
import { useLoaderData, useFetcher } from 'react-router-dom';
import {
  PaperAirplaneIcon,
  SparklesIcon,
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

export function chatbotLoader() {
  const expenses = fetchData("expenses") || [];
  const budgets = fetchData("budgets") || [];
  return { expenses, budgets };
}

const ChatbotPage = () => {
  const { expenses, budgets } = useLoaderData();
  const fetcher = useFetcher();
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'ai',
      content: `Hello! I'm PennyWise AI, your personal finance assistant. 🤖💰

I can help you with:
• Analyze your spending patterns
• Create expenses from natural language
• Search through your transactions
• Provide financial advice and tips
• Answer questions about your budgets

What would you like to know about your finances?`,
      timestamp: new Date()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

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
          // Create the expense
          try {
            createExpense({
              name: expenseData.name,
              amount: expenseData.amount,
              budgetId: expenseData.budgetId,
              date: expenseData.date
            });

            const budget = budgets.find(b => b.id === expenseData.budgetId);
            addMessage('ai', `✅ Great! I've added your expense:

**${expenseData.name}** - ₹${expenseData.amount}
Category: ${budget?.name || 'Unknown'}
${expenseData.date ? `Date: ${expenseData.date}` : 'Date: Today'}

The expense has been saved to your account. Is there anything else you'd like to know about your finances?`);

            toast.success(`Expense "${expenseData.name}" created by AI!`);

            // Refresh the page data
            window.location.reload();

          } catch (error) {
            addMessage('ai', `I understood your expense details but couldn't save it. Please try adding it manually:
- **Name**: ${expenseData.name}
- **Amount**: ₹${expenseData.amount}
- **Category**: ${budgets.find(b => b.id === expenseData.budgetId)?.name}

Error: ${error.message}`);
          }
        } else {
          // Fallback to general analysis
          const response = await analyzeTransactions(expenses, budgets, userMessage);
          addMessage('ai', response);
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
      text: "Show my spending this month",
      action: "Show me my spending this month"
    },
    {
      icon: LightBulbIcon,
      text: "Give me money saving tips",
      action: "Give me some money saving tips"
    },
    {
      icon: PlusIcon,
      text: "I spent 50 on coffee",
      action: "I spent 50 rupees on coffee this morning"
    }
  ];

  const handleQuickAction = (action) => {
    setInputValue(action);
    inputRef.current?.focus();
  };

  return (
    <div className="chatbot-page">
      <div className="chatbot-header">
        <div className="chatbot-title">
          <SparklesIcon className="chatbot-icon" />
          <h1>PennyWise AI Chat</h1>
        </div>
        <div className="chatbot-stats">
          <span>{expenses.length} transactions</span>
          <span>{budgets.length} budgets</span>
        </div>
      </div>

      <div className="chatbot-container">
        <div className="messages-container">
          {messages.map((message) => (
            <div key={message.id} className={`message ${message.type}`}>
              <div className="message-avatar">
                {message.type === 'user' ? (
                  <UserIcon />
                ) : (
                  <CpuChipIcon />
                )}
              </div>
              <div className="message-content">
                <div className="message-text">
                  {message.content.split('\n').map((line, index) => {
                    // Handle markdown-style formatting
                    const formattedLine = line
                      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                      .replace(/\*(.*?)\*/g, '<em>$1</em>');

                    return (
                      <p key={index} dangerouslySetInnerHTML={{ __html: formattedLine }} />
                    );
                  })}
                </div>
                <div className="message-time">
                  {message.timestamp.toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="message ai">
              <div className="message-avatar">
                <CpuChipIcon />
              </div>
              <div className="message-content">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className="quick-actions">
          {quickActions.map((action, index) => (
            <button
              key={index}
              className="quick-action-btn"
              onClick={() => handleQuickAction(action.action)}
              disabled={isLoading}
            >
              <action.icon />
              <span>{action.text}</span>
            </button>
          ))}
        </div>

        <div className="message-input-container">
          <div className="message-input">
            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask about your finances, add expenses, or get advice..."
              disabled={isLoading}
              rows="1"
            />
            <button
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || isLoading}
              className="send-btn"
            >
              <PaperAirplaneIcon />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatbotPage;