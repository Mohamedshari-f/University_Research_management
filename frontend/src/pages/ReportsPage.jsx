import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { FileSpreadsheet, FileDown } from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import api from '../services/api';
import { useUniversity } from '../context/UniversityContext';
import PageHeader from '../components/ui/PageHeader';
import DataTable from '../components/ui/DataTable';

const REPORT_TYPES = [
  { value: 'students', label: 'Registered Students' },
  { value: 'supervisors', label: 'Supervisors & Workload' },
  { value: 'proposals', label: 'Research Proposals' },
  { value: 'projects', label: 'Research Projects' },
  { value: 'progress', label: 'Student Progress Reports' },
  { value: 'theses', label: 'Thesis Submissions' },
  { value: 'departments', label: 'Department Statistics' },
];

export default function ReportsPage() {
  const { university } = useUniversity();
  const [reportType, setReportType] = useState('students');
  const [department, setDepartment] = useState('');
  const [departments, setDepartments] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/reports/overview', {
        params: { reportType, department },
      });
      setRows(data.data.rows || []);
    } catch {
      toast.error('Failed to generate report');
    } finally {
      setLoading(false);
    }
  }, [reportType, department]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  useEffect(() => {
    api.get('/admin/departments').then((r) => setDepartments(r.data.data || [])).catch(() => {});
  }, []);

  const exportExcel = () => {
    if (rows.length === 0) return toast.error('No data to export');
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, reportType.toUpperCase());
    XLSX.writeFile(wb, `URTMS_${reportType}_report.xlsx`);
    toast.success('Excel report downloaded');
  };

  const exportPDF = () => {
    if (rows.length === 0) return toast.error('No data to export');
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(14);
    doc.text(university.universityName || 'URTMS', 14, 14);
    doc.setFontSize(11);
    doc.text(`Institutional Report: ${REPORT_TYPES.find((t) => t.value === reportType)?.label}`, 14, 21);
    doc.setFontSize(9);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 27);

    const headers = Object.keys(rows[0]);
    const body = rows.map((r) => headers.map((h) => String(r[h] ?? '')));

    autoTable(doc, {
      startY: 32,
      head: [headers.map((h) => h.toUpperCase())],
      body,
      styles: { fontSize: 8 },
    });

    doc.save(`${university.shortName || 'URTMS'}_${reportType}_report.pdf`);
    toast.success('PDF report downloaded');
  };

  const columns =
    rows.length > 0
      ? Object.keys(rows[0]).map((key) => ({
          key,
          label: key.replace(/([A-Z])/g, ' $1').toUpperCase(),
        }))
      : [{ key: 'empty', label: 'Report Data' }];

  return (
    <div>
      <PageHeader
        title="Reports & Institutional Analytics"
        subtitle="Generate filterable academic research reports with one-click PDF and Excel export."
        actions={
          <div className="flex gap-2">
            <button onClick={exportExcel} className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4" /> Export Excel
            </button>
            <button onClick={exportPDF} className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg flex items-center gap-2">
              <FileDown className="w-4 h-4" /> Export PDF
            </button>
          </div>
        }
      />

      <DataTable
        columns={columns}
        data={rows}
        loading={loading}
        filters={
          <div className="flex flex-wrap gap-2">
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg font-medium"
            >
              {REPORT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
            >
              <option value="">All Departments</option>
              {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
            </select>
          </div>
        }
      />
    </div>
  );
}
