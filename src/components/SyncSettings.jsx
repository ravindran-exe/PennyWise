import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import {
  CloudIcon,
  CloudArrowUpIcon,
  CloudArrowDownIcon,
  WifiIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import {
  getSyncSettings,
  enableSync,
  disableSync,
  syncToCloud,
  syncFromCloud,
  getAppData,
  setAppData,
  isSyncAvailable
} from '../helpers/sync';

const SyncSettings = ({ onClose }) => {
  const [syncSettings, setSyncSettings] = useState(getSyncSettings());
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showSetup, setShowSetup] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);

  useEffect(() => {
    setSyncSettings(getSyncSettings());
  }, []);

  const handleEnableSync = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please enter email and password');
      return;
    }

    setIsLoading(true);
    try {
      const result = await enableSync(email, password, isNewUser);
      if (result.success) {
        toast.success(result.message);
        setSyncSettings(getSyncSettings());
        setShowSetup(false);
        setEmail('');
        setPassword('');
        setIsNewUser(false);

        // Auto-refresh after successful sync setup
        toast.info('Refreshing page to apply sync settings...');
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      }
    } catch (error) {
      toast.error(error.message);

      // If user already exists, suggest signing in
      if (error.message.includes('already in use')) {
        setIsNewUser(false);
      }
      // If user not found, suggest creating account
      else if (error.message.includes('not found')) {
        setIsNewUser(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDisableSync = async () => {
    setIsLoading(true);
    try {
      const result = await disableSync();
      if (result.success) {
        toast.success(result.message);
        setSyncSettings(getSyncSettings());

        // Auto-refresh after disabling sync
        toast.info('Refreshing page to apply changes...');
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSyncUp = async () => {
    setIsLoading(true);
    try {
      const appData = getAppData();
      const result = await syncToCloud(appData);
      if (result.success) {
        toast.success('Data uploaded to cloud!');
        setSyncSettings(getSyncSettings());
      }
    } catch (error) {
      toast.error('Failed to upload data: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSyncDown = async () => {
    setIsLoading(true);
    try {
      const result = await syncFromCloud();
      if (result.success && result.data) {
        setAppData(result.data);
        toast.success('Data downloaded from cloud!');
        toast.info('Refreshing page to show updated data...');

        // Auto-refresh after successful sync
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      }
    } catch (error) {
      toast.error('Failed to download data: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isSyncAvailable()) {
    return (
      <div className="sync-modal">
        <div className="sync-content">
          <div className="sync-header">
            <h3>Sync Not Available</h3>
            <button onClick={onClose} className="close-btn">
              <XMarkIcon width={20} />
            </button>
          </div>
          <p>Sync requires an internet connection and local storage support.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="sync-modal">
      <div className="sync-content">
        <div className="sync-header">
          <h3>
            <CloudIcon width={24} />
            Device Sync
          </h3>
          <button onClick={onClose} className="close-btn">
            <XMarkIcon width={20} />
          </button>
        </div>

        {!syncSettings.enabled ? (
          <div className="sync-setup">
            {!showSetup ? (
              <div>
                <p>Sync your data across all your devices. Your data will be securely stored in the cloud.</p>
                <button
                  onClick={() => setShowSetup(true)}
                  className="btn btn--dark"
                  style={{ marginTop: '1rem' }}
                >
                  <WifiIcon width={20} />
                  Enable Sync
                </button>
              </div>
            ) : (
              <form onSubmit={handleEnableSync}>
                <div className="form-group">
                  <label htmlFor="sync-email">Email</label>
                  <input
                    type="email"
                    id="sync-email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="sync-password">Password</label>
                  <input
                    type="password"
                    id="sync-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={isNewUser}
                      onChange={(e) => setIsNewUser(e.target.checked)}
                    />
                    Create new account (uncheck to sign in with existing account)
                  </label>
                </div>
                <div className="form-actions">
                  <button
                    type="button"
                    onClick={() => setShowSetup(false)}
                    className="btn btn--outline"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="btn btn--dark"
                  >
                    {isLoading ? 'Setting up...' : (isNewUser ? 'Create Account' : 'Sign In')}
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="sync-controls">
            <div className="sync-status">
              <p><strong>Status:</strong> Sync enabled</p>
              <p><strong>Device ID:</strong> {syncSettings.deviceId}</p>
              {syncSettings.lastSync && (
                <p><strong>Last Sync:</strong> {new Date(syncSettings.lastSync).toLocaleString()}</p>
              )}
            </div>

            <div className="sync-actions">
              <button
                onClick={handleSyncUp}
                disabled={isLoading}
                className="btn btn--dark"
              >
                <CloudArrowUpIcon width={20} />
                {isLoading ? 'Uploading...' : 'Upload Data'}
              </button>

              <button
                onClick={handleSyncDown}
                disabled={isLoading}
                className="btn btn--outline"
              >
                <CloudArrowDownIcon width={20} />
                {isLoading ? 'Downloading...' : 'Download Data'}
              </button>
            </div>

            <button
              onClick={handleDisableSync}
              className="btn btn--warning"
              style={{ marginTop: '1rem' }}
            >
              Disable Sync
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SyncSettings;