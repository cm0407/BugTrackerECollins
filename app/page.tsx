import BugReportForm from '@/components/BugReportForm';

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-16">
      <div className="mx-auto max-w-xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Report a Bug</h1>
          <p className="mt-2 text-slate-500">
            Found an issue with the API? Fill out the form and we&apos;ll look into it.
          </p>
        </div>
        <BugReportForm />
        <p className="mt-6 text-center text-xs text-slate-400">
          TCSS 460 Group 2 &mdash; Movie &amp; TV Review API
        </p>
      </div>
    </main>
  );
}
