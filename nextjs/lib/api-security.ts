/**
 * Placeholder untuk backward compatibility
 * File ini hanya untuk mencegah import errors
 */
import { NextRequest } from 'next/server';

export function validateApiRequest(request?: NextRequest) {
  return null;
}

export function getCorsHeaders(request: NextRequest) {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
  };
}
