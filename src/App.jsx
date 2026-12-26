import { useState, useEffect, useMemo } from 'react';
import {
  LayoutDashboard,
  Users,
  Sparkles,
  Gift,
  History,
  Settings,
  Plus,
  Search,
  Send,
  Copy,
  Mail,
  MessageCircle,
  Trash2,
  Edit3,
  X,
  CheckCircle2,
  AlertCircle,
  DollarSign,
  Calendar,
  Database,
  FileSpreadsheet,
  Globe,
  RefreshCw,
  Download,
  Bot,
  Play,
  MapPin,
} from 'lucide-react';
import { INITIAL_CLIENTS, AGENCY_OFFERS } from './data/initialClients';
import { generateAIMessage } from './utils/aiGenerator';

const STORAGE_KEYS = {
  CLIENTS: 'techhanu_clients_v1',
  LOGS: 'techhanu_logs_v1',
  SETTINGS: 'techhanu_settings_v1',
};

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [clients, setClients] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CLIENTS);
    return saved ? JSON.parse(saved) : INITIAL_CLIENTS;
  });
  const [logs, setLogs] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.LOGS);
    return saved ? JSON.parse(saved) : [];
  });
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    return saved
      ? JSON.parse(saved)
      : {
          agencyName: 'Techhanu',
          geminiApiKey: '',
          supabaseUrl: '',
          supabaseKey: '',
          googleSheetWebhook: '',
          websiteWebhook: '',
          agentBackendUrl: 'http://localhost:3000',
        };
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [toast, setToast] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [agentStatus, setAgentStatus] = useState('Not Checked');
  const [mapQuery, setMapQuery] = useState({ city: 'Bahraich', category: 'cafe' });

  // Client Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    service: '',
    mrr: '',
    renewalDate: '',
    status: 'Active',
    notes: '',
  });

  // AI Studio State
  const [selectedClientId, setSelectedClientId] = useState(clients[0]?.id || '');
  const [messageType, setMessageType] = useState('renewal');
  const [tone, setTone] = useState('Professional');
  const [channel, setChannel] = useState('WhatsApp');
  const [customOffer, setCustomOffer] = useState('');
  const [generatedText, setGeneratedText] = useState('');
  const [aiSource, setAiSource] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(clients));
  }, [clients]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }, [settings]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const stats = useMemo(() => {
    const totalMrr = clients.reduce((sum, c) => sum + Number(c.mrr || 0), 0);
    const renewalsDue = clients.filter(
      (c) => c.status === 'Renewal Due' || c.status === 'Expiring Soon'
    ).length;
    return {
      totalClients: clients.length,
      totalMrr,
      renewalsDue,
      messagesSent: logs.length,
    };
  }, [clients, logs]);

  // Chronologically sorted clients for Upcoming Renewals
  const upcomingRenewals = useMemo(() => {
    return [...clients]
      .sort((a, b) => new Date(a.renewalDate) - new Date(b.renewalDate))
      .slice(0, 5);
  }, [clients]);

  const filteredClients = useMemo(() => {
    return clients.filter((c) => {
      const matchesSearch =
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.service.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [clients, searchQuery, statusFilter]);

  const openAddModal = () => {
    setEditingClient(null);
    setFormData({
      name: '',
      company: '',
      email: '',
      phone: '',
      service: 'Website + SEO',
      mrr: '1000',
      renewalDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      status: 'Active',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (client) => {
    setEditingClient(client);
    setFormData({ ...client });
    setIsModalOpen(true);
  };

  const handleSaveClient = (e) => {
    e.preventDefault();
    if (editingClient) {
      setClients((prev) =>
        prev.map((c) =>
          c.id === editingClient.id ? { ...formData, id: c.id, mrr: Number(formData.mrr) } : c
        )
      );
      showToast('Client updated!');
    } else {
      const newClient = {
        ...formData,
        id: `cl-${Date.now()}`,
        mrr: Number(formData.mrr),
        lastContacted: 'Never',
      };
      setClients((prev) => [newClient, ...prev]);
      setSelectedClientId(newClient.id);
      showToast('New client added!');
    }
    setIsModalOpen(false);
  };

  const handleDeleteClient = (id) => {
    setClients((prev) => prev.filter((c) => c.id !== id));
    showToast('Client removed.');
  };

  const openAIForClient = (client, type = 'renewal', offerText = '') => {
    setSelectedClientId(client.id);
    setMessageType(type);
    setCustomOffer(offerText);
    setGeneratedText('');
    setActiveTab('ai-studio');
  };

  const handleGenerate = async () => {
    const client = clients.find((c) => c.id === selectedClientId);
    if (!client) return showToast('Please select a client first.');
    setIsGenerating(true);
    const result = await generateAIMessage({
      client,
      messageType,
      tone,
      channel,
      customOffer,
      apiKey: settings.geminiApiKey,
      agencyName: settings.agencyName || 'Techhanu',
    });
    setGeneratedText(result.text);
    setAiSource(result.source);
    setIsGenerating(false);
  };

  const handleLogSent = (via) => {
    const client = clients.find((c) => c.id === selectedClientId);
    if (!client || !generatedText) return;
    const today = new Date().toISOString().split('T')[0];
    setLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        clientName: client.name,
        company: client.company,
        type: messageType,
        channel: via,
        date: new Date().toLocaleString(),
        preview: generatedText.slice(0, 110) + '...',
      },
      ...prev,
    ]);
    setClients((prev) =>
      prev.map((c) => (c.id === client.id ? { ...c, lastContacted: today } : c))
    );
    showToast(`Logged ${via} outreach to ${client.name}`);
  };

  const handleSendWhatsApp = () => {
    const client = clients.find((c) => c.id === selectedClientId);
    if (!client || !generatedText) return;
    const cleanPhone = (client.phone || '').replace(/[^0-9]/g, '');
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(generatedText)}`;
    window.open(url, '_blank');
    handleLogSent('WhatsApp');
  };

  const handleSendEmail = () => {
    const client = clients.find((c) => c.id === selectedClientId);
    if (!client || !generatedText) return;
    const lines = generatedText.split('\n');
    const subjectLine = lines[0]?.startsWith('Subject:')
      ? lines[0].replace('Subject:', '').trim()
      : `${settings.agencyName} Update`;
    const bodyText = lines[0]?.startsWith('Subject:')
      ? lines.slice(1).join('\n').trim()
      : generatedText;
    const url = `mailto:${client.email}?subject=${encodeURIComponent(
      subjectLine
    )}&body=${encodeURIComponent(bodyText)}`;
    window.open(url, '_blank');
    handleLogSent('Email');
  };

  // Integrations: Supabase, Google Sheets, Website
  const syncToSupabase = async () => {
    if (!settings.supabaseUrl || !settings.supabaseKey) {
      return showToast('Enter Supabase URL & Anon Key in Settings first.');
    }
    setIsSyncing(true);
    try {
      const res = await fetch(`${settings.supabaseUrl.replace(/\/$/, '')}/rest/v1/clients`, {
        method: 'POST',
        headers: {
          apikey: settings.supabaseKey,
          Authorization: `Bearer ${settings.supabaseKey}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify(clients),
      });
      if (res.ok) {
        showToast('Synced clients to Supabase!');
      } else {
        showToast(`Supabase error (${res.status}). Check table "clients".`);
      }
    } catch {
      showToast('Failed to reach Supabase. Check URL/CORS.');
    }
    setIsSyncing(false);
  };

  const syncToWebhook = async (url, label) => {
    if (!url) return showToast(`Enter ${label} URL in Settings first.`);
    setIsSyncing(true);
    try {
      await fetch(url, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agency: settings.agencyName, clients, logs }),
      });
      showToast(`Sent data to ${label}!`);
    } catch {
      showToast(`Failed to reach ${label}.`);
    }
    setIsSyncing(false);
  };

  const exportClientsCSV = () => {
    const headers = ['ID', 'Name', 'Company', 'Email', 'Phone', 'Service', 'MRR', 'Renewal Date', 'Status', 'Last Contacted'];
    const rows = clients.map((c) => [
      c.id,
      `"${c.name}"`,
      `"${c.company}"`,
      c.email,
      c.phone,
      `"${c.service}"`,
      c.mrr,
      c.renewalDate,
      c.status,
      c.lastContacted || 'Never',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `techhanu-clients-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported clients to CSV!');
  };

  const callAgentBackend = async (endpoint, method = 'GET', body = null) => {
    const baseUrl = (settings.agentBackendUrl || 'http://localhost:3000').replace(/\/$/, '');
    setIsSyncing(true);
    try {
      const res = await fetch(`${baseUrl}${endpoint}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setAgentStatus('Connected');
        showToast(data.message || `Success: ${endpoint}`);
      } else {
        setAgentStatus('Error');
        showToast(data.error || `Backend returned ${res.status}`);
      }
    } catch {
      setAgentStatus('Offline');
      showToast('Cannot reach 7-Agent Backend. Check URL or start server.');
    }
    setIsSyncing(false);
  };

  const getBadgeClass = (status) => {
    if (status === 'Active') return 'badge badge-active';
    if (status === 'Renewal Due') return 'badge badge-due';
    return 'badge badge-soon';
  };

  const selectedClient = clients.find((c) => c.id === selectedClientId);

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo" aria-hidden="true">T</div>
          <div>
            <div className="brand-name">{settings.agencyName || 'Techhanu'}</div>
            <div className="brand-tag">AI Agency CRM</div>
          </div>
        </div>

        <nav className="nav-list" aria-label="Main Navigation">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'clients', label: 'Clients', icon: Users },
            { id: 'ai-studio', label: 'AI Outreach Studio', icon: Sparkles },
            { id: 'agents', label: '7-Agent AI Sales', icon: Bot },
            { id: 'offers', label: 'Offers & Packages', icon: Gift },
            { id: 'logs', label: 'Activity Log', icon: History },
            { id: 'settings', label: 'Settings & Integrations', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div>{settings.geminiApiKey ? '🟢 Gemini AI Connected' : '⚡ Smart AI Ready'}</div>
        </div>
      </aside>

      <main className="main-content">
        {activeTab === 'dashboard' && (
          <>
            <div className="page-header">
              <div>
                <h1 className="page-title">Welcome back, {settings.agencyName}</h1>
                <p className="page-subtitle">Manage clients, track renewals, and send AI-powered offers.</p>
              </div>
              <div className="header-actions">
                <button className="btn btn-secondary" onClick={() => setActiveTab('ai-studio')}>
                  <Sparkles size={16} aria-hidden="true" /> AI Studio
                </button>
                <button className="btn btn-primary" onClick={openAddModal}>
                  <Plus size={16} aria-hidden="true" /> Add Client
                </button>
              </div>
            </div>

            <div className="kpi-grid">
              <div className="kpi-card">
                <div className="kpi-top">
                  <span>Total Clients</span>
                  <Users size={18} color="#818cf8" aria-hidden="true" />
                </div>
                <div className="kpi-value">{stats.totalClients}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-top">
                  <span>Monthly Recurring</span>
                  <DollarSign size={18} color="#34d399" aria-hidden="true" />
                </div>
                <div className="kpi-value">₹{stats.totalMrr.toLocaleString('en-IN')}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-top">
                  <span>Renewals Due / Soon</span>
                  <AlertCircle size={18} color="#fbbf24" aria-hidden="true" />
                </div>
                <div className="kpi-value">{stats.renewalsDue}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-top">
                  <span>AI Outreaches Sent</span>
                  <Send size={18} color="#a78bfa" aria-hidden="true" />
                </div>
                <div className="kpi-value">{stats.messagesSent}</div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Upcoming Renewals & Priority Clients</h2>
                <button className="btn btn-secondary" onClick={() => setActiveTab('clients')}>
                  View All Clients
                </button>
              </div>
              <div className="table-wrap">
                <table>
                  <caption className="sr-only">Upcoming client renewals sorted by date</caption>
                  <thead>
                    <tr>
                      <th>Client / Company</th>
                      <th>Service</th>
                      <th className="text-right">MRR</th>
                      <th>Renewal Date</th>
                      <th>Status</th>
                      <th>AI Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {upcomingRenewals.map((client) => (
                      <tr key={client.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{client.name}</div>
                          <div className="text-muted">{client.company}</div>
                        </td>
                        <td>{client.service}</td>
                        <td className="text-right" style={{ fontWeight: 600 }}>
                          ₹{client.mrr.toLocaleString('en-IN')}/mo
                        </td>
                        <td>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <Calendar size={14} color="#94a3b8" aria-hidden="true" />
                            {client.renewalDate}
                          </span>
                        </td>
                        <td>
                          <span className={getBadgeClass(client.status)}>{client.status}</span>
                        </td>
                        <td>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => openAIForClient(client, 'renewal')}
                          >
                            <Sparkles size={14} aria-hidden="true" /> AI Renewal
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {activeTab === 'clients' && (
          <>
            <div className="page-header">
              <div>
                <h1 className="page-title">Clients</h1>
                <p className="page-subtitle">All {clients.length} agency clients and their contract status.</p>
              </div>
              <div className="header-actions">
                <button className="btn btn-secondary" onClick={exportClientsCSV}>
                  <Download size={16} aria-hidden="true" /> Export CSV
                </button>
                <button className="btn btn-primary" onClick={openAddModal}>
                  <Plus size={16} aria-hidden="true" /> Add Client
                </button>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div className="search-box">
                  <Search size={16} aria-hidden="true" />
                  <label htmlFor="client-search" className="sr-only">
                    Search clients
                  </label>
                  <input
                    id="client-search"
                    className="input"
                    placeholder="Search client, company, or service..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="status-filter" className="sr-only">
                    Filter by status
                  </label>
                  <select
                    id="status-filter"
                    className="select"
                    style={{ width: 'auto', minWidth: 160 }}
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="All">All Statuses</option>
                    <option value="Active">Active</option>
                    <option value="Renewal Due">Renewal Due</option>
                    <option value="Expiring Soon">Expiring Soon</option>
                  </select>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <caption className="sr-only">All agency clients</caption>
                  <thead>
                    <tr>
                      <th>Client</th>
                      <th>Service & MRR</th>
                      <th>Renewal</th>
                      <th>Status</th>
                      <th>Last Contact</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredClients.map((client) => (
                      <tr key={client.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{client.name}</div>
                          <div className="text-muted">
                            {client.company} • {client.email}
                          </div>
                        </td>
                        <td>
                          <div>{client.service}</div>
                          <div style={{ fontSize: 12, color: 'var(--success)', fontWeight: 600 }}>
                            ₹{client.mrr.toLocaleString('en-IN')}/mo
                          </div>
                        </td>
                        <td>{client.renewalDate}</td>
                        <td>
                          <span className={getBadgeClass(client.status)}>{client.status}</span>
                        </td>
                        <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                          {client.lastContacted || 'Never'}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => openAIForClient(client, 'offer')}
                              title="Send AI Offer"
                            >
                              <Sparkles size={13} aria-hidden="true" /> Offer
                            </button>
                            <button
                              className="btn-icon"
                              onClick={() => openEditModal(client)}
                              aria-label={`Edit ${client.name}`}
                            >
                              <Edit3 size={14} aria-hidden="true" />
                            </button>
                            <button
                              className="btn-icon"
                              onClick={() => handleDeleteClient(client.id)}
                              aria-label={`Delete ${client.name}`}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {activeTab === 'ai-studio' && (
          <>
            <div className="page-header">
              <div>
                <h1 className="page-title">AI Outreach Studio</h1>
                <p className="page-subtitle">
                  Generate personalized renewal reminders & new service offers with AI.
                </p>
              </div>
            </div>

            <div className="grid-2">
              <div className="card">
                <h2 className="card-title" style={{ marginBottom: 16 }}>
                  1. Configure Message
                </h2>

                <div className="form-group">
                  <label htmlFor="ai-client-select" className="form-label">
                    Select Client
                  </label>
                  <select
                    id="ai-client-select"
                    className="select"
                    value={selectedClientId}
                    onChange={(e) => setSelectedClientId(e.target.value)}
                  >
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} — {c.company} ({c.status})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedClient && (
                  <div
                    style={{
                      background: 'var(--bg-input)',
                      padding: 12,
                      borderRadius: 8,
                      fontSize: 13,
                      marginBottom: 14,
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div>
                      <strong>Service:</strong> {selectedClient.service} (₹{selectedClient.mrr.toLocaleString('en-IN')}/mo)
                    </div>
                    <div>
                      <strong>Renewal:</strong> {selectedClient.renewalDate}
                    </div>
                    {selectedClient.notes && (
                      <div style={{ color: 'var(--text-secondary)', marginTop: 4 }}>
                        <strong>Notes:</strong> {selectedClient.notes}
                      </div>
                    )}
                  </div>
                )}

                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="form-group">
                    <label htmlFor="ai-message-type" className="form-label">
                      Message Type
                    </label>
                    <select
                      id="ai-message-type"
                      className="select"
                      value={messageType}
                      onChange={(e) => setMessageType(e.target.value)}
                    >
                      <option value="renewal">Renewal Reminder</option>
                      <option value="offer">New Offer / Upsell</option>
                      <option value="followup">Quick Follow-Up</option>
                      <option value="winback">Win-Back Pitch</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="ai-tone" className="form-label">
                      Tone
                    </label>
                    <select
                      id="ai-tone"
                      className="select"
                      value={tone}
                      onChange={(e) => setTone(e.target.value)}
                    >
                      <option value="Professional">Professional</option>
                      <option value="Friendly">Friendly</option>
                      <option value="Urgent">Urgent</option>
                      <option value="VIP">VIP</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="ai-channel" className="form-label">
                    Channel
                  </label>
                  <select
                    id="ai-channel"
                    className="select"
                    value={channel}
                    onChange={(e) => setChannel(e.target.value)}
                  >
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Email">Email</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="ai-custom-offer" className="form-label">
                    Custom Offer or Context (Optional)
                  </label>
                  <textarea
                    id="ai-custom-offer"
                    className="textarea"
                    rows={3}
                    placeholder="e.g., Offer 15% off annual renewal + free AI WhatsApp Bot setup..."
                    value={customOffer}
                    onChange={(e) => setCustomOffer(e.target.value)}
                  />
                </div>

                <button
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  onClick={handleGenerate}
                  disabled={isGenerating}
                >
                  <Sparkles size={16} aria-hidden="true" />
                  {isGenerating ? 'Generating...' : 'Generate Message with AI'}
                </button>
              </div>

              <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
                <div className="card-header">
                  <h2 className="card-title">2. Review & Send</h2>
                  {aiSource && <span className="badge badge-accent">{aiSource}</span>}
                </div>

                <label htmlFor="ai-generated-output" className="sr-only">
                  Generated AI Message
                </label>
                <textarea
                  id="ai-generated-output"
                  className="textarea"
                  style={{ flex: 1, minHeight: 280, lineHeight: 1.6, marginBottom: 16 }}
                  placeholder="Your AI-generated renewal or offer message will appear here..."
                  value={generatedText}
                  onChange={(e) => setGeneratedText(e.target.value)}
                />

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    className="btn btn-secondary"
                    disabled={!generatedText}
                    onClick={() => {
                      navigator.clipboard.writeText(generatedText);
                      showToast('Copied to clipboard!');
                    }}
                  >
                    <Copy size={15} aria-hidden="true" /> Copy
                  </button>
                  <button
                    className="btn btn-secondary"
                    disabled={!generatedText}
                    onClick={handleSendWhatsApp}
                  >
                    <MessageCircle size={15} aria-hidden="true" /> Send WhatsApp
                  </button>
                  <button
                    className="btn btn-primary"
                    disabled={!generatedText}
                    onClick={handleSendEmail}
                  >
                    <Mail size={15} aria-hidden="true" /> Send Email
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'agents' && (
          <>
            <div className="page-header">
              <div>
                <h1 className="page-title">7-Agent AI Sales Automation</h1>
                <p className="page-subtitle">
                  Control your 24/7 Groq + WhatsApp (+91 8470901434) lead generation pipeline from one place.
                </p>
              </div>
              <span className="badge badge-accent">Status: {agentStatus}</span>
            </div>

            <div className="grid-2">
              <div className="card">
                <h2 className="card-title" style={{ marginBottom: 16 }}>
                  1. Connect 7-Agent Backend
                </h2>
                <div className="form-group">
                  <label htmlFor="agent-url" className="form-label">
                    Backend URL (Local or Render Web Service)
                  </label>
                  <input
                    id="agent-url"
                    className="input"
                    placeholder="https://techhanu-sales-automation.onrender.com"
                    value={settings.agentBackendUrl || ''}
                    onChange={(e) => setSettings({ ...settings, agentBackendUrl: e.target.value })}
                  />
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    className="btn btn-secondary"
                    onClick={() => callAgentBackend('/health')}
                    disabled={isSyncing}
                  >
                    <RefreshCw size={15} aria-hidden="true" /> Check Health
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={() => callAgentBackend('/api/pipeline/run', 'POST')}
                    disabled={isSyncing}
                  >
                    <Play size={15} aria-hidden="true" /> Run CSV Pipeline
                  </button>
                  <button
                    className="btn btn-secondary"
                    onClick={() => callAgentBackend('/api/summary')}
                    disabled={isSyncing}
                  >
                    <Send size={15} aria-hidden="true" /> Send WhatsApp Summary
                  </button>
                </div>
              </div>

              <div className="card">
                <h2 className="card-title" style={{ marginBottom: 16 }}>
                  2. Local Maps Lead Finder (₹0 Free)
                </h2>
                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="form-group">
                    <label htmlFor="map-city" className="form-label">City / Area</label>
                    <input
                      id="map-city"
                      className="input"
                      value={mapQuery.city}
                      onChange={(e) => setMapQuery({ ...mapQuery, city: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="map-cat" className="form-label">Business Category</label>
                    <select
                      id="map-cat"
                      className="select"
                      value={mapQuery.category}
                      onChange={(e) => setMapQuery({ ...mapQuery, category: e.target.value })}
                    >
                      <option value="cafe">Cafes & Restaurants</option>
                      <option value="hospital">Hospitals & Clinics</option>
                      <option value="hotel">Hotels</option>
                      <option value="school">Schools & Coaching</option>
                      <option value="real_estate">Real Estate</option>
                    </select>
                  </div>
                </div>
                <button
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  onClick={() => callAgentBackend('/api/pipeline/maps', 'POST', mapQuery)}
                  disabled={isSyncing}
                >
                  <MapPin size={16} aria-hidden="true" /> Search Maps & Run 7 Agents
                </button>
              </div>
            </div>
          </>
        )}

        {activeTab === 'offers' && (
          <>
            <div className="page-header">
              <div>
                <h1 className="page-title">Offers & Packages</h1>
                <p className="page-subtitle">Pitch high-converting Techhanu packages to any client in 1 click.</p>
              </div>
            </div>

            <div className="grid-2">
              {AGENCY_OFFERS.map((offer) => (
                <div className="offer-card" key={offer.id}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                      <span className="badge badge-accent">{offer.tag}</span>
                      <span style={{ fontWeight: 700, color: 'var(--success)' }}>{offer.price}</span>
                    </div>
                    <h2 style={{ fontSize: 18, marginBottom: 8 }}>{offer.title}</h2>
                    <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{offer.description}</p>
                  </div>
                  <button
                    className="btn btn-primary"
                    onClick={() =>
                      openAIForClient(
                        clients[0] || {},
                        'offer',
                        `Pitching our "${offer.title}" (${offer.price}): ${offer.description}`
                      )
                    }
                  >
                    <Sparkles size={15} aria-hidden="true" /> Pitch This Offer with AI
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {activeTab === 'logs' && (
          <>
            <div className="page-header">
              <div>
                <h1 className="page-title">Activity Log</h1>
                <p className="page-subtitle">History of all AI-generated renewals and offers sent.</p>
              </div>
            </div>

            <div className="card">
              {logs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
                  No messages sent yet. Head to the AI Outreach Studio to send your first message!
                </div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <caption className="sr-only">Outreach activity log</caption>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Client</th>
                        <th>Type</th>
                        <th>Channel</th>
                        <th>Preview</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.map((log) => (
                        <tr key={log.id}>
                          <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{log.date}</td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{log.clientName}</div>
                            <div className="text-muted">{log.company}</div>
                          </td>
                          <td>
                            <span className="badge badge-accent">{log.type}</span>
                          </td>
                          <td>{log.channel}</td>
                          <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{log.preview}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'settings' && (
          <>
            <div className="page-header">
              <div>
                <h1 className="page-title">Settings & Integrations</h1>
                <p className="page-subtitle">
                  Connect Gemini AI, Supabase, Google Sheets, and your Website.
                </p>
              </div>
            </div>

            <div className="grid-2">
              <div className="card">
                <h2 className="card-title" style={{ marginBottom: 16 }}>
                  Agency & AI Profile
                </h2>
                <div className="form-group">
                  <label htmlFor="set-agency" className="form-label">Agency Name</label>
                  <input
                    id="set-agency"
                    className="input"
                    value={settings.agencyName}
                    onChange={(e) => setSettings({ ...settings, agencyName: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="set-gemini" className="form-label">Gemini API Key (Optional)</label>
                  <input
                    id="set-gemini"
                    className="input"
                    type="password"
                    placeholder="AIzaSy... (leave blank for built-in Smart AI)"
                    value={settings.geminiApiKey}
                    onChange={(e) => setSettings({ ...settings, geminiApiKey: e.target.value })}
                  />
                  <span className="text-muted">
                    Stored locally in your browser. Enables live Gemini 2.5 Flash generation.
                  </span>
                </div>
                <button className="btn btn-primary" onClick={() => showToast('Settings saved!')}>
                  <CheckCircle2 size={16} aria-hidden="true" /> Save Settings
                </button>
              </div>

              <div className="card">
                <h2 className="card-title" style={{ marginBottom: 16 }}>
                  Supabase, Google Sheets & Website
                </h2>

                <div className="form-group">
                  <label htmlFor="set-sb-url" className="form-label">
                    <Database size={13} style={{ display: 'inline', marginRight: 6 }} />
                    Supabase Project URL
                  </label>
                  <input
                    id="set-sb-url"
                    className="input"
                    placeholder="https://xyzcompany.supabase.co"
                    value={settings.supabaseUrl || ''}
                    onChange={(e) => setSettings({ ...settings, supabaseUrl: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="set-sb-key" className="form-label">Supabase Anon Key</label>
                  <input
                    id="set-sb-key"
                    className="input"
                    type="password"
                    placeholder="eyJhbGciOi..."
                    value={settings.supabaseKey || ''}
                    onChange={(e) => setSettings({ ...settings, supabaseKey: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="set-gsheet" className="form-label">
                    <FileSpreadsheet size={13} style={{ display: 'inline', marginRight: 6 }} />
                    Google Sheets Apps Script Webhook URL
                  </label>
                  <input
                    id="set-gsheet"
                    className="input"
                    placeholder="https://script.google.com/macros/s/.../exec"
                    value={settings.googleSheetWebhook || ''}
                    onChange={(e) =>
                      setSettings({ ...settings, googleSheetWebhook: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="set-web" className="form-label">
                    <Globe size={13} style={{ display: 'inline', marginRight: 6 }} />
                    Your Website Webhook / API URL
                  </label>
                  <input
                    id="set-web"
                    className="input"
                    placeholder="https://techhanu.com/api/crm-sync"
                    value={settings.websiteWebhook || ''}
                    onChange={(e) => setSettings({ ...settings, websiteWebhook: e.target.value })}
                  />
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={syncToSupabase}
                    disabled={isSyncing}
                  >
                    <RefreshCw size={14} aria-hidden="true" /> Sync Supabase
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => syncToWebhook(settings.googleSheetWebhook, 'Google Sheets')}
                    disabled={isSyncing}
                  >
                    <FileSpreadsheet size={14} aria-hidden="true" /> Sync Google Sheet
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => syncToWebhook(settings.websiteWebhook, 'Website')}
                    disabled={isSyncing}
                  >
                    <Globe size={14} aria-hidden="true" /> Sync Website
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `CREATE TABLE IF NOT EXISTS clients (\n  id TEXT PRIMARY KEY,\n  name TEXT,\n  company TEXT,\n  email TEXT,\n  phone TEXT,\n  service TEXT,\n  mrr NUMERIC,\n  "renewalDate" TEXT,\n  status TEXT,\n  notes TEXT,\n  "lastContacted" TEXT\n);`
                      );
                      showToast('Copied Supabase SQL schema!');
                    }}
                  >
                    <Copy size={14} aria-hidden="true" /> Copy Supabase SQL
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `function doPost(e) {\n  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();\n  var data = JSON.parse(e.postData.contents);\n  sheet.clear();\n  sheet.appendRow(['ID','Name','Company','Email','Phone','Service','MRR','Renewal Date','Status']);\n  (data.clients || []).forEach(function(c) {\n    sheet.appendRow([c.id, c.name, c.company, c.email, c.phone, c.service, c.mrr, c.renewalDate, c.status]);\n  });\n  return ContentService.createTextOutput('OK');\n}`
                      );
                      showToast('Copied Google Apps Script!');
                    }}
                  >
                    <Copy size={14} aria-hidden="true" /> Copy Google Sheet Script
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      {isModalOpen && (
        <div className="modal-backdrop">
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-header">
              <h2 id="modal-title" className="card-title">
                {editingClient ? 'Edit Client' : 'Add New Client'}
              </h2>
              <button
                className="btn-icon"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close modal"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSaveClient}>
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="form-group">
                  <label htmlFor="m-name" className="form-label">Client Name</label>
                  <input
                    id="m-name"
                    className="input"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="m-company" className="form-label">Company</label>
                  <input
                    id="m-company"
                    className="input"
                    required
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="form-group">
                  <label htmlFor="m-email" className="form-label">Email</label>
                  <input
                    id="m-email"
                    className="input"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="m-phone" className="form-label">WhatsApp / Phone</label>
                  <input
                    id="m-phone"
                    className="input"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="form-group">
                  <label htmlFor="m-service" className="form-label">Service</label>
                  <input
                    id="m-service"
                    className="input"
                    required
                    value={formData.service}
                    onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="m-mrr" className="form-label">Monthly Retainer (₹)</label>
                  <input
                    id="m-mrr"
                    className="input"
                    type="number"
                    required
                    value={formData.mrr}
                    onChange={(e) => setFormData({ ...formData, mrr: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="form-group">
                  <label htmlFor="m-renewal" className="form-label">Renewal Date</label>
                  <input
                    id="m-renewal"
                    className="input"
                    type="date"
                    required
                    value={formData.renewalDate}
                    onChange={(e) => setFormData({ ...formData, renewalDate: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="m-status" className="form-label">Status</label>
                  <select
                    id="m-status"
                    className="select"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  >
                    <option value="Active">Active</option>
                    <option value="Renewal Due">Renewal Due</option>
                    <option value="Expiring Soon">Expiring Soon</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="m-notes" className="form-label">Notes</label>
                <textarea
                  id="m-notes"
                  className="textarea"
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Client
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
