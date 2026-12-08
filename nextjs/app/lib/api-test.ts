// API Test Utility
// This file provides utilities to test API connectivity and responses

import { API_CONFIG, validateApiConfig } from './config';

interface ApiTestResult {
  success: boolean;
  message: string;
  data?: any;
  error?: string;
  timestamp: string;
}

/**
 * Test API configuration validity
 */
export function testApiConfig(): ApiTestResult {
  const validation = validateApiConfig();

  return {
    success: validation.isValid,
    message: validation.isValid
      ? 'API configuration is valid'
      : 'API configuration has errors',
    data: validation.isValid
      ? {
          baseUrl: API_CONFIG.BASE_URL,
          hasApiKey: !!process.env.PUBLIC_API_KEY,
        }
      : undefined,
    error: validation.isValid ? undefined : validation.errors.join(', '),
    timestamp: new Date().toISOString(),
  };
}

/**
 * Test API connectivity
 */
export async function testApiConnectivity(): Promise<ApiTestResult> {
  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}/villas?per_page=1`, {
      method: 'GET',
      headers: {
        'X-Public-Api-Key': process.env.PUBLIC_API_KEY || '',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(API_CONFIG.DEFAULT_TIMEOUT),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();

    return {
      success: true,
      message: 'API connectivity test successful',
      data: {
        status: response.status,
        responseTime: response.headers.get('x-response-time'),
        totalVillas: data.meta?.total || 0,
      },
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    return {
      success: false,
      message: 'API connectivity test failed',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
    };
  }
}

/**
 * Test manual bookings endpoint
 */
export async function testBookingsEndpoint(): Promise<ApiTestResult> {
  try {
    const response = await fetch(
      `${API_CONFIG.BASE_URL}/manual-bookings?per_page=1`,
      {
        method: 'GET',
        headers: {
          'X-Public-Api-Key': process.env.PUBLIC_API_KEY || '',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(API_CONFIG.DEFAULT_TIMEOUT),
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();

    return {
      success: true,
      message: 'Manual bookings endpoint test successful',
      data: {
        status: response.status,
        totalBookings: data.meta?.total || 0,
      },
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    return {
      success: false,
      message: 'Manual bookings endpoint test failed',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
    };
  }
}

/**
 * Run comprehensive API tests
 */
export async function runComprehensiveApiTests(): Promise<{
  config: ApiTestResult;
  connectivity: ApiTestResult;
  bookings: ApiTestResult;
  overall: {
    success: boolean;
    passedTests: number;
    totalTests: number;
    summary: string;
  };
}> {
  console.log('🧪 Running comprehensive API tests...');

  const configTest = testApiConfig();
  console.log('✅ Config test:', configTest.success ? 'PASSED' : 'FAILED');

  const connectivityTest = await testApiConnectivity();
  console.log(
    '✅ Connectivity test:',
    connectivityTest.success ? 'PASSED' : 'FAILED'
  );

  const bookingsTest = await testBookingsEndpoint();
  console.log('✅ Bookings test:', bookingsTest.success ? 'PASSED' : 'FAILED');

  const passedTests = [configTest, connectivityTest, bookingsTest].filter(
    (t) => t.success
  ).length;
  const totalTests = 3;

  const overall = {
    success: passedTests === totalTests,
    passedTests,
    totalTests,
    summary: `${passedTests}/${totalTests} tests passed`,
  };

  console.log('🎯 Overall result:', overall.summary);

  return {
    config: configTest,
    connectivity: connectivityTest,
    bookings: bookingsTest,
    overall,
  };
}

/**
 * Log API test results in a formatted way
 */
export function logApiTestResults(results: any) {
  console.group('🧪 API Test Results');

  console.group('⚙️ Configuration Test');
  console.log('Status:', results.config.success ? '✅ PASSED' : '❌ FAILED');
  console.log('Message:', results.config.message);
  if (results.config.error) console.error('Error:', results.config.error);
  console.groupEnd();

  console.group('🌐 Connectivity Test');
  console.log(
    'Status:',
    results.connectivity.success ? '✅ PASSED' : '❌ FAILED'
  );
  console.log('Message:', results.connectivity.message);
  if (results.connectivity.data)
    console.log('Data:', results.connectivity.data);
  if (results.connectivity.error)
    console.error('Error:', results.connectivity.error);
  console.groupEnd();

  console.group('📅 Bookings Test');
  console.log('Status:', results.bookings.success ? '✅ PASSED' : '❌ FAILED');
  console.log('Message:', results.bookings.message);
  if (results.bookings.data) console.log('Data:', results.bookings.data);
  if (results.bookings.error) console.error('Error:', results.bookings.error);
  console.groupEnd();

  console.group('📊 Overall Summary');
  console.log(
    'Success:',
    results.overall.success ? '✅ ALL PASSED' : '⚠️ SOME FAILED'
  );
  console.log('Tests:', results.overall.summary);
  console.groupEnd();

  console.groupEnd();
}

/**
 * Quick API health check
 */
export async function quickHealthCheck(): Promise<boolean> {
  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}/villas?per_page=1`, {
      method: 'HEAD', // Use HEAD for quick check
      headers: {
        'X-Public-Api-Key': process.env.PUBLIC_API_KEY || '',
      },
      signal: AbortSignal.timeout(5000), // 5 second timeout
    });

    return response.ok;
  } catch {
    return false;
  }
}

// Auto-run tests in development - DISABLED to reduce API calls
// Uncomment if you need to run API tests automatically
// if (process.env.NODE_ENV === 'development' && typeof window !== 'undefined') {
//   // Only run in browser environment
//   setTimeout(async () => {
//     const results = await runComprehensiveApiTests();
//     logApiTestResults(results);
//   }, 1000);
// }
