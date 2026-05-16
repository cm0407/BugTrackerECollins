'use client';

import { useRef, useState } from 'react';
import { submitIssue } from '@/lib/api';

interface FormFields {
  title: string;
  description: string;
  reproductionSteps: string;
  reporterContact: string;
}

type FieldName = keyof FormFields;
type FieldErrors = Partial<Record<FieldName | 'general', string>>;

const EMPTY: FormFields = {
  title: '',
  description: '',
  reproductionSteps: '',
  reporterContact: '',
};

function matchField(error: string): FieldName | 'general' {
  const e = error.toLowerCase();
  if (e.includes('title')) return 'title';
  if (e.includes('description')) return 'description';
  if (e.includes('reproductionsteps') || e.includes('reproduction')) return 'reproductionSteps';
  if (e.includes('reportercontact') || e.includes('contact')) return 'reporterContact';
  return 'general';
}

function inputClass(hasError: boolean): string {
  const base =
    'block w-full rounded-lg border px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 shadow-sm transition-colors focus:outline-none focus:ring-2 focus:border-transparent';
  return hasError
    ? `${base} border-red-400 bg-red-50 focus:ring-red-500`
    : `${base} border-slate-300 bg-white focus:ring-indigo-500`;
}

function FieldLabel({
  htmlFor,
  text,
  required,
  optional,
}: {
  htmlFor: string;
  text: string;
  required?: boolean;
  optional?: boolean;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 flex items-baseline gap-1.5 text-sm font-medium text-slate-700"
    >
      {text}
      {required && (
        <span className="text-red-500" aria-hidden="true">
          *
        </span>
      )}
      {optional && <span className="text-xs font-normal text-slate-400">(optional)</span>}
    </label>
  );
}

function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p id={id} role="alert" className="mt-1.5 text-xs text-red-600">
      {message}
    </p>
  );
}

export default function BugReportForm() {
  const [fields, setFields] = useState<FormFields>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [successId, setSuccessId] = useState<number | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState(false);

  const titleRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const reproductionStepsRef = useRef<HTMLTextAreaElement>(null);
  const reporterContactRef = useRef<HTMLInputElement>(null);

  function focusField(field: FieldName) {
    if (field === 'title') titleRef.current?.focus();
    else if (field === 'description') descriptionRef.current?.focus();
    else if (field === 'reproductionSteps') reproductionStepsRef.current?.focus();
    else if (field === 'reporterContact') reporterContactRef.current?.focus();
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = e.target;
    setFields(prev => ({ ...prev, [name]: value }));
    setFieldErrors(prev => {
      const next = { ...prev };
      delete next[name as FieldName];
      return next;
    });
    setServerError(false);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const errors: FieldErrors = {};
    if (!fields.title.trim()) errors.title = 'Title is required.';
    if (!fields.description.trim()) errors.description = 'Description is required.';

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      focusField((Object.keys(errors) as FieldName[])[0]);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setServerError(false);

    const body = {
      title: fields.title.trim(),
      description: fields.description.trim(),
      ...(fields.reproductionSteps.trim()
        ? { reproductionSteps: fields.reproductionSteps.trim() }
        : {}),
      ...(fields.reporterContact.trim()
        ? { reporterContact: fields.reporterContact.trim() }
        : {}),
    };

    const result = await submitIssue(body);
    setSubmitting(false);

    if (result.type === 'success') {
      setSuccessId(result.id);
      setFields(EMPTY);
      return;
    }

    if (result.type === 'validation') {
      const field = matchField(result.error);
      setFieldErrors({ [field]: result.error });
      if (field !== 'general') focusField(field);
      return;
    }

    // server or network error — keep form data so user can retry
    setServerError(true);
  }

  if (successId !== null) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
          <svg
            className="h-7 w-7 text-emerald-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>
        <h2 className="mb-2 text-xl font-semibold text-slate-900">Report submitted</h2>
        <p className="mb-6 text-sm text-slate-500">
          Your report was received (issue&nbsp;#{successId}). We&apos;ll look into it.
        </p>
        <button
          type="button"
          onClick={() => setSuccessId(null)}
          className="text-sm font-medium text-indigo-600 transition-colors hover:text-indigo-800"
        >
          Submit another report
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"
    >
      {serverError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          Something went wrong on our end — your report wasn&apos;t saved. Your input is preserved.
          Please try again in a moment.
        </div>
      )}

      {/* Title */}
      <div>
        <FieldLabel htmlFor="title" text="Title" required />
        <input
          ref={titleRef}
          id="title"
          name="title"
          type="text"
          value={fields.title}
          onChange={handleChange}
          placeholder="Brief summary of the issue"
          aria-required="true"
          aria-describedby={fieldErrors.title ? 'title-error' : undefined}
          aria-invalid={!!fieldErrors.title || undefined}
          className={inputClass(!!fieldErrors.title)}
        />
        {fieldErrors.title && <FieldError id="title-error" message={fieldErrors.title} />}
      </div>

      {/* Description */}
      <div>
        <FieldLabel htmlFor="description" text="Description" required />
        <textarea
          ref={descriptionRef}
          id="description"
          name="description"
          rows={5}
          value={fields.description}
          onChange={handleChange}
          placeholder="What happened? What did you expect?"
          aria-required="true"
          aria-describedby={fieldErrors.description ? 'description-error' : undefined}
          aria-invalid={!!fieldErrors.description || undefined}
          className={`${inputClass(!!fieldErrors.description)} resize-y`}
        />
        {fieldErrors.description && (
          <FieldError id="description-error" message={fieldErrors.description} />
        )}
      </div>

      {/* Reproduction Steps */}
      <div>
        <FieldLabel htmlFor="reproductionSteps" text="Reproduction steps" optional />
        <textarea
          ref={reproductionStepsRef}
          id="reproductionSteps"
          name="reproductionSteps"
          rows={4}
          value={fields.reproductionSteps}
          onChange={handleChange}
          placeholder={'1. Open the app\n2. Navigate to ...\n3. Click ...'}
          aria-describedby={
            fieldErrors.reproductionSteps ? 'reproductionSteps-error' : undefined
          }
          aria-invalid={!!fieldErrors.reproductionSteps || undefined}
          className={`${inputClass(!!fieldErrors.reproductionSteps)} resize-y`}
        />
        {fieldErrors.reproductionSteps && (
          <FieldError
            id="reproductionSteps-error"
            message={fieldErrors.reproductionSteps}
          />
        )}
      </div>

      {/* Reporter Contact */}
      <div>
        <FieldLabel htmlFor="reporterContact" text="Contact" optional />
        <input
          ref={reporterContactRef}
          id="reporterContact"
          name="reporterContact"
          type="text"
          value={fields.reporterContact}
          onChange={handleChange}
          placeholder="email or username"
          aria-describedby={fieldErrors.reporterContact ? 'reporterContact-error' : undefined}
          aria-invalid={!!fieldErrors.reporterContact || undefined}
          className={inputClass(!!fieldErrors.reporterContact)}
        />
        {fieldErrors.reporterContact && (
          <FieldError id="reporterContact-error" message={fieldErrors.reporterContact} />
        )}
      </div>

      {/* General API error (unexpected field in error message) */}
      {fieldErrors.general && (
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          {fieldErrors.general}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? 'Submitting…' : 'Submit report'}
      </button>

      <p className="text-center text-xs text-slate-400">
        Fields marked <span className="text-red-400">*</span> are required.
      </p>
    </form>
  );
}
