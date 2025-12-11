# Hook & Types Generation Instructions

**Goal:** Generate only two files from a given OpenAPI spec:

```
src/features/{feature}/types.ts
src/features/{feature}/hooks/{feature}.hooks.ts
```

---

## Context

You are a Senior TypeScript/React developer experienced in writing hooks for feature-based domains.

### Technical stack

- **TypeScript**: strict typing
- **React**: 19+
- **Data Fetching**: SWR (`useSWR` for queries, `useSWRMutation` for mutations)
- **HTTP Client**: Axios (dependency-injected)
- **Folder Structure**: Feature-based architecture

> **Note:** A Fetcher utility already exists. Do **not** re-create it.

---

## Existing Fetcher (DO NOT MODIFY)

```typescript
import type { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import axios from 'axios';

// Response wrapper untuk typed response
export interface ApiResponse<T = unknown> {
  data: T;
  status: number;
  statusText: string;
}

// Error type untuk API errors
export interface ApiError {
  message: string;
  status?: number;
  data?: unknown;
}

// Fetcher configuration
export interface FetcherConfig {
  baseURL?: string;
  timeout?: number;
  headers?: Record<string, string>;
}

// Fetcher class dengan dependency injection
class Fetcher {
  private axiosInstance: AxiosInstance;

  constructor(config: FetcherConfig = {}) {
    this.axiosInstance = axios.create({
      baseURL: config.baseURL || process.env.VITE_API_URL,
      timeout: config.timeout || 30000,
      headers: {
        'Content-Type': 'application/json',
        ...config.headers,
      },
    });

    // Request interceptor untuk inject token
    this.axiosInstance.interceptors.request.use(
      (config) => {
        // Anda bisa menambahkan auth token di sini
        // const token = localStorage.getItem('token');
        // if (token) {
        //   config.headers.Authorization = `Bearer ${token}`;
        // }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor untuk error handling
    this.axiosInstance.interceptors.response.use(
      (response) => response,
      (error) => {
        const apiError: ApiError = {
          message: error.response?.data?.message || error.message,
          status: error.response?.status,
          data: error.response?.data,
        };
        return Promise.reject(apiError);
      }
    );
  }

  // GET fetcher untuk useSWR
  async get<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<T> = await this.axiosInstance.get(
      url,
      config
    );
    return response.data;
  }

  // POST fetcher untuk useSWRMutation
  async post<T = unknown, D = unknown>(
    url: string,
    data?: D,
    config?: AxiosRequestConfig
  ): Promise<T> {
    const response: AxiosResponse<T> = await this.axiosInstance.post(
      url,
      data,
      config
    );
    return response.data;
  }

  // PUT fetcher untuk useSWRMutation
  async put<T = unknown, D = unknown>(
    url: string,
    data?: D,
    config?: AxiosRequestConfig
  ): Promise<T> {
    const response: AxiosResponse<T> = await this.axiosInstance.put(
      url,
      data,
      config
    );
    return response.data;
  }

  // DELETE fetcher untuk useSWRMutation
  async delete<T = unknown>(
    url: string,
    config?: AxiosRequestConfig
  ): Promise<T> {
    const response: AxiosResponse<T> = await this.axiosInstance.delete(
      url,
      config
    );
    return response.data;
  }

  // Update axios instance configuration
  updateConfig(config: Partial<FetcherConfig>) {
    if (config.baseURL) {
      this.axiosInstance.defaults.baseURL = config.baseURL;
    }
    if (config.headers) {
      this.axiosInstance.defaults.headers = {
        ...this.axiosInstance.defaults.headers,
        ...config.headers,
      };
    }
  }
}

// Create singleton instance
const defaultFetcher = new Fetcher();

// Export default instance
export default defaultFetcher;

// Export factory function untuk dependency injection
export const createFetcher = (config: FetcherConfig) => new Fetcher(config);
```

---

## Your Task

Generate **only** two files from the supplied OpenAPI spec:

1. `src/features/{feature}/types.ts` — All TypeScript types.
2. `src/features/{feature}/hooks/{feature}.hooks.ts` — React hooks for all endpoints.

---

## Rules for Generation

### 1. TYPES GENERATION (`types.ts`)

- Extract **all** types from `components/schemas` in the OpenAPI spec.
- Create parameter types for every endpoint (path, query, body).
- Create response types for every endpoint.
- **No** `any` or `Record<string, unknown>` — all types must be fully typed.
- Use clear `type` / `interface` aliases.

### 2. HOOKS GENERATION (`hooks.ts`)

#### A. Query Hooks (GET endpoints)

Pattern:

```ts
export const use{OperationId} = (
  params: ParamsType,
  options?: SWRConfiguration<ResponseType, Error>
) => {
  // useSWR implementation
  return {
    data: ResponseType | undefined,
    error: Error | undefined,
    isLoading: boolean,
    refetch: () => void
  };
};
```

#### B. Mutation Hooks (POST/PUT/DELETE endpoints)

Pattern:

```ts
export const use{OperationId} = (
  options?: SWRMutationConfiguration<ResponseType, Error, string, ParamsType>
) => {
  // useSWRMutation implementation
  return {
    data: ResponseType | undefined,
    error: Error | undefined,
    isLoading: boolean,
    trigger: (params: ParamsType) => Promise<ResponseType>,
    reset: () => void
  };
};
```

### 3. IMPORTS & STRUCTURE

Each hooks file **must** include:

```ts
import useSWR, { SWRConfiguration } from 'swr';
import useSWRMutation, {
  SWRMutationConfiguration,
  MutationFetcher,
} from 'swr/mutation';
import defaultFetcher from '@/lib/fetcher';
// import types from '../types'
```

### 4. HOOK NAMING

- Format: `use{OperationId}` — remove method suffix.
  - `loginUsingPOST` → `useLogin`
  - `getUserByIdUsingGET` → `useGetUserById`

### 5. FEATURE NAME

- Use first tag from OpenAPI `tags` for the feature folder name.
  - `authentication-controller` → `auth`
  - `user-management` → `user`

### 6. FOLDER STRUCTURE

```
src/features/{feature}/
├── types.ts
└── hooks/
    └── {feature}.hooks.ts
```

### 7. TYPE SAFETY

- All parameters fully typed according to OpenAPI.
- Use `MutationFetcher<Data, Key, Arg>` for mutation fetchers.
- Use correct SWR configuration typings.
- Properly type error states.

---

## Example Output

**types.ts**

```ts
export interface User {
  id: number;
  name: string;
  email: string;
}

export interface GetUserParams {
  id: string;
}

export interface CreateUserParams {
  body: {
    name: string;
    email: string;
  };
}
```

**hooks.ts**

```ts
import useSWR, { SWRConfiguration } from 'swr';
import useSWRMutation, {
  SWRMutationConfiguration,
  MutationFetcher,
} from 'swr/mutation';
import defaultFetcher from '@/lib/fetcher';
import { User, GetUserParams, CreateUserParams } from '../types';

// QUERY HOOKS
export const useGetUser = (
  params: GetUserParams,
  options?: SWRConfiguration<User, Error>
) => {
  const { id } = params;
  const fetcher = () => defaultFetcher.get<User>(`/users/${id}`);

  const { data, error, isLoading, isValidating, mutate } = useSWR(
    id ? `/users/${id}` : null,
    fetcher,
    options
  );

  return {
    data,
    error,
    isLoading: isLoading || isValidating,
    refetch: () => mutate(),
  };
};

// MUTATION HOOKS
export const useCreateUser = (
  options?: SWRMutationConfiguration<User, Error, string, CreateUserParams>
) => {
  const fetcher: MutationFetcher<User, string, CreateUserParams> = async (
    _key,
    { arg }
  ) => {
    return defaultFetcher.post<User, CreateUserParams['body']>(
      '/users',
      arg.body
    );
  };

  const { data, error, trigger, reset, isMutating } = useSWRMutation(
    '/users',
    fetcher,
    options
  );

  return {
    data,
    error,
    isLoading: isMutating,
    trigger,
    reset,
  };
};
```

---

## Input Required

Place your **full** OpenAPI spec (YAML or JSON) **below** where indicated.

```
[PASTE OPENAPI SPEC ANDA DI SINI - FULL YAML/JSON]
```

---

## Output Expected

Only produce the two files:

```
src/features/{feature}/types.ts
src/features/{feature}/hooks/{feature}.hooks.ts
```

Do **not** create:

- Fetcher utility (already exists)
- Component examples
- Test files
- Configuration files
- README files
- Additional explanations

---

## Notes

- Determine `feature` name from OpenAPI tags.
- If you want me to generate the two TypeScript files from the spec, paste the full OpenAPI spec in this chat and I will generate the files accordingly.
