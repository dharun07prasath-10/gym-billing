import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { BattleLogo } from '../components/BattleLogo';
import {
  UserCheck,
  UserPlus,
  Shield,
  Ban,
  CheckCircle,
  Key,
  Edit2,
  Lock,
  Eye,
  EyeOff,
  Copy,
  AlertCircle,
  Clock,
  Check
} from 'lucide-react';

const PERMISSION_OPTIONS = [
  { key: 'can_register_member', label: 'Register Members', desc: 'Can add & edit members in gym database' },
  { key: 'can_create_invoice', label: 'Create Invoices', desc: 'Can generate bills and invoice sequences' },
  { key: 'can_record_payment', label: 'Record Payments', desc: 'Can collect cash/UPI and settle invoices' },
  { key: 'can_view_reports', label: 'View Reports', desc: 'Can view analytics, dashboard & export CSV' },
  { key: 'can_use_ai', label: 'BATTLE AI Agent', desc: 'Can use conversational AI gym commands' }
];

export const CoachManagement = () => {
  const [coaches, setCoaches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedCoach, setSelectedCoach] = useState(null);

  // Temporary credentials popup
  const [tempCredentials, setTempCredentials] = useState(null);
  const [copied, setCopied] = useState(false);

  // Add coach form
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [specialization, setSpecialization] = useState('Fitness Trainer');
  const [selectedPerms, setSelectedPerms] = useState([
    'can_register_member',
    'can_create_invoice',
    'can_record_payment',
    'can_view_reports',
    'can_use_ai'
  ]);
  const [submitting, setSubmitting] = useState(false);

  const fetchCoaches = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await api.get('/api/coaches');
      setCoaches(data);
    } catch (err) {
      setError(err.message || 'Failed to load coaches.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoaches();
  }, []);

  const handleTogglePerm = (key) => {
    if (selectedPerms.includes(key)) {
      setSelectedPerms(selectedPerms.filter((k) => k !== key));
    } else {
      setSelectedPerms([...selectedPerms, key]);
    }
  };

  const handleAddCoach = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/api/coaches', {
        full_name: fullName,
        username,
        phone,
        email,
        specialization,
        permissions: selectedPerms
      });

      // Show temporary credentials to admin
      setTempCredentials({
        coach_id: res.coach_id,
        username: res.username,
        temporary_password: res.temporary_password_note
      });

      setShowAddModal(false);
      setFullName('');
      setUsername('');
      setPhone('');
      setEmail('');
      fetchCoaches();
    } catch (err) {
      setError(err.message || 'Failed to add coach.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (coachId) => {
    if (!window.confirm('Generate a new temporary password for this coach? Active sessions will be revoked.')) {
      return;
    }
    try {
      const res = await api.post(`/api/coaches/${coachId}/reset-password`);
      setTempCredentials({
        coach_id: res.coach_id,
        username: res.username,
        temporary_password: res.temporary_password
      });
      fetchCoaches();
    } catch (err) {
      alert(err.message || 'Failed to reset password.');
    }
  };

  const handleBlockToggle = async (coach) => {
    const action = coach.is_blocked ? 'unblock' : 'block';
    if (!window.confirm(`Are you sure you want to ${action} coach ${coach.full_name}?`)) {
      return;
    }
    try {
      await api.post(`/api/coaches/${coach.id}/${action}`);
      fetchCoaches();
    } catch (err) {
      alert(err.message || `Failed to ${action} coach.`);
    }
  };

  const handleDeactivateToggle = async (coach) => {
    const action = coach.is_active ? 'deactivate' : 'activate';
    if (!window.confirm(`Are you sure you want to ${action} coach ${coach.full_name}?`)) {
      return;
    }
    try {
      await api.post(`/api/coaches/${coach.id}/${action}`);
      fetchCoaches();
    } catch (err) {
      alert(err.message || `Failed to ${action} coach.`);
    }
  };

  const handleEditOpen = (coach) => {
    setSelectedCoach(coach);
    setFullName(coach.full_name);
    setPhone(coach.phone || '');
    setEmail(coach.email || '');
    setSpecialization(coach.specialization || 'Fitness Trainer');
    setSelectedPerms(coach.permissions || []);
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.put(`/api/coaches/${selectedCoach.id}`, {
        full_name: fullName,
        phone,
        email,
        specialization,
        permissions: selectedPerms
      });
      setShowEditModal(false);
      setSelectedCoach(null);
      fetchCoaches();
    } catch (err) {
      setError(err.message || 'Failed to update coach.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyCredentials = () => {
    if (!tempCredentials) return;
    const txt = `BATTLE FITNESS COACH CREDENTIALS:\nCoach ID: ${tempCredentials.coach_id}\nUsername: ${tempCredentials.username}\nTemporary Password: ${tempCredentials.temporary_password}\n(Please log in at gym portal and change your password upon first login)`;
    navigator.clipboard.writeText(txt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Page Header with Official Logo (Location #6) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#222222]">
        <div className="flex items-center gap-3">
          <BattleLogo variant="default" sizeOverride={42} showTagline={false} />
          <span className="text-gray-600 text-2xl hidden sm:inline">|</span>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white">Coach Management</h1>
            <p className="text-xs text-gray-400">Add dynamic coaches, assign permissions, revoke sessions & manage accounts</p>
          </div>
        </div>

        <button
          onClick={() => {
            setSelectedPerms(PERMISSION_OPTIONS.map((p) => p.key));
            setShowAddModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs sm:text-sm shadow-lg shadow-red-900/30 transition self-start sm:self-auto"
        >
          <UserPlus size={16} />
          <span>Add New Coach</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-600/40 text-red-300 text-sm flex items-center gap-2">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Temporary Credentials Display Modal */}
      {tempCredentials && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-red-600/50 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center gap-3 mb-4 text-green-400">
              <CheckCircle size={24} />
              <h3 className="text-lg font-bold text-white">Coach Credentials Generated</h3>
            </div>
            <p className="text-xs text-gray-300 mb-4">
              Share these temporary credentials with the coach. They will be prompted to choose a new permanent password on their first login.
            </p>

            <div className="bg-[#1c1c1c] border border-[#2e2e2e] rounded-xl p-4 space-y-2 text-xs font-mono mb-5">
              <div className="flex justify-between">
                <span className="text-gray-400">Coach ID:</span>
                <span className="text-white font-bold">{tempCredentials.coach_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Username:</span>
                <span className="text-red-400 font-bold">{tempCredentials.username}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Temporary Password:</span>
                <span className="text-yellow-400 font-bold bg-yellow-400/10 px-2 py-0.5 rounded">
                  {tempCredentials.temporary_password}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={copyCredentials}
                className="flex-1 py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs flex items-center justify-center gap-2 transition"
              >
                {copied ? <Check size={16} className="text-green-400" /> : <Copy size={16} />}
                <span>{copied ? 'Copied to Clipboard!' : 'Copy Credentials'}</span>
              </button>
              <button
                onClick={() => setTempCredentials(null)}
                className="py-2.5 px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Coaches Table / Cards */}
      <div className="bg-[#121212] border border-[#222222] rounded-2xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-[#222222] flex items-center justify-between">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Shield size={16} className="text-red-500" />
            <span>Active & Registered Coaches ({coaches.length})</span>
          </h2>
        </div>

        {loading ? (
          <div className="p-10 text-center text-gray-400 text-sm">Loading coach accounts...</div>
        ) : coaches.length === 0 ? (
          <div className="p-12 text-center text-gray-500 text-sm">
            <p>No coaches registered yet.</p>
            <p className="text-xs mt-1 text-gray-600">Click "Add New Coach" to create dynamic trainer accounts.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#181818] text-gray-400 uppercase font-semibold border-b border-[#262626]">
                <tr>
                  <th className="py-3.5 px-4">Coach</th>
                  <th className="py-3.5 px-4">Username</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Permissions</th>
                  <th className="py-3.5 px-4">Last Login</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222222] text-gray-300">
                {coaches.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.02] transition">
                    <td className="py-3.5 px-4">
                      <div>
                        <p className="font-bold text-white text-sm">{c.full_name}</p>
                        <p className="text-[10px] text-red-400 font-mono">{c.coach_id} • {c.specialization}</p>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono font-medium text-gray-200">
                      @{c.username}
                    </td>

                    <td className="py-3.5 px-4 text-gray-400">
                      <div>{c.phone || 'No phone'}</div>
                      <div className="text-[10px] text-gray-500">{c.email || ''}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex flex-col gap-1 items-start">
                        {c.is_blocked ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-950 text-red-400 border border-red-800">
                            Blocked
                          </span>
                        ) : !c.is_active ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gray-800 text-gray-400">
                            Deactivated
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-green-950/70 text-green-400 border border-green-800/60">
                            Active
                          </span>
                        )}

                        {c.must_change_password && (
                          <span className="text-[9px] text-yellow-500 font-medium">
                            Pending 1st Login
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2 py-1 rounded bg-[#1e1e1e] text-gray-300 font-medium">
                        {c.permissions?.length || 0} permissions
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-gray-400 text-[11px]">
                      {c.last_login ? new Date(c.last_login).toLocaleString() : 'Never logged in'}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleEditOpen(c)}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white"
                          title="Edit Details & Permissions"
                        >
                          <Edit2 size={14} />
                        </button>

                        <button
                          onClick={() => handleResetPassword(c.id)}
                          className="p-1.5 rounded-lg bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400"
                          title="Generate New Temporary Password"
                        >
                          <Key size={14} />
                        </button>

                        <button
                          onClick={() => handleBlockToggle(c)}
                          className={`p-1.5 rounded-lg ${
                            c.is_blocked
                              ? 'bg-green-500/15 hover:bg-green-500/25 text-green-400'
                              : 'bg-red-500/15 hover:bg-red-500/25 text-red-400'
                          }`}
                          title={c.is_blocked ? 'Unblock Coach' : 'Block Coach (Revokes sessions)'}
                        >
                          <Ban size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Coach Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-[#2e2e2e] rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-white mb-1">Add Dynamic Coach</h3>
            <p className="text-xs text-gray-400 mb-5">System will generate unique Coach ID and temporary credentials.</p>

            <form onSubmit={handleAddCoach} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ramesh Velu"
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Username *</label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. coach.ramesh"
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile"
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Specialization</label>
                  <input
                    type="text"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    placeholder="e.g. Strength & Conditioning"
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-2">Configure Coach Permissions</label>
                <div className="space-y-2 bg-[#181818] border border-[#292929] rounded-xl p-3">
                  {PERMISSION_OPTIONS.map((p) => {
                    const isChecked = selectedPerms.includes(p.key);
                    return (
                      <label key={p.key} className="flex items-start gap-3 cursor-pointer py-1">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleTogglePerm(p.key)}
                          className="mt-0.5 rounded text-red-600 focus:ring-0 bg-[#222222] border-gray-600"
                        />
                        <div>
                          <p className="text-xs font-bold text-white">{p.label}</p>
                          <p className="text-[10px] text-gray-400">{p.desc}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#262626]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-lg shadow-red-900/30"
                >
                  {submitting ? 'Creating Coach...' : 'Create Coach Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Coach Modal */}
      {showEditModal && selectedCoach && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-[#2e2e2e] rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-white mb-1">Edit Coach: {selectedCoach.coach_id}</h3>
            <p className="text-xs text-gray-400 mb-5">Update contact details and permissions for @{selectedCoach.username}</p>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Specialization</label>
                  <input
                    type="text"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-2">Permissions</label>
                <div className="space-y-2 bg-[#181818] border border-[#292929] rounded-xl p-3">
                  {PERMISSION_OPTIONS.map((p) => {
                    const isChecked = selectedPerms.includes(p.key);
                    return (
                      <label key={p.key} className="flex items-start gap-3 cursor-pointer py-1">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleTogglePerm(p.key)}
                          className="mt-0.5 rounded text-red-600 focus:ring-0 bg-[#222222] border-gray-600"
                        />
                        <div>
                          <p className="text-xs font-bold text-white">{p.label}</p>
                          <p className="text-[10px] text-gray-400">{p.desc}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#262626]">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-lg shadow-red-900/30"
                >
                  {submitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

