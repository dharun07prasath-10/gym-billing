import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { BattleLogo } from '../components/BattleLogo';
import {
  Calendar,
  Clock,
  PlusCircle,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Sparkles,
  Search,
  ArrowRight
} from 'lucide-react';

export const Memberships = () => {
  const [plans, setPlans] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Renewal form
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [customPlanName, setCustomPlanName] = useState('1 Month General');
  const [durationMonths, setDurationMonths] = useState(1);
  const [durationDays, setDurationDays] = useState(30);
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [fee, setFee] = useState(1000);
  const [discount, setDiscount] = useState(0);
  const [amountPaid, setAmountPaid] = useState(1000);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // New Plan modal
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [newPlanName, setNewPlanName] = useState('');
  const [newPlanMonths, setNewPlanMonths] = useState(1);
  const [newPlanDays, setNewPlanDays] = useState(30);
  const [newPlanFee, setNewPlanFee] = useState(1000);
  const [newPlanDesc, setNewPlanDesc] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      const [plansData, membersData] = await Promise.all([
        api.get('/api/memberships/plans'),
        api.get('/api/members')
      ]);
      setPlans(plansData);
      setMembers(membersData);
      if (plansData.length > 0) {
        setSelectedPlanId(plansData[0].id);
        setCustomPlanName(plansData[0].name);
        setFee(plansData[0].fee);
        setAmountPaid(plansData[0].fee);
        setDurationMonths(plansData[0].duration_months);
        setDurationDays(plansData[0].duration_days);
      }
    } catch (err) {
      setError(err.message || 'Failed to load membership data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handlePlanSelect = (p) => {
    setSelectedPlanId(p.id);
    setCustomPlanName(p.name);
    setFee(p.fee);
    setDurationMonths(p.duration_months);
    setDurationDays(p.duration_days);
    setAmountPaid(Math.max(0, p.fee - discount));
  };

  const handleRenew = async (e) => {
    e.preventDefault();
    if (!selectedMemberId) {
      setError('Please select a member to renew.');
      return;
    }
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.post('/api/memberships/renew', {
        member_id: parseInt(selectedMemberId),
        plan_id: selectedPlanId ? parseInt(selectedPlanId) : null,
        plan_name: customPlanName,
        start_date: startDate,
        duration_months: parseInt(durationMonths),
        duration_days: parseInt(durationDays),
        fee: parseFloat(fee),
        discount: parseFloat(discount),
        amount_paid: parseFloat(amountPaid),
        payment_method: paymentMethod,
        notes: notes || null
      });

      setSuccess(`Membership renewed successfully! Invoice ${res.invoice_number} generated (Valid until ${res.expiry_date}).`);
      fetchData();
    } catch (err) {
      setError(err.message || 'Failed to renew membership.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/memberships/plans', {
        name: newPlanName,
        duration_months: parseInt(newPlanMonths),
        duration_days: parseInt(newPlanDays),
        fee: parseFloat(newPlanFee),
        description: newPlanDesc
      });
      setShowPlanModal(false);
      setNewPlanName('');
      setNewPlanDesc('');
      fetchData();
    } catch (err) {
      alert(err.message || 'Failed to create plan.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header with Official Logo (Location #8) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#222222]">
        <div className="flex items-center gap-3">
          <BattleLogo variant="default" sizeOverride={42} showTagline={false} />
          <span className="text-gray-600 text-2xl hidden sm:inline">|</span>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white">Membership Plans & Renewals</h1>
            <p className="text-xs text-gray-400">Configurable 1, 3, 6, 12 Month & Custom Gym Durations</p>
          </div>
        </div>

        <button
          onClick={() => setShowPlanModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1c1c1c] hover:bg-[#252525] border border-[#333333] text-white font-bold text-xs sm:text-sm transition self-start sm:self-auto"
        >
          <PlusCircle size={16} className="text-red-500" />
          <span>Create New Plan</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-600/40 text-red-300 text-sm flex items-center gap-2">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-xl bg-green-950/40 border border-green-600/40 text-green-300 text-sm flex items-center gap-2">
          <CheckCircle size={18} />
          <span>{success}</span>
        </div>
      )}

      {/* Plans Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {plans.map((p) => {
          const isSelected = selectedPlanId === p.id;
          return (
            <div
              key={p.id}
              onClick={() => handlePlanSelect(p)}
              className={`p-5 rounded-2xl border cursor-pointer transition relative overflow-hidden flex flex-col justify-between ${isSelected
                ? 'bg-red-950/20 border-red-500 shadow-lg shadow-red-950/40'
                : 'bg-[#121212] border-[#222222] hover:border-red-600/30'
                }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-red-400">
                    {p.duration_months} Month(s)
                  </span>
                  {isSelected && (
                    <span className="p-1 rounded-full bg-red-600 text-white">
                      <CheckCircle size={12} />
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-black text-white">{p.name}</h3>
                <p className="text-xs text-gray-400 mt-1">{p.description || `${p.duration_days} days training access`}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#262626] flex items-baseline justify-between">
                <span className="text-2xl font-black text-white">₹{p.fee}</span>
                <span className="text-[10px] text-gray-500 uppercase font-semibold">Standard Price</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Membership Renewal Form Card */}
      <div className="bg-[#121212] border border-[#222222] rounded-2xl p-6 shadow-xl">
        <h2 className="text-base font-bold text-white mb-1 flex items-center gap-2">
          <RefreshCw size={18} className="text-red-500" />
          <span>Renew Member Subscription</span>
        </h2>
        <p className="text-xs text-gray-400 mb-6">
          Calculates accurate new expiry date (automatically extending active memberships), generates next unique invoice sequence, and saves to database.
        </p>

        <form onSubmit={handleRenew} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Select Member *</label>
              <select
                required
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="w-full bg-[#181818] border border-[#2a2a2a] rounded-xl px-3 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-red-500"
              >
                <option value="">-- Choose Member from Database --</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.full_name} ({m.member_id}) — {m.mobile_number}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Plan Name</label>
              <input
                type="text"
                required
                value={customPlanName}
                onChange={(e) => setCustomPlanName(e.target.value)}
                className="w-full bg-[#181818] border border-[#2a2a2a] rounded-xl px-3 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-red-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Start Date</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-[#181818] border border-[#2a2a2a] rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-red-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Duration (Months)</label>
              <input
                type="number"
                min="1"
                max="36"
                value={durationMonths}
                onChange={(e) => {
                  const m = parseInt(e.target.value) || 1;
                  setDurationMonths(m);
                  setDurationDays(m * 30);
                }}
                className="w-full bg-[#181818] border border-[#2a2a2a] rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-red-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Duration (Days)</label>
              <input
                type="number"
                min="1"
                value={durationDays}
                onChange={(e) => setDurationDays(parseInt(e.target.value) || 30)}
                className="w-full bg-[#181818] border border-[#2a2a2a] rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-red-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 bg-[#181818] p-4 rounded-xl border border-[#2a2a2a]">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Plan Fee (₹)</label>
              <input
                type="number"
                value={fee}
                onChange={(e) => {
                  const f = parseFloat(e.target.value) || 0;
                  setFee(f);
                  setAmountPaid(Math.max(0, f - discount));
                }}
                className="w-full bg-[#121212] border border-[#333333] rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Discount (₹)</label>
              <input
                type="number"
                value={discount}
                onChange={(e) => {
                  const d = parseFloat(e.target.value) || 0;
                  setDiscount(d);
                  setAmountPaid(Math.max(0, fee - d));
                }}
                className="w-full bg-[#121212] border border-[#333333] rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Amount Paid (₹)</label>
              <input
                type="number"
                value={amountPaid}
                onChange={(e) => setAmountPaid(parseFloat(e.target.value) || 0)}
                className="w-full bg-[#121212] border border-[#333333] rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full bg-[#121212] border border-[#333333] rounded-lg px-3 py-2 text-xs text-white"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs sm:text-sm shadow-lg shadow-red-900/40 transition flex items-center gap-2"
            >
              <span>{submitting ? 'Processing Renewal...' : 'Confirm Renewal & Issue Invoice'}</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </form>
      </div>

      {/* Create Plan Modal */}
      {showPlanModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-[#2e2e2e] rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-1">Create Custom Membership Plan</h3>
            <p className="text-xs text-gray-400 mb-5">Add a new plan tier for Kilvelur gym members.</p>

            <form onSubmit={handleCreatePlan} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Plan Name *</label>
                <input
                  type="text"
                  required
                  value={newPlanName}
                  onChange={(e) => setNewPlanName(e.target.value)}
                  placeholder="e.g. Student Special (2 Months)"
                  className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Duration (Months)</label>
                  <input
                    type="number"
                    min="1"
                    value={newPlanMonths}
                    onChange={(e) => {
                      const m = parseInt(e.target.value) || 1;
                      setNewPlanMonths(m);
                      setNewPlanDays(m * 30);
                    }}
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Fee (₹) *</label>
                  <input
                    type="number"
                    required
                    value={newPlanFee}
                    onChange={(e) => setNewPlanFee(parseFloat(e.target.value) || 0)}
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Description</label>
                <input
                  type="text"
                  value={newPlanDesc}
                  onChange={(e) => setNewPlanDesc(e.target.value)}
                  placeholder="e.g. Special student concession"
                  className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#262626]">
                <button
                  type="button"
                  onClick={() => setShowPlanModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 text-gray-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                >
                  Save Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

