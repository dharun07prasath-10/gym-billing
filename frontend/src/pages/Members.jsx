import React, { useState, useEffect } from 'react';
import { api, getApiUrl } from '../services/api';
import { BattleLogo } from '../components/BattleLogo';
import {
  Users,
  UserPlus,
  Search,
  Download,
  Phone,
  Calendar,
  CreditCard,
  Eye,
  Edit2,
  AlertCircle,
  CheckCircle,
  FileText,
  Clock,
  DollarSign
} from 'lucide-react';

export const Members = () => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [error, setError] = useState('');

  // Add Member Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [email, setEmail] = useState('');
  const [planName, setPlanName] = useState('1 Month General');
  const [durationMonths, setDurationMonths] = useState(1);
  const [fee, setFee] = useState(1000);
  const [discount, setDiscount] = useState(0);
  const [amountPaid, setAmountPaid] = useState(1000);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Member Detail Modal (with Tabs: Memberships, Invoices, Payments, Change History)
  const [selectedMemberDetail, setSelectedMemberDetail] = useState(null);
  const [activeTab, setActiveTab] = useState('memberships');
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Change Membership Pack State
  const [showChangePackModal, setShowChangePackModal] = useState(false);
  const [availablePlans, setAvailablePlans] = useState([]);
  const [newPlanId, setNewPlanId] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().slice(0, 10));
  const [retainDuration, setRetainDuration] = useState(true);
  const [changeReason, setChangeReason] = useState('');
  const [changePreview, setChangePreview] = useState(null);
  const [showConfirmChange, setShowConfirmChange] = useState(false);
  const [changeHistory, setChangeHistory] = useState([]);
  const [changingPack, setChangingPack] = useState(false);

  const fetchMembers = async (searchQuery = search, archivedFlag = showArchived) => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      if (searchQuery) params.set('search', searchQuery);
      if (archivedFlag) params.set('archived', 'true');
      const q = params.toString() ? `?${params.toString()}` : '';
      const data = await api.get(`/api/members${q}`);
      setMembers(data);
    } catch (err) {
      setError(err.message || 'Failed to fetch members.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchMembers(search);
  };

  const handlePlanChange = (name, months, defaultFee) => {
    setPlanName(name);
    setDurationMonths(months);
    setFee(defaultFee);
    setAmountPaid(Math.max(0, defaultFee - discount));
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.post('/api/members', {
        full_name: fullName,
        mobile_number: mobileNumber,
        whatsapp_number: whatsappNumber || mobileNumber,
        email: email || null,
        membership_plan_name: planName,
        membership_duration_months: parseInt(durationMonths),
        fee: parseFloat(fee),
        discount: parseFloat(discount),
        amount_paid: parseFloat(amountPaid),
        payment_method: paymentMethod,
        notes: notes || null
      });

      setShowAddModal(false);
      // Reset form
      setFullName('');
      setMobileNumber('');
      setWhatsappNumber('');
      setEmail('');
      setDiscount(0);
      setNotes('');
      fetchMembers();
    } catch (err) {
      setError(err.message || 'Failed to register member.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewDetail = async (memberId) => {
    try {
      setLoadingDetail(true);
      const data = await api.get(`/api/members/${memberId}`);
      setSelectedMemberDetail(data);
    } catch (err) {
      alert(err.message || 'Could not load member details.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleExportCSV = async () => {
    try {
      const blob = await api.get('/api/members/export/csv');
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `battle_fitness_members_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert(err.message || 'Failed to export CSV.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header with Official Logo (Location #7) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#222222]">
        <div className="flex items-center gap-3">
          <BattleLogo variant="default" sizeOverride={42} showTagline={false} />
          <span className="text-gray-600 text-2xl hidden sm:inline">|</span>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white">Member Registration & Database</h1>
            <p className="text-xs text-gray-400">Kilvelur Membership Database, Plans, Attendance & Financial Records</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#181818] border border-[#2a2a2a] text-gray-300 hover:text-white text-xs font-semibold hover:border-red-500/40 transition"
          >
            <Download size={15} />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs sm:text-sm shadow-lg shadow-red-900/30 transition"
          >
            <UserPlus size={16} />
            <span>Register New Member</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-600/40 text-red-300 text-sm flex items-center gap-2">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="bg-[#121212] border border-[#222222] rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Name, Phone Number, or Member ID (e.g. BFM-0001)..."
            className="w-full bg-[#181818] border border-[#2a2a2a] rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none focus:border-red-500"
          />
        </form>

        <button
          onClick={() => fetchMembers(search)}
          className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white text-xs font-bold border border-red-600/30 transition"
        >
          Search Members
        </button>
      </div>

      {/* Members Table */}
      <div className="bg-[#121212] border border-[#222222] rounded-2xl overflow-hidden shadow-xl">
        {loading ? (
          <div className="p-12 text-center text-gray-400 text-sm">Searching member database...</div>
        ) : members.length === 0 ? (
          <div className="p-14 text-center text-gray-500 text-sm">
            <p className="font-semibold text-gray-400">No members found.</p>
            <p className="text-xs text-gray-600 mt-1">Try adjusting your search criteria or register a new member.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#181818] text-gray-400 uppercase font-semibold border-b border-[#262626]">
                <tr>
                  <th className="py-3.5 px-4">Member ID & Name</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Active Plan</th>
                  <th className="py-3.5 px-4">Expiry Date</th>
                  <th className="py-3.5 px-4">Billing Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222222] text-gray-300">
                {members.map((m) => {
                  const hasPlan = !!m.active_membership;
                  const isExpired = m.active_membership?.is_expired;
                  return (
                    <tr key={m.id} className="hover:bg-white/[0.02] transition">
                      <td className="py-3.5 px-4">
                        <div>
                          <p className="font-bold text-white text-sm">{m.full_name}</p>
                          <p className="text-[10px] text-red-400 font-mono font-semibold">{m.member_id}</p>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 text-gray-300">
                          <Phone size={12} className="text-gray-500" />
                          <span>{m.mobile_number}</span>
                        </div>
                        {m.email && <p className="text-[10px] text-gray-500">{m.email}</p>}
                      </td>

                      <td className="py-3.5 px-4">
                        {hasPlan ? (
                          <span className="font-medium text-gray-200">
                            {m.active_membership.plan_name}
                          </span>
                        ) : (
                          <span className="text-gray-500 italic">No Active Plan</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        {hasPlan ? (
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isExpired
                                ? 'bg-red-950 text-red-400 border border-red-800'
                                : 'bg-green-950/70 text-green-400 border border-green-800/60'
                            }`}
                          >
                            {m.active_membership.expiry_date}
                          </span>
                        ) : (
                          <span className="text-gray-500">-</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div>
                          {m.outstanding_balance > 0 ? (
                            <span className="text-red-400 font-bold">
                              ₹{m.outstanding_balance} Due
                            </span>
                          ) : (
                            <span className="text-emerald-400 font-bold">
                              Paid in Full
                            </span>
                          )}
                          <p className="text-[10px] text-gray-500">Billed: ₹{m.total_billed}</p>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleViewDetail(m.id)}
                          className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-red-600/20 text-gray-300 hover:text-red-400 text-xs font-semibold transition border border-white/5"
                        >
                          View History
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Member Details Modal with Tabs */}
      {selectedMemberDetail && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-[#2e2e2e] rounded-2xl max-w-2xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-4 border-b border-[#262626]">
              <div>
                <span className="text-[10px] font-mono font-bold text-red-500 bg-red-600/10 px-2 py-0.5 rounded border border-red-500/20">
                  {selectedMemberDetail.member.member_id}
                </span>
                <h3 className="text-xl font-black text-white mt-1">{selectedMemberDetail.member.full_name}</h3>
                <p className="text-xs text-gray-400">
                  Phone: {selectedMemberDetail.member.mobile_number} • WhatsApp: {selectedMemberDetail.member.whatsapp_number}
                </p>
              </div>
              <button
                onClick={() => setSelectedMemberDetail(null)}
                className="text-gray-400 hover:text-white p-2 rounded-lg bg-white/5"
              >
                ✕
              </button>
            </div>

            {/* Financial Summary Strip */}
            <div className="grid grid-cols-3 gap-3 my-4 bg-[#1a1a1a] p-3 rounded-xl border border-[#292929] text-center">
              <div>
                <p className="text-[10px] uppercase font-semibold text-gray-400">Total Billed</p>
                <p className="text-sm font-black text-white">₹{selectedMemberDetail.financial_summary.total_billed}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-semibold text-gray-400">Total Paid</p>
                <p className="text-sm font-black text-emerald-400">₹{selectedMemberDetail.financial_summary.total_paid}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-semibold text-gray-400">Balance Due</p>
                <p className={`text-sm font-black ${selectedMemberDetail.financial_summary.outstanding_balance > 0 ? 'text-red-500' : 'text-gray-300'}`}>
                  ₹{selectedMemberDetail.financial_summary.outstanding_balance}
                </p>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap items-center justify-between border-b border-[#262626] mb-4 gap-2">
              <div className="flex text-xs font-bold">
                {[
                  { id: 'memberships', label: 'Membership History' },
                  { id: 'invoices', label: 'Invoices' },
                  { id: 'payments', label: 'Payment Receipts' },
                  { id: 'change_history', label: 'Change History' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={async () => {
                      setActiveTab(tab.id);
                      if (tab.id === 'change_history' && selectedMemberDetail?.member?.id) {
                        try {
                          const hist = await api.get(`/api/memberships/change-history/${selectedMemberDetail.member.id}`);
                          setChangeHistory(hist);
                        } catch {}
                      }
                    }}
                    className={`px-3 py-2 border-b-2 transition ${
                      activeTab === tab.id
                        ? 'border-red-600 text-red-500'
                        : 'border-transparent text-gray-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    const next = !showArchived;
                    setShowArchived(next);
                    fetchMembers(search, next);
                  }}
                  className={`mb-1 px-3 py-1.5 rounded-lg text-xs font-bold border ${
                    showArchived
                      ? 'bg-yellow-600/20 border-yellow-500 text-yellow-300'
                      : 'bg-white/5 border-[#333333] text-gray-300'
                  }`}
                >
                  {showArchived ? 'Viewing: Archived' : 'View Archived'}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={async () => {
                    const reason = window.prompt('Enter pause reason:');
                    if (!reason) return;
                    try {
                      await api.post(`/api/memberships/${selectedMemberDetail.member.id}/pause`, { reason });
                      await fetchMembers();
                      const updated = await api.get(`/api/members/${selectedMemberDetail.member.id}`);
                      setSelectedMemberDetail(updated);
                    } catch (err) {
                      setError(err.message || 'Failed to pause membership');
                    }
                  }}
                  className="mb-1 px-3 py-1.5 rounded-lg bg-yellow-600/20 hover:bg-yellow-600/30 text-yellow-300 border border-yellow-600/40 text-xs font-bold"
                >
                  Pause Membership
                </button>
                <button
                  onClick={async () => {
                    try {
                      await api.post(`/api/memberships/${selectedMemberDetail.member.id}/resume`, {});
                      await fetchMembers();
                      const updated = await api.get(`/api/members/${selectedMemberDetail.member.id}`);
                      setSelectedMemberDetail(updated);
                    } catch (err) {
                      setError(err.message || 'Failed to resume membership');
                    }
                  }}
                  className="mb-1 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-600/40 text-xs font-bold"
                >
                  Resume Membership
                </button>
                <button
                  onClick={async () => {
                    const isArch = selectedMemberDetail.member.is_archived;
                    if (!window.confirm(isArch ? 'Restore this archived member?' : 'Archive this member? Financial history will be preserved.')) return;
                    try {
                      await api.post(`/api/members/${selectedMemberDetail.member.id}/${isArch ? 'restore' : 'archive'}`, {});
                      setSelectedMemberDetail(null);
                      await fetchMembers();
                    } catch (err) {
                      setError(err.message || 'Failed to update archive status');
                    }
                  }}
                  className="mb-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-gray-200 text-xs font-bold"
                >
                  {selectedMemberDetail.member.is_archived ? 'Restore Member' : 'Archive Member'}
                </button>
                <button
                  onClick={async () => {
                  try {
                    const plans = await api.get('/api/memberships/plans');
                    setAvailablePlans(plans);
                    if (plans.length > 0) setNewPlanId(String(plans[0].id));
                    setChangePreview(null);
                    setShowChangePackModal(true);
                  } catch (err) {
                    setError(err.message || 'Failed to load plans');
                  }
                }}
                className="mb-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
              >
                Change Membership Pack
              </button>
              </div>
            </div>

            {/* Tab 1: Memberships */}
            {activeTab === 'memberships' && (
              <div className="space-y-2">
                {selectedMemberDetail.memberships.length === 0 ? (
                  <p className="text-xs text-gray-500 py-4 text-center">No membership history found.</p>
                ) : (
                  selectedMemberDetail.memberships.map((m) => (
                    <div key={m.id} className="p-3 rounded-xl bg-[#1c1c1c] border border-[#292929] flex justify-between items-center text-xs">
                      <div>
                        <p className="font-bold text-white">{m.plan_name}</p>
                        <p className="text-[11px] text-gray-400">From {m.start_date} to {m.expiry_date}</p>
                      </div>
                      <div className="text-right">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          m.status === 'PAUSED'
                            ? 'bg-yellow-950 text-yellow-400 border border-yellow-800'
                            : m.is_expired || m.status === 'Expired'
                            ? 'bg-red-950 text-red-400 border border-red-800'
                            : 'bg-green-950 text-green-400 border border-green-800'
                        }`}>
                          {m.status === 'PAUSED' ? '🟡 Paused' : (m.is_expired || m.status === 'Expired') ? '🔴 Inactive / Expired' : '🟢 Active'}
                        </span>
                        <p className="text-[11px] text-gray-400 mt-0.5">₹{m.final_amount}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Tab 2: Invoices */}
            {activeTab === 'invoices' && (
              <div className="space-y-2">
                {selectedMemberDetail.invoices.length === 0 ? (
                  <p className="text-xs text-gray-500 py-4 text-center">No invoices generated yet.</p>
                ) : (
                  selectedMemberDetail.invoices.map((inv) => (
                    <div key={inv.id} className="p-3 rounded-xl bg-[#1c1c1c] border border-[#292929] flex justify-between items-center text-xs">
                      <div>
                        <p className="font-bold text-white font-mono">{inv.invoice_number}</p>
                        <p className="text-[11px] text-gray-400">{inv.invoice_date} • {inv.description}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-white">₹{inv.total_payable}</p>
                        <span className={`text-[10px] font-bold ${inv.payment_status === 'Fully Paid' ? 'text-green-400' : 'text-red-400'}`}>
                          {inv.payment_status}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Tab 3: Payments */}
            {activeTab === 'payments' && (
              <div className="space-y-2">
                {selectedMemberDetail.payments.length === 0 ? (
                  <p className="text-xs text-gray-500 py-4 text-center">No payments recorded yet.</p>
                ) : (
                  selectedMemberDetail.payments.map((p) => (
                    <div key={p.id} className="p-3 rounded-xl bg-[#1c1c1c] border border-[#292929] flex justify-between items-center text-xs">
                      <div>
                        <p className="font-bold text-white font-mono">{p.payment_number}</p>
                        <p className="text-[11px] text-gray-400">{p.payment_date} • {p.payment_method}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-black text-emerald-400">+₹{p.amount}</p>
                        <p className="text-[10px] text-gray-500">By {p.received_by}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Tab 4: Membership Change History */}
            {activeTab === 'change_history' && (
              <div className="space-y-2">
                {changeHistory.length === 0 ? (
                  <p className="text-xs text-gray-500 py-4 text-center">No membership pack changes recorded.</p>
                ) : (
                  changeHistory.map((h) => (
                    <div key={h.id} className="p-3 rounded-xl bg-[#1c1c1c] border border-[#292929] text-xs space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-white">{h.previous_plan_name} → {h.new_plan_name}</span>
                        <span className="text-[11px] text-gray-400">Effective: {h.effective_date}</span>
                      </div>
                      <p className="text-[11px] text-gray-400">
                        Price: ₹{h.previous_price} → ₹{h.new_price} | Diff: ₹{h.price_difference} | New Expiry: {h.new_expiry_date}
                      </p>
                      <p className="text-[11px] text-gray-500">
                        By: {h.changed_by} {h.adjustment_invoice_number ? `• Adj Invoice: ${h.adjustment_invoice_number}` : ''} {h.reason ? `• Reason: ${h.reason}` : ''}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Change Membership Pack Modal */}
      {showChangePackModal && selectedMemberDetail && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-[#2e2e2e] rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-white">Change Membership Pack</h3>
            <p className="text-xs text-gray-400">
              {selectedMemberDetail.member.full_name} ({selectedMemberDetail.member.member_id})
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-gray-300 mb-1">New Membership Pack</label>
                <select
                  value={newPlanId}
                  onChange={(e) => { setNewPlanId(e.target.value); setChangePreview(null); }}
                  className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-white"
                >
                  {availablePlans.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} — ₹{p.fee} ({p.duration_days} days)</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-300 mb-1">Effective Date</label>
                  <input
                    type="date"
                    value={effectiveDate}
                    onChange={(e) => { setEffectiveDate(e.target.value); setChangePreview(null); }}
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-gray-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={retainDuration}
                      onChange={(e) => { setRetainDuration(e.target.checked); setChangePreview(null); }}
                      className="accent-red-600"
                    />
                    <span>Retain existing expiry date</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-300 mb-1">Reason for Change</label>
                <input
                  type="text"
                  value={changeReason}
                  onChange={(e) => setChangeReason(e.target.value)}
                  placeholder="e.g., Upgrade to Personal Training"
                  className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-white"
                />
              </div>

              {changePreview && (
                <div className="p-3 rounded-xl bg-[#1a1a1a] border border-[#2e2e2e] space-y-1">
                  <p className="font-bold text-white">Price Difference Breakdown</p>
                  <p className="text-gray-300">Previous Plan: {changePreview.current_plan} (₹{changePreview.previous_price})</p>
                  <p className="text-gray-300">New Plan: {changePreview.new_plan} (₹{changePreview.new_price})</p>
                  <p className="text-gray-300">Amount Already Paid: ₹{changePreview.amount_already_paid} | Outstanding: ₹{changePreview.outstanding_balance}</p>
                  <p className="font-bold text-red-400">
                    {changePreview.additional_payable > 0
                      ? `Additional Payable: ₹${changePreview.additional_payable}`
                      : changePreview.credit_adjustment > 0
                      ? `Credit / Adjustment: ₹${changePreview.credit_adjustment}`
                      : 'No price difference (₹0)'}
                  </p>
                  <p className="text-emerald-400">New Expiry Date: {changePreview.new_expiry_date}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#262626]">
              <button
                type="button"
                onClick={() => setShowChangePackModal(false)}
                className="px-4 py-2 rounded-xl bg-white/5 text-gray-300 text-xs"
              >
                Cancel
              </button>
              {!changePreview ? (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const prev = await api.post('/api/memberships/change-pack/preview', {
                        member_id: selectedMemberDetail.member.id,
                        new_plan_id: parseInt(newPlanId, 10),
                        effective_date: effectiveDate,
                        retain_existing_duration: retainDuration,
                        reason: changeReason,
                      });
                      setChangePreview(prev);
                    } catch (err) {
                      setError(err.message || 'Failed to calculate preview');
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                >
                  Calculate Price Difference
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowConfirmChange(true)}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                >
                  Review & Confirm
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Membership Pack Change Dialog */}
      {showConfirmChange && changePreview && (
        <div className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-red-600/40 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-3 text-xs">
            <h3 className="text-base font-bold text-white">Confirm Membership Pack Change</h3>
            <p className="text-gray-300">Member: <b>{changePreview.member_name}</b> ({changePreview.member_code})</p>
            <p className="text-gray-300">Current Pack: <b>{changePreview.current_plan}</b></p>
            <p className="text-gray-300">New Pack: <b>{changePreview.new_plan}</b></p>
            <p className="text-gray-300">Price Difference: <b>₹{changePreview.price_difference}</b></p>
            <p className="text-gray-300">Effective Date: <b>{changePreview.effective_date}</b></p>
            <p className="text-emerald-400">New Expiry Date: <b>{changePreview.new_expiry_date}</b></p>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#262626]">
              <button
                type="button"
                onClick={() => setShowConfirmChange(false)}
                className="px-4 py-2 rounded-xl bg-white/5 text-gray-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={changingPack}
                onClick={async () => {
                  try {
                    setChangingPack(true);
                    await api.post('/api/memberships/change-pack', {
                      member_id: selectedMemberDetail.member.id,
                      new_plan_id: parseInt(newPlanId, 10),
                      effective_date: effectiveDate,
                      retain_existing_duration: retainDuration,
                      reason: changeReason,
                    });
                    setShowConfirmChange(false);
                    setShowChangePackModal(false);
                    await fetchMembers();
                    const updated = await api.get(`/api/members/${selectedMemberDetail.member.id}`);
                    setSelectedMemberDetail(updated);
                  } catch (err) {
                    setError(err.message || 'Failed to change membership pack');
                  } finally {
                    setChangingPack(false);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold disabled:opacity-50"
              >
                {changingPack ? 'Saving...' : 'Confirm Change'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-[#2e2e2e] rounded-2xl max-w-xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-white mb-1">Register Gym Member</h3>
            <p className="text-xs text-gray-400 mb-5">Assign initial plan, calculate fee & generate automatic invoice.</p>

            <form onSubmit={handleAddMember} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Anandha Kumar"
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Mobile Number (10 digits) *</label>
                  <input
                    type="tel"
                    required
                    pattern="[0-9]{10}"
                    value={mobileNumber}
                    onChange={(e) => {
                      setMobileNumber(e.target.value);
                      if (!whatsappNumber) setWhatsappNumber(e.target.value);
                    }}
                    placeholder="9876543210"
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">WhatsApp Number</label>
                  <input
                    type="tel"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="For invoice sharing"
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Email (Optional)</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="member@example.com"
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              {/* Plan Presets */}
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-2">Select Membership Plan</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { name: '1 Month General', months: 1, fee: 1000 },
                    { name: '1 Month General + Cardio', months: 1, fee: 1500 },
                    { name: 'Personal Training', months: 1, fee: 2500 },
                  ].map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => handlePlanChange(p.name, p.months, p.fee)}
                      className={`p-2.5 rounded-xl text-left border transition ${
                        planName === p.name
                          ? 'bg-red-600/20 border-red-500 text-white'
                          : 'bg-[#1a1a1a] border-[#292929] text-gray-400 hover:text-white'
                      }`}
                    >
                      <p className="text-[11px] font-bold">{p.name}</p>
                      <p className="text-xs font-black text-red-400 mt-0.5">₹{p.fee}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Fee, Discount, Amount Paid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#181818] p-3 rounded-xl border border-[#2a2a2a]">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-400 mb-1">Plan Fee (₹)</label>
                  <input
                    type="number"
                    value={fee}
                    onChange={(e) => {
                      const f = parseFloat(e.target.value) || 0;
                      setFee(f);
                      setAmountPaid(Math.max(0, f - discount));
                    }}
                    className="w-full bg-[#121212] border border-[#333333] rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-400 mb-1">Discount (₹)</label>
                  <input
                    type="number"
                    value={discount}
                    onChange={(e) => {
                      const d = parseFloat(e.target.value) || 0;
                      setDiscount(d);
                      setAmountPaid(Math.max(0, fee - d));
                    }}
                    className="w-full bg-[#121212] border border-[#333333] rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-400 mb-1">Amount Paid (₹)</label>
                  <input
                    type="number"
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(parseFloat(e.target.value) || 0)}
                    className="w-full bg-[#121212] border border-[#333333] rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI / GPay / PhonePe</option>
                    <option value="Card">Credit / Debit Card</option>
                    <option value="Bank Transfer">Bank Transfer / NEFT</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Notes</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Medical info, referral, goals"
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  />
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
                  {submitting ? 'Registering...' : 'Register & Generate Bill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

