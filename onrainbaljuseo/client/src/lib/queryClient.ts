import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
  options?: RequestInit,
): Promise<Response> {
  const defaultHeaders: Record<string, string> = {};
  
  if (data && !(data instanceof FormData)) {
    defaultHeaders["Content-Type"] = "application/json";
  }
  
  const fetchOptions: RequestInit = {
    method,
    headers: {
      ...defaultHeaders,
      ...(options?.headers as Record<string, string> || {})
    },
    body: data instanceof FormData ? data : data ? JSON.stringify(data) : undefined,
    credentials: "include",
    ...options
  };
  
  // headers는 이미 병합했으므로 별도로 지정하지 않도록 headers 속성 제거
  if (options?.headers) {
    delete fetchOptions.headers;
    fetchOptions.headers = {
      ...defaultHeaders,
      ...(options.headers as Record<string, string>)
    };
  }
  
  const res = await fetch(url, fetchOptions);

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await fetch(queryKey[0] as string, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
