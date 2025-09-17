# PennyWise

PennyWise is a modern personal finance management web application built with React and Vite. It helps users track budgets, manage expenses, analyze spending, and sync data securely. The app features a clean UI, analytics, calendar view, and an AI-powered chatbot for financial advice.

## Features

- **Budget Management:** Add, edit, and delete budgets.
- **Expense Tracking:** Log expenses, filter/search, and view by category.
- **Analytics Dashboard:** Visualize spending trends and budget health.
- **Calendar View:** See expenses and budgets over time.
- **AI Chatbot:** Get financial tips and insights using Gemini AI.
- **Sync & Settings:** Secure data sync with Firebase, theme toggling, and user settings.
- **Responsive Design:** Works on desktop and mobile devices.

## Tech Stack

- **Frontend:** React, Vite
- **State Management:** React Context
- **Styling:** CSS
- **Backend/Services:** Firebase (for sync), Gemini AI (chatbot)

## Folder Structure

```
src/
  App.jsx                # Main app component
  helpers.js             # Utility functions
  index.css              # Global styles
  main.jsx               # App entry point
  actions/               # App actions (deleteBudget, logout)
  assets/                # Images and icons
  components/            # Reusable UI components
  config/
    firebase.js          # Firebase config
  contexts/
    ThemeContext.jsx     # Theme context provider
  helpers/
    sync.js              # Sync helpers
  layouts/
    Main.jsx             # Main layout
  pages/                 # App pages (Dashboard, BudgetPage, etc.)
  services/
    geminiAI.js          # Gemini AI service
public/
  favicon.svg            # App favicon
```

## Getting Started

### Prerequisites
- Node.js (v16+ recommended)
- npm or yarn

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/ravindran-exe/PennyWise.git
   cd PennyWise
   ```
2. **Install dependencies:**
   ```bash
   npm install
   # or
   yarn install
   ```
3. **Configure Firebase:**
   - Update `src/config/firebase.js` with your Firebase project credentials.

4. **Start the development server:**
   ```bash
   npm run dev
   # or
   yarn dev
   ```
5. **Open in browser:**
   Visit [http://localhost:5173](http://localhost:5173)

## Usage

- Create budgets and add expenses.
- View analytics and calendar for insights.
- Use the chatbot for financial advice.
- Sync your data securely.

## Scripts

- `npm run dev` — Start development server
- `npm run build` — Build for production
- `npm run preview` — Preview production build

## Contributing

Contributions are welcome! Please open issues or submit pull requests for improvements and bug fixes.

## License

This project is licensed under the MIT License.

## Acknowledgements

- [React](https://react.dev/)
- [Vite](https://vitejs.dev/)
- [Firebase](https://firebase.google.com/)
- [Gemini AI](https://ai.google.com/gemini/)
