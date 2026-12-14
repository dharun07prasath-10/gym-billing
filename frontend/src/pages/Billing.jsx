import React, { useState, useEffect, useRef } from 'react';
import { api, getApiUrl } from '../services/api';
import { BattleLogo } from '../components/BattleLogo';
import { useBranding } from '../contexts/BrandingContext';
import {
  CreditCard,
  PlusCircle,
  Settings,
  Camera,
  Share2,
  Printer,
  Search,
  Filter,
  DollarSign,
  AlertCircle,
  CheckCircle,
  FileText,
  Clock,
  ArrowRight,
  Upload,
  Receipt
} from 'lucide-react';

export const Billing = () => {
  const { branding, getFullAssetUrl } = useBranding();
  const [invoices, setInvoices] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showInvoiceViewer, setShowInvoiceViewer] = useState(false);
  const [showOCRModal, setShowOCRModal] = useState(false);

  // Invoice Number Settings State
  const [seqConfig, setSeqConfig] = useState({
    prefix: 'BFG-INV-',
    starting_number: 1,
    next_number: 1,
    number_of_digits: 4,
    financial_year_prefix: '',
    preview_format: 'BFG-INV-0001'
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Create Invoice Form State
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [invoiceDescription, setInvoiceDescription] = useState('Gym Membership Fee');
  const [subtotal, setSubtotal] = useState(1500);
  const [discount, setDiscount] = useState(0);
  const [taxRate, setTaxRate] = useState(0);
  const [amountReceived, setAmountReceived] = useState(1500);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [invoiceNotes, setInvoiceNotes] = useState('');
  const [previewNumber, setPreviewNumber] = useState('');
  const [submittingInvoice, setSubmittingInvoice] = useState(false);

  // Record Payment State
  const [paymentInvoice, setPaymentInvoice] = useState(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState('Cash');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);

  // Active Invoice View & Print Format (A4 vs Thermal)
  const [activeInvoiceDetail, setActiveInvoiceDetail] = useState(null);
  const [printFormat, setPrintFormat] = useState('a4'); // 'a4' or 'thermal'

  // OCR State
  const [ocrFile, setOcrFile] = useState(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrResult, setOcrResult] = useState(null);

  const printRef = useRef();

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      const [invData, memData, seqData] = await Promise.all([
        api.get(`/api/billing/invoices?status=${statusFilter}&search=${encodeURIComponent(search)}`),
        api.get('/api/members'),
        api.get('/api/settings/invoice-sequence')
      ]);
      setInvoices(invData);
      setMembers(memData);
      setSeqConfig(seqData);
    } catch (err) {
      setError(err.message || 'Failed to load billing records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchData();
  };

  // Live calculation for create invoice modal
  const calcDiscounted = Math.max(0, subtotal - discount);
  const calcTaxAmount = Math.round(calcDiscounted * (taxRate / 100) * 100) / 100;
  const calcTotalPayable = Math.round((calcDiscounted + calcTaxAmount) * 100) / 100;
  const calcBalance = Math.round((calcTotalPayable - amountReceived) * 100) / 100;

  const handleOpenCreateModal = async () => {
    setShowCreateModal(true);
    if (members.length > 0 && !selectedMemberId) {
      setSelectedMemberId(members[0].id);
    }
    try {
      const seq = await api.get('/api/settings/invoice-sequence');
      setPreviewNumber(seq.preview_format);
    } catch (e) {
      // fallback
    }
  };

  const handleSaveInvoiceSettings = async (e) => {
    e.preventDefault();
    try {
      setSavingSettings(true);
      const res = await api.put('/api/settings/invoice-sequence', seqConfig);
      setSeqConfig(res);
      setSuccess('Invoice numbering sequence updated and audited.');
      setShowSettingsModal(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      alert(err.message || 'Failed to update invoice sequence settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateInvoiceSubmit = async (e) => {
    e.preventDefault();
    if (!selectedMemberId) {
      alert('Please select a member.');
      return;
    }
    try {
      setSubmittingInvoice(true);
      const res = await api.post('/api/billing/invoices', {
        member_id: parseInt(selectedMemberId),
        description: invoiceDescription,
        subtotal: parseFloat(subtotal),
        discount: parseFloat(discount),
        tax_rate: parseFloat(taxRate),
        amount_received: parseFloat(amountReceived),
        payment_method: paymentMethod,
        notes: invoiceNotes || null
      });

      setShowCreateModal(false);
      setSuccess(`Invoice ${res.invoice_number} generated successfully!`);
      fetchData();
      // Auto open invoice preview
      handleViewInvoice(res.invoice_id);
    } catch (err) {
      alert(err.message || 'Failed to create invoice.');
    } finally {
      setSubmittingInvoice(false);
    }
  };

  const handleOpenPayment = (inv) => {
    setPaymentInvoice(inv);
    setPayAmount(inv.outstanding_balance);
    setPayMethod('Cash');
    setPayRef('');
    setPayNotes('');
    setShowPaymentModal(true);
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    if (payAmount <= 0) {
      alert('Amount must be greater than zero.');
      return;
    }
    try {
      setSubmittingPayment(true);
      const res = await api.post('/api/billing/payments', {
        invoice_id: paymentInvoice.id,
        amount: parseFloat(payAmount),
        payment_method: payMethod,
        transaction_ref: payRef || null,
        notes: payNotes || null
      });

      setShowPaymentModal(false);
      setSuccess(`Payment ${res.payment_number} recorded! Remaining balance: ₹${res.new_outstanding_balance}`);
      fetchData();
    } catch (err) {
      alert(err.message || 'Failed to record payment.');
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handleViewInvoice = async (invoiceId) => {
    try {
      const data = await api.get(`/api/billing/invoices/${invoiceId}`);
      setActiveInvoiceDetail(data);
      setShowInvoiceViewer(true);
    } catch (err) {
      alert(err.message || 'Could not fetch invoice details.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppShare = async (invoiceId) => {
    try {
      const res = await api.post('/api/billing/share-whatsapp', { invoice_id: invoiceId });
      window.open(res.whatsapp_link, '_blank');
    } catch (err) {
      alert(err.message || 'Failed to prepare WhatsApp share link.');
    }
  };

  const handleOCRUpload = async (e) => {
    e.preventDefault();
    if (!ocrFile) return;
    try {
      setOcrLoading(true);
      const formData = new FormData();
      formData.append('file', ocrFile);
      const res = await api.post('/api/ocr/scan', formData);
      setOcrResult(res);
    } catch (err) {
      alert(err.message || 'Failed to scan bill.');
    } finally {
      setOcrLoading(false);
    }
  };

  const billingBg = branding?.billing_background;
  const hasBillingBg = billingBg?.is_active && billingBg?.url;

  return (
    <div className="space-y-6">
      {/* Billing Header with Official Logo (Location #9) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#222222]">
        <div className="flex items-center gap-3">
          <BattleLogo variant="default" sizeOverride={42} showTagline={false} />
          <span className="text-gray-600 text-2xl hidden sm:inline">|</span>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white">Billing & Invoicing System</h1>
            <p className="text-xs text-gray-400">Kilvelur Gym Invoices, Automated Numbering, Balance Tracking & OCR</p>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Invoice Number Settings Button */}
          <button
            onClick={() => setShowSettingsModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#181818] border border-[#2a2a2a] text-gray-300 hover:text-white text-xs font-semibold hover:border-red-500/40 transition"
            title="Configure Automatic Invoice Prefix & Numbering"
          >
            <Settings size={15} className="text-red-500" />
            <span>Invoice # Settings</span>
          </button>

          {/* Bill OCR Button */}
          <button
            onClick={() => {
              setOcrResult(null);
              setOcrFile(null);
              setShowOCRModal(true);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#181818] border border-[#2a2a2a] text-gray-300 hover:text-white text-xs font-semibold hover:border-red-500/40 transition"
            title="Upload Bill Photo or PDF for OCR Extraction"
          >
            <Camera size={15} className="text-red-500" />
            <span>Bill OCR / Camera</span>
          </button>

          {/* Create Invoice Button */}
          <button
            onClick={handleOpenCreateModal}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs sm:text-sm shadow-lg shadow-red-900/30 transition"
          >
            <PlusCircle size={16} />
            <span>Create Invoice</span>
          </button>
        </div>
      </div>

      {success && (
        <div className="p-4 rounded-xl bg-green-950/40 border border-green-600/40 text-green-300 text-sm flex items-center gap-2">
          <CheckCircle size={18} />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-600/40 text-red-300 text-sm flex items-center gap-2">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Tabs & Search Bar */}
      <div className="bg-[#121212] border border-[#222222] rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Status Filters */}
        <div className="flex items-center bg-[#181818] border border-[#2a2a2a] rounded-xl p-1 text-xs w-full md:w-auto">
          {['All', 'Fully Paid', 'Partially Paid', 'Unpaid'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`flex-1 md:flex-initial px-3.5 py-1.5 rounded-lg font-bold transition ${
                statusFilter === s
                  ? 'bg-red-600 text-white shadow-md shadow-red-900/30'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex items-center gap-2 w-full md:w-80">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Invoice # or customer name..."
              className="w-full bg-[#181818] border border-[#2a2a2a] rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl bg-[#202020] text-gray-300 hover:text-white text-xs font-semibold"
          >
            Search
          </button>
        </form>
      </div>

      {/* Invoices List Table */}
      <div className="bg-[#121212] border border-[#222222] rounded-2xl overflow-hidden shadow-xl">
        {loading ? (
          <div className="p-12 text-center text-gray-400 text-sm">Loading billing records...</div>
        ) : invoices.length === 0 ? (
          <div className="p-14 text-center text-gray-500 text-sm">
            <p className="font-semibold text-gray-400">No invoices found for selected filter.</p>
            <p className="text-xs text-gray-600 mt-1">Click "Create Invoice" to issue a new bill.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#181818] text-gray-400 uppercase font-semibold border-b border-[#262626]">
                <tr>
                  <th className="py-3.5 px-4">Invoice # & Date</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Total Payable</th>
                  <th className="py-3.5 px-4">Amount Paid</th>
                  <th className="py-3.5 px-4">Outstanding Balance</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222222] text-gray-300">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-white/[0.02] transition">
                    <td className="py-3.5 px-4">
                      <div>
                        <p className="font-mono font-bold text-white text-sm">{inv.invoice_number}</p>
                        <p className="text-[10px] text-gray-500">{inv.invoice_date} • {inv.created_by}</p>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div>
                        <p className="font-bold text-white">{inv.customer_name}</p>
                        <p className="text-[10px] text-gray-400">{inv.member_code} • {inv.contact_number}</p>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-bold text-white">
                      ₹{inv.total_payable.toFixed(2)}
                    </td>

                    <td className="py-3.5 px-4 text-emerald-400 font-bold">
                      ₹{inv.amount_received.toFixed(2)}
                    </td>

                    <td className="py-3.5 px-4">
                      {inv.outstanding_balance > 0 ? (
                        <span className="font-black text-red-500">
                          ₹{inv.outstanding_balance.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-gray-400">₹0.00</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          inv.payment_status === 'Fully Paid'
                            ? 'bg-green-950 text-green-400 border border-green-800'
                            : inv.payment_status === 'Partially Paid'
                            ? 'bg-yellow-950 text-yellow-400 border border-yellow-800'
                            : 'bg-red-950 text-red-400 border border-red-800'
                        }`}
                      >
                        {inv.payment_status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {inv.outstanding_balance > 0 && (
                          <button
                            onClick={() => handleOpenPayment(inv)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white text-xs font-semibold border border-emerald-600/30 transition"
                            title="Record Payment"
                          >
                            Pay
                          </button>
                        )}

                        <button
                          onClick={() => handleViewInvoice(inv.id)}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white text-xs font-semibold transition border border-white/5"
                          title="View / Print Invoice"
                        >
                          View / Print
                        </button>

                        <button
                          onClick={() => handleWhatsAppShare(inv.id)}
                          className="p-1.5 rounded-lg bg-green-500/10 hover:bg-green-500/20 text-green-400 transition"
                          title="Share on WhatsApp"
                        >
                          <Share2 size={14} />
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

      {/* MODAL 1: BILLING CONFIGURATION / INVOICE NUMBER SETTINGS */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-[#2e2e2e] rounded-2xl max-w-lg w-full p-6 shadow-2xl">
            <div className="flex items-center gap-2 mb-1">
              <Settings size={20} className="text-red-500" />
              <h3 className="text-lg font-bold text-white">Billing Configuration / Invoice Number Settings</h3>
            </div>
            <p className="text-xs text-gray-400 mb-5">
              Configure the automatic invoice prefix, digit padding, starting sequence, and financial year format. Future invoices will automatically adopt this numbering.
            </p>

            <form onSubmit={handleSaveInvoiceSettings} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Invoice Prefix *</label>
                  <input
                    type="text"
                    required
                    value={seqConfig.prefix}
                    onChange={(e) => setSeqConfig({ ...seqConfig, prefix: e.target.value })}
                    placeholder="e.g. BFG-INV-"
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Financial Year Prefix (Optional)</label>
                  <input
                    type="text"
                    value={seqConfig.financial_year_prefix || ''}
                    onChange={(e) => setSeqConfig({ ...seqConfig, financial_year_prefix: e.target.value })}
                    placeholder="e.g. 2026-27/ or leave blank"
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Starting Number</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={seqConfig.starting_number}
                    onChange={(e) => setSeqConfig({ ...seqConfig, starting_number: parseInt(e.target.value) || 1 })}
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Next Number</label>
                  <input
                    type="number"
                    min={seqConfig.starting_number}
                    required
                    value={seqConfig.next_number}
                    onChange={(e) => setSeqConfig({ ...seqConfig, next_number: parseInt(e.target.value) || seqConfig.starting_number })}
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Number of Digits</label>
                  <input
                    type="number"
                    min="1"
                    max="8"
                    required
                    value={seqConfig.number_of_digits}
                    onChange={(e) => setSeqConfig({ ...seqConfig, number_of_digits: parseInt(e.target.value) || 4 })}
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              {/* Live Preview Box */}
              <div className="p-4 rounded-xl bg-[#1c1c1c] border border-red-600/30">
                <span className="text-[10px] uppercase font-bold text-gray-400">Live Preview of Next Invoice Number:</span>
                <p className="text-xl font-mono font-black text-red-500 mt-1">
                  {(seqConfig.financial_year_prefix || '') + seqConfig.prefix + String(seqConfig.next_number).padStart(seqConfig.number_of_digits, '0')}
                </p>
                <p className="text-[11px] text-gray-400 mt-1">
                  Subsequent bills: {(seqConfig.financial_year_prefix || '') + seqConfig.prefix + String(seqConfig.next_number + 1).padStart(seqConfig.number_of_digits, '0')}, ...
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#262626]">
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 text-gray-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-lg shadow-red-900/30"
                >
                  {savingSettings ? 'Saving...' : 'Save Configuration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: CREATE INVOICE (Location #10) */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-[#2e2e2e] rounded-2xl max-w-xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            {/* Logo in Create Invoice page */}
            <div className="flex items-center justify-between pb-4 border-b border-[#262626] mb-4">
              <BattleLogo variant="default" sizeOverride={36} showTagline={false} />
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-gray-400">Next Invoice #</span>
                <p className="font-mono font-bold text-red-500 text-sm">{previewNumber}</p>
              </div>
            </div>

            <form onSubmit={handleCreateInvoiceSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Select Gym Member *</label>
                <select
                  required
                  value={selectedMemberId}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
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
                <label className="block text-xs font-semibold text-gray-300 mb-1">Description</label>
                <input
                  type="text"
                  required
                  value={invoiceDescription}
                  onChange={(e) => setInvoiceDescription(e.target.value)}
                  placeholder="e.g. Monthly Gym Subscription / Personal Training"
                  className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>

              {/* Financial Calculation Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#181818] p-3.5 rounded-xl border border-[#2a2a2a]">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-400 mb-1">Subtotal (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={subtotal}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value) || 0;
                      setSubtotal(v);
                      setAmountReceived(Math.max(0, v - discount));
                    }}
                    className="w-full bg-[#121212] border border-[#333333] rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-400 mb-1">Discount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={discount}
                    onChange={(e) => {
                      const d = parseFloat(e.target.value) || 0;
                      setDiscount(d);
                      setAmountReceived(Math.max(0, subtotal - d));
                    }}
                    className="w-full bg-[#121212] border border-[#333333] rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-400 mb-1">Tax Rate (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={taxRate}
                    onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                    className="w-full bg-[#121212] border border-[#333333] rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              {/* Live Totals Bar */}
              <div className="grid grid-cols-3 gap-2 bg-[#1f1616] border border-red-900/40 p-3 rounded-xl text-center">
                <div>
                  <p className="text-[10px] text-gray-400 uppercase font-semibold">Total Payable</p>
                  <p className="text-base font-black text-white">₹{calcTotalPayable.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 uppercase font-semibold">Amount Received</p>
                  <p className="text-base font-black text-emerald-400">₹{amountReceived.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 uppercase font-semibold">Balance Due</p>
                  <p className="text-base font-black text-red-500">₹{calcBalance.toFixed(2)}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Amount Paid Now (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={amountReceived}
                    onChange={(e) => setAmountReceived(parseFloat(e.target.value) || 0)}
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI / GPay / PhonePe</option>
                    <option value="Card">Card</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Notes (Optional)</label>
                <input
                  type="text"
                  value={invoiceNotes}
                  onChange={(e) => setInvoiceNotes(e.target.value)}
                  placeholder="Additional invoice remarks"
                  className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#262626]">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 text-gray-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingInvoice}
                  className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-lg shadow-red-900/30 flex items-center gap-2"
                >
                  <span>{submittingInvoice ? 'Finalizing Invoice...' : 'Generate & Finalize Bill'}</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: RECORD PAYMENT */}
      {showPaymentModal && paymentInvoice && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-[#2e2e2e] rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-1">Record Payment Receipt</h3>
            <p className="text-xs text-gray-400 mb-4">
              Invoice <span className="font-mono text-white font-bold">{paymentInvoice.invoice_number}</span> ({paymentInvoice.customer_name})
            </p>

            <div className="bg-[#181818] p-3 rounded-xl border border-[#2a2a2a] mb-4 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-400">Total Billed:</span>
                <span className="text-white font-bold">₹{paymentInvoice.total_payable}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Previously Paid:</span>
                <span className="text-emerald-400 font-bold">₹{paymentInvoice.amount_received}</span>
              </div>
              <div className="flex justify-between border-t border-[#333333] pt-1">
                <span className="text-red-400 font-semibold">Remaining Due:</span>
                <span className="text-red-500 font-black">₹{paymentInvoice.outstanding_balance}</span>
              </div>
            </div>

            <form onSubmit={handlePaymentSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Amount to Pay (₹) *</label>
                <input
                  type="number"
                  min="1"
                  max={paymentInvoice.outstanding_balance}
                  step="0.01"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(parseFloat(e.target.value) || 0)}
                  className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Payment Method</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI / GPay / PhonePe</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Transaction Ref / UTR (Optional)</label>
                <input
                  type="text"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="e.g. UPI Ref / Bank ID"
                  className="w-full bg-[#1c1c1c] border border-[#333333] rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#262626]">
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 text-gray-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingPayment}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  {submittingPayment ? 'Saving...' : 'Confirm Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: PROFESSIONAL INVOICE VIEWER & PRINT (Locations #11, #12, #13, #14) */}
      {showInvoiceViewer && activeInvoiceDetail && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-[#121212] border border-[#333333] rounded-2xl max-w-3xl w-full p-4 sm:p-6 shadow-2xl my-auto">
            {/* Action Bar (No Print) */}
            <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[#262626]">
              {/* Format Switcher: A4 vs Thermal Receipt */}
              <div className="flex items-center bg-[#1c1c1c] p-1 rounded-xl border border-[#2e2e2e] text-xs">
                <button
                  onClick={() => setPrintFormat('a4')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition ${
                    printFormat === 'a4' ? 'bg-red-600 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  A4 Print Format
                </button>
                <button
                  onClick={() => setPrintFormat('thermal')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1 ${
                    printFormat === 'thermal' ? 'bg-red-600 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Receipt size={14} />
                  <span>Thermal Receipt</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrint}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <Printer size={15} />
                  <span>Print Document</span>
                </button>
                <button
                  onClick={() => handleWhatsAppShare(activeInvoiceDetail.invoice.id)}
                  className="px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <Share2 size={15} />
                  <span>WhatsApp</span>
                </button>
                <button
                  onClick={() => setShowInvoiceViewer(false)}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* PRINTABLE INVOICE CONTAINER (Clean White Layout by Default) */}
            <div
              id="printable-invoice"
              ref={printRef}
              className={`bg-white text-black p-6 sm:p-8 rounded-xl shadow-inner ${
                printFormat === 'thermal' ? 'max-w-sm mx-auto font-mono text-xs' : 'w-full'
              }`}
            >
              {/* Invoice Header with Official Logo (Locations #11, #13, #14) */}
              <div className="flex items-start justify-between pb-4 border-b-2 border-black mb-4">
                <BattleLogo variant="invoice" sizeOverride={printFormat === 'thermal' ? 36 : 48} showTagline={true} />
                <div className="text-right">
                  <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-black">INVOICE</h2>
                  <p className="font-mono font-bold text-red-600 text-sm mt-0.5">
                    {activeInvoiceDetail.invoice.invoice_number}
                  </p>
                  <p className="text-xs text-gray-600">Date: {activeInvoiceDetail.invoice.invoice_date}</p>
                </div>
              </div>

              {/* Gym & Customer Info */}
              <div className="grid grid-cols-2 gap-4 pb-4 mb-4 border-b border-gray-200 text-xs">
                <div>
                  <p className="text-[10px] font-bold uppercase text-gray-500">Billed From:</p>
                  <p className="font-black text-black text-sm">BATTLE FITNESS</p>
                  <p className="text-gray-700">Kilvelur, Tamil Nadu, India</p>
                  <p className="text-gray-700">Official Gym & Strength Center</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold uppercase text-gray-500">Billed To:</p>
                  <p className="font-black text-black text-sm">{activeInvoiceDetail.customer.name}</p>
                  <p className="text-gray-700 font-mono">Member ID: {activeInvoiceDetail.customer.member_code}</p>
                  <p className="text-gray-700">Phone: {activeInvoiceDetail.customer.mobile}</p>
                </div>
              </div>

              {/* Plan Details / Description */}
              <div className="mb-4">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b-2 border-black bg-gray-100 text-gray-800">
                      <th className="py-2 px-2">Description</th>
                      <th className="py-2 px-2 text-right">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-gray-200">
                      <td className="py-3 px-2">
                        <p className="font-bold text-black">{activeInvoiceDetail.invoice.description}</p>
                        {activeInvoiceDetail.membership_plan?.expiry_date && (
                          <p className="text-[10px] text-gray-600">
                            Valid: {activeInvoiceDetail.membership_plan.start_date} to {activeInvoiceDetail.membership_plan.expiry_date}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-2 text-right font-mono font-bold">
                        ₹{activeInvoiceDetail.invoice.subtotal.toFixed(2)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Totals Breakdown */}
              <div className="flex justify-end mb-6 text-xs">
                <div className="w-64 space-y-1.5 font-mono">
                  <div className="flex justify-between text-gray-700">
                    <span>Subtotal:</span>
                    <span>₹{activeInvoiceDetail.invoice.subtotal.toFixed(2)}</span>
                  </div>
                  {activeInvoiceDetail.invoice.discount > 0 && (
                    <div className="flex justify-between text-red-600">
                      <span>Discount:</span>
                      <span>-₹{activeInvoiceDetail.invoice.discount.toFixed(2)}</span>
                    </div>
                  )}
                  {activeInvoiceDetail.invoice.tax_amount > 0 && (
                    <div className="flex justify-between text-gray-700">
                      <span>Tax ({activeInvoiceDetail.invoice.tax_rate}%):</span>
                      <span>+₹{activeInvoiceDetail.invoice.tax_amount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t-2 border-black pt-1.5 font-bold text-sm text-black">
                    <span>Total Payable:</span>
                    <span>₹{activeInvoiceDetail.invoice.total_payable.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Amount Paid:</span>
                    <span>₹{activeInvoiceDetail.invoice.amount_received.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between border-t border-gray-300 pt-1 font-black text-sm">
                    <span className="text-red-600">Outstanding Balance:</span>
                    <span className="text-red-600">₹{activeInvoiceDetail.invoice.outstanding_balance.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Status & Footer */}
              <div className="pt-4 border-t-2 border-dashed border-gray-300 text-center text-[11px] text-gray-600 space-y-1">
                <p className="font-bold uppercase tracking-wider text-black">
                  STATUS: {activeInvoiceDetail.invoice.payment_status} • METHOD: {activeInvoiceDetail.invoice.payment_method}
                </p>
                <p>Thank you for training with BATTLE FITNESS, Kilvelur!</p>
                <p className="text-[10px] text-gray-500 font-mono">Generated by {activeInvoiceDetail.invoice.created_by}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: BILL OCR & PDF SCANNER */}
      {showOCRModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#141414] border border-[#2e2e2e] rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
              <Camera size={20} className="text-red-500" />
              <span>Bill Photo & PDF OCR Capture</span>
            </h3>
            <p className="text-xs text-gray-400 mb-5">
              Upload an image (camera capture on mobile) or PDF bill. The system extracts financial fields, verifies for duplicate invoice numbers, and allows review.
            </p>

            <form onSubmit={handleOCRUpload} className="space-y-4">
              <div className="border-2 border-dashed border-[#333333] hover:border-red-500 rounded-2xl p-6 text-center cursor-pointer bg-[#181818] transition">
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  capture="environment"
                  onChange={(e) => setOcrFile(e.target.files[0])}
                  className="w-full text-xs text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-red-600 file:text-white hover:file:bg-red-700"
                />
                <p className="text-[11px] text-gray-500 mt-2">Supports Camera Snap, JPG, PNG, PDF</p>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowOCRModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 text-gray-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!ocrFile || ocrLoading}
                  className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50"
                >
                  {ocrLoading ? 'Scanning & Parsing...' : 'Run OCR Extraction'}
                </button>
              </div>
            </form>

            {/* OCR Extracted Results & Duplicate Warning */}
            {ocrResult && (
              <div className="mt-5 pt-4 border-t border-[#262626] space-y-3">
                {ocrResult.is_duplicate && (
                  <div className="p-3 rounded-xl bg-red-950/70 border border-red-600 text-red-300 text-xs font-bold flex items-center gap-2">
                    <AlertCircle size={16} />
                    <span>{ocrResult.duplicate_warning}</span>
                  </div>
                )}

                <div className="bg-[#1c1c1c] p-3 rounded-xl border border-[#2e2e2e] space-y-1.5 text-xs">
                  <p className="font-bold text-white">Extracted Bill Data:</p>
                  <p className="text-gray-400">Invoice Number: <span className="text-red-400 font-mono font-bold">{ocrResult.detected_invoice_number || 'Auto-generated sequence'}</span></p>
                  <p className="text-gray-400">Date: <span className="text-white font-mono">{ocrResult.detected_date}</span></p>
                  <p className="text-gray-400">Detected Amount: <span className="text-emerald-400 font-mono font-bold">₹{ocrResult.detected_amount}</span></p>
                </div>

                <button
                  onClick={() => {
                    setShowOCRModal(false);
                    setSubtotal(ocrResult.detected_amount || 1500);
                    setAmountReceived(ocrResult.detected_amount || 1500);
                    setShowCreateModal(true);
                  }}
                  className="w-full py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold"
                >
                  Transfer Extracted Fields to New Invoice
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

