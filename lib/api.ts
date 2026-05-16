export interface IssueCreateRequest {
  title: string;
  description: string;
  reproductionSteps?: string;
  reporterContact?: string;
}

interface IssueCreatedResponse {
  id: number;
  status: string;
  createdAt: string;
}

export type SubmitResult =
  | { type: 'success'; id: number }
  | { type: 'validation'; error: string }
  | { type: 'server' }
  | { type: 'network' };

export async function submitIssue(body: IssueCreateRequest): Promise<SubmitResult> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? '';
  try {
    const res = await fetch(`${baseUrl}/v1/issues`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (res.status === 201) {
      const data: IssueCreatedResponse = await res.json();
      return { type: 'success', id: data.id };
    }

    if (res.status === 400) {
      const data: { error: string } = await res.json();
      return { type: 'validation', error: data.error };
    }

    return { type: 'server' };
  } catch {
    return { type: 'network' };
  }
}
