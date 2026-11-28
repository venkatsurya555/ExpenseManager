import {
  FEEDBACK_TYPES,
  feedbackInputSchema,
  type FeedbackInput,
} from '@expensemanager/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, MessageSquarePlus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useFinance } from '../context/FinanceContext';

export function SupportPage() {
  const { feedbackList, submitFeedback } = useFinance();
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FeedbackInput>({
    resolver: zodResolver(feedbackInputSchema),
    defaultValues: {
      type: 'FEEDBACK',
      subject: '',
      message: '',
    },
  });

  const onSubmit = async (data: FeedbackInput) => {
    await submitFeedback(data);
    reset({ type: 'FEEDBACK', subject: '', message: '' });
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Feedback &amp; Support
        </h1>
        <p className="text-sm text-slate-500">
          Share product feedback, report an issue, or contact support.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <MessageSquarePlus className="h-5 w-5 text-blue-600" />
              Submit Request
            </h2>
            {submitted && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Submitted
              </span>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Request Type
            </label>
            <select
              {...register('type')}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
            >
              {FEEDBACK_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Subject
            </label>
            <input
              type="text"
              placeholder="Brief summary"
              {...register('subject')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
            />
            {errors.subject && (
              <p className="mt-1 text-xs text-red-600">{errors.subject.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Message
            </label>
            <textarea
              rows={4}
              placeholder="Describe your feedback or issue..."
              {...register('message')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
            />
            {errors.message && (
              <p className="mt-1 text-xs text-red-600">{errors.message.message}</p>
            )}
          </div>

          <button
            type="submit"
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Send to Support
          </button>
        </form>

        <div className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Your Requests
          </h2>
          {feedbackList.length === 0 ? (
            <p className="text-sm text-slate-500">No requests submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {feedbackList.map((fb) => (
                <div
                  key={fb.id}
                  className="rounded-xl border border-slate-200 p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-blue-600">
                      {fb.type}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        fb.status === 'RESOLVED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {fb.status}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {fb.subject}
                  </p>
                  <p className="text-xs text-slate-600">{fb.message}</p>
                  {fb.adminNote && (
                    <p className="text-xs text-slate-500 bg-slate-50 rounded-lg p-2 mt-2">
                      Admin reply: {fb.adminNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
