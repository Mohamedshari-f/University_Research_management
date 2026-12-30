import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Award } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/ui/PageHeader';
import DataTable from '../components/ui/DataTable';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';

export default function EvaluationsPage() {
  const { hasRole } = useAuth();
  const [evaluations, setEvaluations] = useState([]);
  const [theses, setTheses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [evalModal, setEvalModal] = useState(false);

  const { register, handleSubmit, reset, watch } = useForm({
    defaultValues: {
      originality: 16,
      methodology: 20,
      literatureReview: 12,
      analysis: 20,
      presentation: 12,
      decision: 'Pass',
      feedback: '',
    },
  });

  const watched = watch();
  const totalPreview =
    Number(watched.originality || 0) +
    Number(watched.methodology || 0) +
    Number(watched.literatureReview || 0) +
    Number(watched.analysis || 0) +
    Number(watched.presentation || 0);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [evalRes, thesisRes] = await Promise.all([
        api.get('/theses/evaluations'),
        api.get('/theses', { params: { limit: 50 } }),
      ]);
      setEvaluations(evalRes.data.data || []);
      setTheses(thesisRes.data.data || []);
    } catch {
      toast.error('Failed to load evaluations');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onSubmit = async (values) => {
    try {
      await api.post(`/theses/${values.thesisId}/evaluate`, {
        criteriaScores: {
          originality: Number(values.originality),
          methodology: Number(values.methodology),
          literatureReview: Number(values.literatureReview),
          analysis: Number(values.analysis),
          presentation: Number(values.presentation),
        },
        decision: values.decision,
        feedback: values.feedback,
      });
      toast.success('Thesis evaluation recorded');
      setEvalModal(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Evaluation failed');
    }
  };

  const columns = [
    { key: 'thesis', label: 'Thesis Submission', render: (r) => <span className="font-medium text-slate-900">{r.thesis?.title}</span> },
    { key: 'examiner', label: 'Examiner', render: (r) => `${r.examiner?.firstName || ''} ${r.examiner?.lastName || ''}` },
    { key: 'marks', label: 'Marks', render: (r) => <span className="font-mono font-semibold text-indigo-700">{r.totalMarks} / {r.maxMarks}</span> },
    { key: 'grade', label: 'Grade', render: (r) => <span className="font-bold text-slate-900">{r.grade}</span> },
    { key: 'decision', label: 'Decision', render: (r) => <StatusBadge status={r.decision} /> },
    { key: 'evaluatedAt', label: 'Date', render: (r) => new Date(r.evaluatedAt).toLocaleDateString() },
  ];

  return (
    <div>
      <PageHeader
        title="Thesis Evaluations & Grading"
        subtitle="Standardized rubric evaluation, examiner marks, grades, and correction decisions."
        actions={
          hasRole('examiner', 'coordinator', 'admin') && theses.length > 0 && (
            <button
              onClick={() => {
                reset({
                  thesisId: theses[0]?._id || '',
                  originality: 17,
                  methodology: 21,
                  literatureReview: 13,
                  analysis: 21,
                  presentation: 13,
                  decision: 'Pass',
                  feedback: '',
                });
                setEvalModal(true);
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg flex items-center gap-2"
            >
              <Award className="w-4 h-4" /> Submit Evaluation
            </button>
          )
        }
      />

      <DataTable columns={columns} data={evaluations} loading={loading} />

      <Modal isOpen={evalModal} onClose={() => setEvalModal(false)} title="Thesis Examination Rubric">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Thesis Submission *</label>
            <select {...register('thesisId', { required: true })} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
              {theses.map((t) => <option key={t._id} value={t._id}>{t.title} ({t.submissionType})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Originality (/20)</label>
              <input type="number" min="0" max="20" {...register('originality')} className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Methodology (/25)</label>
              <input type="number" min="0" max="25" {...register('methodology')} className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Literature (/15)</label>
              <input type="number" min="0" max="15" {...register('literatureReview')} className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Analysis (/25)</label>
              <input type="number" min="0" max="25" {...register('analysis')} className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Presentation (/15)</label>
              <input type="number" min="0" max="15" {...register('presentation')} className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg" />
            </div>
            <div className="flex flex-col justify-center items-center bg-indigo-50 rounded-lg p-2">
              <span className="text-[11px] text-indigo-600 font-medium">Total Score</span>
              <span className="text-lg font-bold text-indigo-700">{totalPreview} / 100</span>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Final Decision</label>
            <select {...register('decision')} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg">
              <option value="Pass">Pass</option>
              <option value="Pass with Minor Corrections">Pass with Minor Corrections</option>
              <option value="Pass with Major Corrections">Pass with Major Corrections</option>
              <option value="Fail">Fail</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Examiner Feedback *</label>
            <textarea {...register('feedback', { required: true })} rows={3} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEvalModal(false)} className="px-4 py-2 text-sm border border-slate-300 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg">Submit Evaluation</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
