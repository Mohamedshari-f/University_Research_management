import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Upload, Download, Trash2, FileText } from 'lucide-react';
import api, { getDocumentDownloadUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/ui/PageHeader';
import DataTable from '../components/ui/DataTable';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';

const CATEGORIES = [
  'Proposal',
  'Thesis Chapter',
  'Final Thesis',
  'Progress Report',
  'Review Feedback',
  'Evaluation',
  'Approval Record',
  'Defense Document',
];

export default function DocumentsPage() {
  const { user, hasRole } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Approval Record');
  const [file, setFile] = useState(null);

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/documents', {
        params: { limit: 50, search, category: categoryFilter },
      });
      setDocuments(data.data || []);
    } catch {
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter]);

  useEffect(() => {
    fetchDocs();
  }, [fetchDocs]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return toast.error('Select a PDF, DOC, or DOCX file');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', title || file.name);
      fd.append('category', category);
      await api.post('/documents', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Document uploaded');
      setUploadOpen(false);
      setTitle('');
      setFile(null);
      fetchDocs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/documents/${id}`);
      toast.success('Document deleted');
      fetchDocs();
    } catch {
      toast.error('Delete failed');
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '0 B';
    const kb = bytes / 1024;
    return kb > 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${kb.toFixed(1)} KB`;
  };

  const columns = [
    {
      key: 'title',
      label: 'Document',
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
          <div>
            <p className="font-medium text-slate-900">{r.title}</p>
            <p className="text-xs text-slate-500">{r.originalName} &bull; {formatSize(r.fileSize)}</p>
          </div>
        </div>
      ),
    },
    { key: 'category', label: 'Category', render: (r) => <StatusBadge status={r.category} /> },
    { key: 'uploadedBy', label: 'Uploaded By', render: (r) => `${r.uploadedBy?.firstName || ''} ${r.uploadedBy?.lastName || ''}` },
    { key: 'version', label: 'Version', render: (r) => `v${r.version}` },
    { key: 'createdAt', label: 'Uploaded', render: (r) => new Date(r.createdAt).toLocaleDateString() },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <a
            href={getDocumentDownloadUrl(r._id)}
            target="_blank"
            rel="noreferrer"
            className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-indigo-50"
            title="Download"
          >
            <Download className="w-4 h-4" />
          </a>
          {(hasRole('admin', 'coordinator') || r.uploadedBy?._id === user?._id) && (
            <button onClick={() => handleDelete(r._id)} className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50" title="Delete">
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Central Document Repository"
        subtitle="Securely manage research proposals, thesis chapters, evaluations, approval records, and defense files."
        actions={
          <button onClick={() => setUploadOpen(true)} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg flex items-center gap-2">
            <Upload className="w-4 h-4" /> Upload Document
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={documents}
        loading={loading}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search document title or filename..."
        filters={
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        }
      />

      <Modal isOpen={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload Research Document" size="sm">
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Document Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Ethics Approval Letter" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">File (PDF, DOC, DOCX — max 20MB)</label>
            <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setFile(e.target.files[0])} className="w-full text-xs" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setUploadOpen(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg">Upload</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
