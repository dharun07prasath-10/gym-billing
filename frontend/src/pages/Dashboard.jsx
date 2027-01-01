import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { BattleLogo } from '../components/BattleLogo';
import {
  Users,
  CreditCard,
  CheckCircle,
  AlertTriangle,
  Clock,
  ArrowUpRight,
  TrendingUp,
  DollarSign,
  UserPlus,
  PlusCircle,
  Bot,
  Filter,
  RefreshCw
} from 'lucide-react';

export const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('all_time');
  const [error, setError] = useState('');
  const [expiryModal, setExpiryModal] = useState(null);

  const fetchStats = async (selectedPeriod = period) => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get(`/api/dashboard/stats?period=${selectedPeriod}`);
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats(period);
  }, [period]);

  const m = data?.metrics || {};

  return (
    <div className="space-y-6">
      {/* Dashboard Header with Official Logo (Location #3) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#222222]">
        <div>
          <div className="flex items-center gap-3">
            <BattleLogo variant="default" sizeOverride={42} showTagline={false} />
            <span className="text-gray-600 text-2xl hidden sm:inline">|</span>
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">Main Dashboard</h1>
              <p className="text-xs text-gray-400">Kilvelur Gym Metrics, Active Plans & Financial Analytics</p>
            </div>
          </div>
        </div>

        {/* Date Filters & Quick Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-[#141414] border border-[#2a2a2a] rounded-xl p-1 text-xs">
            {['today', 'this_week', 'this_month', 'all_time'].map((pKey) => (
              <button
                key={pKey}
                onClick={() => setPeriod(pKey)}
                className={`px-3 py-1.5 rounded-lg font-semibold capitalize transition ${
                  period === pKey
                    ? 'bg-red-600 text-white shadow-md shadow-red-900/30'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {pKey.replace('_', ' ')}
              </button>
            ))}
          </div>

          <button
            onClick={() => fetchStats(period)}
            className="p-2.5 rounded-xl bg-[#181818] border border-[#2a2a2a] text-gray-300 hover:text-white hover:border-red-500/50 transition"
            title="Refresh Metrics"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin text-red-500' : ''} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-600/50 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Members */}
        <div className="bg-[#121212] border border-[#222222] rounded-2xl p-4 sm:p-5 relative overflow-hidden group hover:border-red-600/40 transition">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Members</span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Users size={18} />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-white">{m.total_members ?? 0}</p>
          <p className="text-[11px] text-gray-500 mt-1">+{m.new_registrations ?? 0} registrations ({period})</p>
        </div>

        {/* Active Memberships */}
        <div className="bg-[#121212] border border-[#222222] rounded-2xl p-4 sm:p-5 relative overflow-hidden group hover:border-red-600/40 transition">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Members</span>
            <div className="p-2 rounded-xl bg-green-500/10 text-green-400 border border-green-500/20">
              <CheckCircle size={18} />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-white">{m.active_memberships ?? 0}</p>
          <p className="text-[11px] text-green-400 font-medium mt-1">Valid gym passes</p>
        </div>

        {/* Expiring Soon */}
        <div className="bg-[#121212] border border-[#222222] rounded-2xl p-4 sm:p-5 relative overflow-hidden group hover:border-red-600/40 transition">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Expiring in 7 Days</span>
            <div className="p-2 rounded-xl bg-yellow-500/10 text-yellow-400 border border-yellow-500/20">
              <Clock size={18} />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-white">{m.expiring_soon ?? 0}</p>
          <p className="text-[11px] text-yellow-500 font-medium mt-1">Needs renewal attention</p>
        </div>

        {/* Expired */}
        <div className="bg-[#121212] border border-[#222222] rounded-2xl p-4 sm:p-5 relative overflow-hidden group hover:border-red-600/40 transition">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Expired Passes</span>
            <div className="p-2 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20">
              <AlertTriangle size={18} />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-white">{m.expired_memberships ?? 0}</p>
          <p className="text-[11px] text-red-400 font-medium mt-1">Membership ended</p>
        </div>
      </div>

      {/* Card 5 & Card 6 — Membership Expiry Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() =>
            setExpiryModal({
              title: 'Recently Expired Memberships (1–3 Months)',
              members: stats?.recently_expired_members || [],
            })
          }
          className="text-left bg-[#121212] border border-yellow-600/30 hover:border-yellow-500/60 rounded-2xl p-5 transition"
        >
          <div className="flex items-center justify-between text-yellow-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Recently Expired (1–3 Months)</span>
            <Clock size={18} />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-white">{m.recently_expired_1_to_3_months ?? 0}</p>
          <p className="text-[11px] text-gray-400 mt-1">Click to view members expired 30–90 days ago</p>
        </button>

        <button
          type="button"
          onClick={() =>
            setExpiryModal({
              title: 'Long-Time Expired Memberships (> 3 Months)',
              members: stats?.long_time_expired_members || [],
            })
          }
          className="text-left bg-[#121212] border border-red-600/30 hover:border-red-500/60 rounded-2xl p-5 transition"
        >
          <div className="flex items-center justify-between text-red-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Long-Time Expired (&gt; 3 Months)</span>
            <AlertTriangle size={18} />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-white">{m.long_time_expired_over_3_months ?? 0}</p>
          <p className="text-[11px] text-gray-400 mt-1">Click to view members expired over 90 days ago</p>
        </button>
      </div>

      {/* Expiry Modal */}
      {expiryModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-[#2e2e2e] rounded-2xl max-w-2xl w-full p-6 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#262626] mb-4">
              <h3 className="text-base font-bold text-white">{expiryModal.title}</h3>
              <button onClick={() => setExpiryModal(null)} className="text-gray-400 hover:text-white text-sm">✕</button>
            </div>
            {expiryModal.members.length === 0 ? (
              <p className="text-xs text-gray-500 py-6 text-center">No members in this expiry category.</p>
            ) : (
              <div className="space-y-2">
                {expiryModal.members.map((mem) => (
                  <div key={mem.id} className="p-3 rounded-xl bg-[#1c1c1c] border border-[#292929] flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-white">{mem.full_name} <span className="text-red-400 font-mono">({mem.member_id})</span></p>
                      <p className="text-gray-400">{mem.mobile_number} • {mem.plan_name}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-red-400 font-bold">Expired {mem.days_expired} days ago</p>
                      <p className="text-gray-500">Expiry: {mem.expiry_date}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Financial Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Total Billed */}
        <div className="bg-gradient-to-br from-[#161616] to-[#0f0f0f] border border-[#262626] rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Billed ({period})</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <CreditCard size={18} />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-white">
            ₹{period === 'all_time' ? (m.total_amount_billed ?? 0).toLocaleString('en-IN') : (m.period_billed ?? 0).toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-gray-500 mt-1">Total invoices issued: {m.total_invoices ?? 0}</p>
        </div>

        {/* Payments Received */}
        <div className="bg-gradient-to-br from-[#161616] to-[#0f0f0f] border border-[#262626] rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Collected Payments</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <DollarSign size={18} />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-emerald-400">
            ₹{period === 'all_time' ? (m.total_payments_received ?? 0).toLocaleString('en-IN') : (m.period_received ?? 0).toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-gray-500 mt-1">Settled into gym account</p>
        </div>

        {/* Outstanding Balance */}
        <div className="bg-gradient-to-br from-[#1f1111] to-[#120a0a] border border-red-900/40 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-red-300 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Outstanding Balance</span>
            <div className="p-2 rounded-xl bg-red-600/20 text-red-400 border border-red-600/30">
              <TrendingUp size={18} />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-red-500">
            ₹{(m.total_outstanding_balance ?? 0).toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-red-300/80 mt-1">Pending payments from members</p>
        </div>
      </div>

      {/* Quick Action Shortcuts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          to="/members"
          className="flex items-center gap-3 p-4 rounded-xl bg-[#141414] hover:bg-[#1c1c1c] border border-[#262626] hover:border-red-600/40 transition group"
        >
          <div className="p-2.5 rounded-lg bg-red-600/15 text-red-500 group-hover:bg-red-600 group-hover:text-white transition">
            <UserPlus size={18} />
          </div>
          <div className="text-left">
            <p className="text-xs font-bold text-white">Add Member</p>
            <p className="text-[10px] text-gray-400">Register new gym client</p>
          </div>
        </Link>

        <Link
          to="/billing"
          className="flex items-center gap-3 p-4 rounded-xl bg-[#141414] hover:bg-[#1c1c1c] border border-[#262626] hover:border-red-600/40 transition group"
        >
          <div className="p-2.5 rounded-lg bg-red-600/15 text-red-500 group-hover:bg-red-600 group-hover:text-white transition">
            <PlusCircle size={18} />
          </div>
          <div className="text-left">
            <p className="text-xs font-bold text-white">Create Invoice</p>
            <p className="text-[10px] text-gray-400">Unique auto-sequencing</p>
          </div>
        </Link>

        <Link
          to="/memberships"
          className="flex items-center gap-3 p-4 rounded-xl bg-[#141414] hover:bg-[#1c1c1c] border border-[#262626] hover:border-red-600/40 transition group"
        >
          <div className="p-2.5 rounded-lg bg-red-600/15 text-red-500 group-hover:bg-red-600 group-hover:text-white transition">
            <Clock size={18} />
          </div>
          <div className="text-left">
            <p className="text-xs font-bold text-white">Renew Plan</p>
            <p className="text-[10px] text-gray-400">Extend membership date</p>
          </div>
        </Link>

        <Link
          to="/ai-agent"
          className="flex items-center gap-3 p-4 rounded-xl bg-[#141414] hover:bg-[#1c1c1c] border border-[#262626] hover:border-red-600/40 transition group"
        >
          <div className="p-2.5 rounded-lg bg-red-600/15 text-red-500 group-hover:bg-red-600 group-hover:text-white transition">
            <Bot size={18} />
          </div>
          <div className="text-left">
            <p className="text-xs font-bold text-white">BATTLE AI</p>
            <p className="text-[10px] text-gray-400">Natural language voice/chat</p>
          </div>
        </Link>
      </div>

      {/* Recent Registrations and Recent Payments Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Registrations */}
        <div className="bg-[#121212] border border-[#222222] rounded-2xl p-5">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#222222]">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Users size={16} className="text-red-500" />
              <span>Recent Registrations</span>
            </h2>
            <Link to="/members" className="text-xs text-red-500 hover:text-red-400 font-semibold flex items-center gap-1">
              <span>View All</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="space-y-2.5">
            {data?.recent_registrations?.length ? (
              data.recent_registrations.map((mItem) => (
                <div
                  key={mItem.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#181818] border border-[#262626]"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-red-600/20 text-red-400 flex items-center justify-center font-bold text-xs">
                      {mItem.full_name?.charAt(0) || 'M'}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">{mItem.full_name}</p>
                      <p className="text-[11px] text-gray-400">{mItem.member_id} • {mItem.mobile_number}</p>
                    </div>
                  </div>
                  <span className="text-[11px] text-gray-500">{mItem.registration_date}</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-gray-500 text-center py-4">No recent member registrations.</p>
            )}
          </div>
        </div>

        {/* Recent Payments */}
        <div className="bg-[#121212] border border-[#222222] rounded-2xl p-5">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#222222]">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <DollarSign size={16} className="text-emerald-500" />
              <span>Recent Payments</span>
            </h2>
            <Link to="/billing" className="text-xs text-red-500 hover:text-red-400 font-semibold flex items-center gap-1">
              <span>View Invoices</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="space-y-2.5">
            {data?.recent_payments?.length ? (
              data.recent_payments.map((pItem) => (
                <div
                  key={pItem.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#181818] border border-[#262626]"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs">
                      ₹
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">{pItem.member_name}</p>
                      <p className="text-[11px] text-gray-400">{pItem.invoice_number} • {pItem.payment_method}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-black text-emerald-400">+₹{pItem.amount}</span>
                    <p className="text-[10px] text-gray-500">{pItem.payment_date}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-gray-500 text-center py-4">No recent payments recorded.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

