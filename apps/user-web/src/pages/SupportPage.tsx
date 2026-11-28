import {
  FEEDBACK_TYPES,
  feedbackInputSchema,
  type FeedbackInput,
} from '@expensemanager/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { CheckCircle2, MessageSquarePlus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { EditorialCard, PageTransition } from '../components/ds/MotionPrimitives';
import { OrganicEmptyState } from '../components/ds/OrganicEmptyState';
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
    <PageTransition className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[#14452F]">
          Help &amp; Feedback
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold font-display text-[#0F1412] tracking-tight">
          Feedback &amp; Support
        </h1>
        <p className="text-sm text-[#627369]">
          Share product feedback, report an issue, or contact our team.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <EditorialCard className="lg:col-span-6 p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold font-display text-[#0F1412] flex items-center gap-2">
                <MessageSquarePlus className="h-5 w-5 text-[#14452F]" />
                Submit Request
              </h2>
              {submitted && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#14452F] bg-[#DCECE3] px-3 py-1 rounded-full"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Submitted
                </motion.span>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#627369] mb-1.5">
                Request Type
              </label>
              <select
                {...register('type')}
                className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-3.5 py-2.5 text-sm text-[#0F1412] focus:border-[#14452F] focus:outline-none"
              >
                {FEEDBACK_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#627369] mb-1.5">
                Subject
              </label>
              <input
                type="text"
                placeholder="Brief summary"
                {...register('subject')}
                className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-3.5 py-2.5 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none"
              />
              {errors.subject && (
                <p className="mt-1 text-xs text-[#E94F37]">
                  {errors.subject.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#627369] mb-1.5">
                Message
              </label>
              <textarea
                rows={4}
                placeholder="Describe your feedback or issue..."
                {...register('message')}
                className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-3.5 py-2.5 text-sm text-[#0F1412] focus:border-[#14452F] focus:bg-white focus:outline-none"
              />
              {errors.message && (
                <p className="mt-1 text-xs text-[#E94F37]">
                  {errors.message.message}
                </p>
              )}
            </div>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              className="rounded-full bg-[#0F1412] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14452F] transition-colors"
            >
              Send to Support
            </motion.button>
          </form>
        </EditorialCard>

        <EditorialCard className="lg:col-span-6 p-6">
          <h2 className="text-base font-bold font-display text-[#0F1412] mb-4">
            Your Requests
          </h2>
          {feedbackList.length === 0 ? (
            <OrganicEmptyState
              title="No support tickets yet"
              description="Any feedback or bug reports you send will be tracked here."
            />
          ) : (
            <div className="space-y-3">
              {feedbackList.map((fb) => (
                <div
                  key={fb.id}
                  className="rounded-2xl border border-[#E3EAE5] bg-[#F4F7F5]/70 p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#14452F]">
                      {fb.type}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        fb.status === 'RESOLVED'
                          ? 'bg-[#DCECE3] text-[#14452F]'
                          : 'bg-[#FDF3F1] text-[#E94F37]'
                      }`}
                    >
                      {fb.status}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#0F1412]">
                    {fb.subject}
                  </p>
                  <p className="text-xs text-[#627369]">{fb.message}</p>
                  {fb.adminNote && (
                    <p className="text-xs text-[#14452F] bg-white border border-[#DCE5DF] rounded-xl p-2.5 mt-2">
                      <strong>Admin reply:</strong> {fb.adminNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </EditorialCard>
      </div>
    </PageTransition>
  );
}
