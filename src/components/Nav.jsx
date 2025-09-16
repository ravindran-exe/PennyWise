import { Form, NavLink } from "react-router-dom"
import { TrashIcon, CloudIcon } from '@heroicons/react/24/solid'
import { useState } from 'react'
import logo from '../assets/logo.svg'
import ThemeToggle from './ThemeToggle'
import SyncSettings from './SyncSettings'

const Nav = ({ userName }) => {
  const [showSyncModal, setShowSyncModal] = useState(false);

  return (
    <>
      <nav>
        <NavLink
          to="/"
          aria-label="Go to home"
        >
          <img src={logo} alt="PennyWise Logo" height={32} width={32} />
          <span>PennyWise</span>
        </NavLink>
        <div className="nav-controls">
          <ThemeToggle />
          {userName && (
            <div className="nav-links">
              <button
                onClick={() => setShowSyncModal(true)}
                className="btn btn--outline"
                title="Sync across devices"
              >
                <CloudIcon width={16} />
                <span>Sync</span>
              </button>
              <NavLink to="/expenses" className="nav-link">
                All Expenses
              </NavLink>
              <Form
                method="post"
                action="logout"
                onSubmit={(event) => {
                  if (!confirm("Delete user and all data?")) {
                    event.preventDefault()
                  }
                }}
              >
                <button type="submit" className="btn btn--warning">
                  <span>Delete User</span>
                  <TrashIcon width={20} />
                </button>
              </Form>
            </div>
          )}
        </div>
      </nav>

      {showSyncModal && (
        <SyncSettings onClose={() => setShowSyncModal(false)} />
      )}
    </>
  )
}
export default Nav