
// client/src/pages/AdminDashboard.jsx
import { useState } from 'react';
import DashboardLayout from '../components/Layout/DashboardLayout';
import RegisterUserForm from '../components/admin/RegisterUserForm';
import UserList from '../components/admin/UserList';
import CreateSubjectForm from '../components/admin/CreateSubjectForm';
import SubjectList from '../components/admin/SubjectList';
import AssignTeacherForm from '../components/admin/AssignTeacherForm';
import AssignmentList from '../components/admin/AssignmentList';
import ApprovalPanel from '../components/admin/ApprovalPanel';
import PromotionRulesPanel from '../components/admin/PromotionRulesPanel';
import RunPromotionPanel from '../components/admin/RunPromotionPanel';
import ReportsPanel from '../components/admin/ReportsPanel';
import AuditLogPanel from '../components/admin/AuditLogPanel';
import SmsSettingsPanel from '../components/admin/SmsSettingsPanel';
import BulkUserImport from '../components/admin/BulkUserImport';
const TABS = [
  { key: 'users', label: 'Users', icon: 'users' },
  { key: 'subjects', label: 'Subjects', icon: 'book' },
  { key: 'assignments', label: 'Assignments', icon: 'clipboard' },
  { key: 'approvals', label: 'Approvals', icon: 'check-circle' },
  { key: 'promo-rules', label: 'Promotion Rules', icon: 'settings' },
  { key: 'promo-run', label: 'Run Promotion', icon: 'trending-up' },
  { key: 'reports', label: 'Reports', icon: 'chart' },
    { key: 'audit', label: 'Activity Log', icon: 'activity' },
    { key: 'sms', label: 'SMS', icon: 'message' },];

const TabIcon = ({ name }) => {
  const common = {
    width: 25,
    height: 25,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  const icons = {
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="10" cy="7" r="4" />
        <path d="M20 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </>
      ),
      message: (
        <>
          <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8.5 8.5 0 0 1-4-.9L3 21l1.9-5.5a8.5 8.5 0 1 1 16.1-4Z" />
          <path d="M8 11h8M8 15h5" />
        </>
      ),
    book: (
      <>
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
        <path d="M8 7h8M8 11h7" />
      </>
    ),
    clipboard: (
      <>
        <rect x="5" y="4" width="14" height="18" rx="2" />
        <path d="M9 4.5V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1.5" />
        <path d="M9 11h6M9 15h6M9 19h3" />
      </>
    ),
    'check-circle': (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 2.5 2.5L16 9" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 1.9Z" transform="translate(-1 -1)" />
      </>
    ),
    'trending-up': (
      <>
        <path d="m3 17 6-6 4 4 8-8" />
        <path d="M15 7h6v6" />
      </>
    ),
    chart: (
      <>
        <path d="M3 3v18h18" />
        <rect x="7" y="12" width="3" height="6" rx="1" />
        <rect x="13" y="8" width="3" height="10" rx="1" />
        <rect x="19" y="4" width="2" height="14" rx="1" />
      </>
    ),
    activity: (
      <>
        <path d="M3 12h4l3-8 4 16 3-8h4" />
      </>
    ),
  };

  return <svg {...common}>{icons[name]}</svg>;
};

function SubjectsTab() {
    const [refreshKey, setRefreshKey] = useState(0);
  
    return (
      <div className="grid-2col admin-subjects-layout">
        <section className="admin-subject-create-desktop">
          <CreateSubjectForm
            onCreated={() => setRefreshKey((k) => k + 1)}
          />
        </section>
  
        <section className="admin-subject-list-section">
          <SubjectList refreshKey={refreshKey} />
        </section>
      </div>
    );
  }


  function AssignmentsTab() {
    const [refreshKey, setRefreshKey] = useState(0);
  
    return (
      <div className="grid-2col admin-assignments-layout">
        <section className="admin-assignment-create-desktop">
          <AssignTeacherForm
            onCreated={() => setRefreshKey((k) => k + 1)}
          />
        </section>
  
        <section className="admin-assignment-list-section">
          <AssignmentList refreshKey={refreshKey} />
        </section>
      </div>
    );
}
  
function UsersTab() {
    const [refreshKey, setRefreshKey] = useState(0);
  
    const refreshUsers = () => {
      setRefreshKey((current) => current + 1);
    };
  
    return (
      <div className="admin-users-content">
        <div className="grid-2col admin-users-layout">
  
          <section className="admin-registration-column">
  
            <div className="admin-register-desktop">
              <RegisterUserForm onCreated={refreshUsers} />
            </div>
  
            <div className="admin-bulk-register-desktop">
              <BulkUserImport onImported={refreshUsers} />
            </div>
  
          </section>
  
          <section className="admin-user-list-section">
            <UserList key={refreshKey} />
          </section>
  
        </div>
      </div>
    );
  }
//   function UsersTab() {
//     const [refreshKey, setRefreshKey] = useState(0);
  
//     const refreshUsers = () => {
//       setRefreshKey((current) => current + 1);
//     };
  
//     return (
//       <div className="admin-users-content">
//         <div className="grid-2col admin-users-layout">
//           <section className="admin-register-desktop">
//             <RegisterUserForm onCreated={refreshUsers} />
//           </section>
  
//           <section className="admin-user-list-section">
//             <UserList key={refreshKey} />
//           </section>
//         </div>
  
//         <BulkUserImport onImported={refreshUsers} />
//       </div>
//     );
//   }

const AdminDashboard = () => {
  const [tab, setTab] = useState('users');

  return (
    <DashboardLayout title="Admin Console">
      <nav className="tabs admin-tabs" aria-label="Admin dashboard sections">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`tab admin-tab ${tab === t.key ? 'tab-active admin-tab-active' : ''}`}
            onClick={() => setTab(t.key)}
            aria-pressed={tab === t.key}
            title={t.label}
          >
            <span className="admin-tab-icon">
              <TabIcon name={t.icon} />
            </span>

            <span className="admin-tab-label">{t.label}</span>
          </button>
        ))}
      </nav>

      {tab === 'users' && (
  <div className="grid-2col admin-users-layout">
    <section className="admin-register-desktop">
      <RegisterUserForm />
    </section>

    <section className="admin-user-list-section">
      <UserList />
    </section>
  </div>
)}

      {tab === 'subjects' && <SubjectsTab />}
      {tab === 'assignments' && <AssignmentsTab />}
      {tab === 'approvals' && <ApprovalPanel />}
      {tab === 'promo-rules' && <PromotionRulesPanel />}
      {tab === 'promo-run' && <RunPromotionPanel />}
      {tab === 'reports' && <ReportsPanel />}
     {tab === 'audit' && <AuditLogPanel />}
    {tab === 'sms' && <SmsSettingsPanel />}
    </DashboardLayout>
  );
};

export default AdminDashboard;
