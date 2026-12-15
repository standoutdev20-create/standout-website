import { NextResponse } from 'next/server'
import { CrmError } from './leads'

export const json = (data, status = 200) => NextResponse.json(data, { status })

/** Wraps a route handler so validation errors become clean JSON responses. */
export function handle(fn) {
  return async (request, context) => {
    try {
      const params = context?.params ? await context.params : {}
      return await fn(request, params)
    } catch (error) {
      if (error instanceof CrmError) return json({ error: error.message }, error.status)
      console.error(`CRM ${request.method} ${new URL(request.url).pathname} failed:`, error)
      return json({ error: 'Something went wrong. Please try again.' }, 500)
    }
  }
}

export async function readBody(request) {
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') throw new CrmError('Invalid request body.')
  return body
}

export const query = (request) => Object.fromEntries(new URL(request.url).searchParams)
