// rrd imports
import { Outlet, useLoaderData } from "react-router-dom";

// components
import Nav from "../components/Nav";
import FloatingChatbot from "../components/FloatingChatbot";

//  helper functions
import { fetchData } from "../helpers"

// loader
export function mainLoader() {
  const userName = fetchData("userName");
  return { userName }
}

const Main = () => {
  const { userName } = useLoaderData()

  return (
    <div className="layout">
      <Nav userName={userName} />
      <main>
        <Outlet />
      </main>
      <footer className="modern-footer">
        <div className="footer-content">
          <div className="footer-section">
            <h4>PennyWise</h4>
            <p>Smart expense tracking for better financial health.</p>
          </div>
          <div className="footer-section">
            <h4>Features</h4>
            <ul>
              <li>Budget Management</li>
              <li>Expense Tracking</li>
              <li>AI Assistant</li>
              <li>Analytics</li>
            </ul>
          </div>
          <div className="footer-section">
            <h4>Support</h4>
            <ul>
              <li>Help Center</li>
              <li>Privacy Policy</li>
              <li>Terms of Service</li>
              <li>Contact Us</li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; 2024 PennyWise. Built with ❤️ for better financial management.</p>
        </div>
      </footer>
      {userName && <FloatingChatbot />}
    </div>
  )
}
export default Main