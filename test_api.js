#!/usr/bin/env node

/**
 * Authentication API Test Suite
 * Node.js version - No Postman needed!
 * 
 * Usage:
 *   node test_api.js
 *   node test_api.js your.email@example.com
 */

const https = require('http');
const readline = require('readline');

// Configuration
const API_URL = 'http://localhost:3000';
const DEFAULT_EMAIL = 'test@example.com';
const DEFAULT_PASSWORD = 'password123';

// ANSI colors
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

// Helper functions
function print(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function printHeader(message) {
  console.log();
  print('='.repeat(70), 'blue');
  print(message, 'blue');
  print('='.repeat(70), 'blue');
  console.log();
}

function printSuccess(message) {
  print(`✓ ${message}`, 'green');
}

function printError(message) {
  print(`✗ ${message}`, 'red');
}

function printInfo(message) {
  print(`ℹ ${message}`, 'yellow');
}

// HTTP request helper
function makeRequest(method, path, data = null, cookies = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(API_URL + path);
    const options = {
      hostname: url.hostname,
      port: url.port || 3000,
      path: url.pathname,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    if (cookies) {
      options.headers['Cookie'] = cookies;
    }

    if (data) {
      const postData = JSON.stringify(data);
      options.headers['Content-Length'] = Buffer.byteLength(postData);
    }

    const req = https.request(options, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });

      res.on('end', () => {
        try {
          const parsed = JSON.parse(responseData);
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: parsed
          });
        } catch (e) {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: responseData
          });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

// Readline interface for user input
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(`${colors.cyan}${question}${colors.reset}`, (answer) => {
      resolve(answer);
    });
  });
}

// Test functions
async function testTask1Login(email, password) {
  printHeader('TASK 1: Testing Login Endpoint');
  
  printInfo(`Email: ${email}`);
  printInfo(`Password: ${password}`);
  console.log();

  try {
    const response = await makeRequest('POST', '/auth/login', {
      email,
      password
    });

    console.log('Response:');
    console.log(JSON.stringify(response.body, null, 2));
    console.log();

    if (response.body.loginSessionId) {
      printSuccess('Login successful!');
      printSuccess(`Login Session ID: ${response.body.loginSessionId}`);
      console.log();
      printInfo(`Check your server console for the OTP!`);
      printInfo(`Look for: [OTP] Session ${response.body.loginSessionId} generated: XXXXXX`);
      return response.body.loginSessionId;
    } else {
      printError('Failed to get loginSessionId');
      return null;
    }
  } catch (error) {
    printError(`Request failed: ${error.message}`);
    return null;
  }
}

async function testTask2VerifyOTP(loginSessionId, otp) {
  printHeader('TASK 2: Testing OTP Verification');

  try {
    const response = await makeRequest('POST', '/auth/verify-otp', {
      loginSessionId,
      otp
    });

    console.log('Response:');
    console.log(JSON.stringify(response.body, null, 2));
    console.log();

    // Extract cookie from response headers
    const setCookie = response.headers['set-cookie'];
    let sessionToken = null;

    if (setCookie) {
      const cookieArray = Array.isArray(setCookie) ? setCookie : [setCookie];
      const sessionCookie = cookieArray.find(c => c.includes('session_token'));
      
      if (sessionCookie) {
        const match = sessionCookie.match(/session_token=([^;]+)/);
        if (match) {
          sessionToken = match[1];
          printSuccess('OTP verified successfully!');
          printSuccess(`Session token: ${sessionToken}`);
          return sessionToken;
        }
      }
    }

    printError('Session cookie not found in response');
    return null;
  } catch (error) {
    printError(`Request failed: ${error.message}`);
    return null;
  }
}

async function testTask3GetToken(sessionToken) {
  printHeader('TASK 3: Testing Token Generation');

  try {
    const response = await makeRequest(
      'POST',
      '/auth/token',
      null,
      `session_token=${sessionToken}`
    );

    console.log('Response:');
    console.log(JSON.stringify(response.body, null, 2));
    console.log();

    if (response.body.access_token) {
      printSuccess('JWT token generated successfully!');
      printInfo(`Token (first 50 chars): ${response.body.access_token.substring(0, 50)}...`);
      return response.body.access_token;
    } else {
      printError('Failed to get access token');
      return null;
    }
  } catch (error) {
    printError(`Request failed: ${error.message}`);
    return null;
  }
}

async function testTask4ProtectedRoute(accessToken) {
  printHeader('TASK 4: Testing Protected Route Access');

  try {
    const url = new URL(API_URL + '/protected');
    const options = {
      hostname: url.hostname,
      port: url.port || 3000,
      path: url.pathname,
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`
      }
    };

    const response = await new Promise((resolve, reject) => {
      const req = https.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          try {
            resolve({
              statusCode: res.statusCode,
              body: JSON.parse(data)
            });
          } catch (e) {
            resolve({ statusCode: res.statusCode, body: data });
          }
        });
      });
      req.on('error', reject);
      req.end();
    });

    console.log('Response:');
    console.log(JSON.stringify(response.body, null, 2));
    console.log();

    if (response.body.success_flag) {
      printSuccess('Protected route accessed successfully!');
      printSuccess(`Success Flag: ${response.body.success_flag}`);
      
      // Decode the flag
      const flagData = response.body.success_flag.replace('FLAG-', '');
      const decoded = Buffer.from(flagData, 'base64').toString('utf8');
      printInfo(`Decoded flag: ${decoded}`);
      
      return true;
    } else {
      printError('Failed to access protected route');
      return false;
    }
  } catch (error) {
    printError(`Request failed: ${error.message}`);
    return false;
  }
}

// Main test runner
async function runTests() {
  printHeader('Authentication API - Complete Test Suite');
  
  const email = process.argv[2] || DEFAULT_EMAIL;
  
  console.log('Configuration:');
  console.log(`  API URL: ${API_URL}`);
  console.log(`  Email: ${email}`);
  console.log(`  Password: ${DEFAULT_PASSWORD}`);
  console.log();

  // Check if server is running
  try {
    await makeRequest('GET', '/');
    printSuccess('Server is running');
  } catch (error) {
    printError('Server is not running!');
    printInfo('Please start the server with: npm start');
    process.exit(1);
  }

  // Task 1: Login
  const loginSessionId = await testTask1Login(email, DEFAULT_PASSWORD);
  if (!loginSessionId) {
    printError('Task 1 failed. Exiting.');
    process.exit(1);
  }

  console.log();
  const otp = await askQuestion('Enter the OTP from server console: ');
  
  if (!otp) {
    printError('OTP is required');
    process.exit(1);
  }

  // Task 2: Verify OTP
  const sessionToken = await testTask2VerifyOTP(loginSessionId, otp.trim());
  if (!sessionToken) {
    printError('Task 2 failed. Exiting.');
    process.exit(1);
  }

  console.log();
  await askQuestion('Press Enter to continue to Task 3...');

  // Task 3: Get Token
  const accessToken = await testTask3GetToken(sessionToken);
  if (!accessToken) {
    printError('Task 3 failed. Exiting.');
    process.exit(1);
  }

  console.log();
  await askQuestion('Press Enter to continue to Task 4...');

  // Task 4: Protected Route
  const success = await testTask4ProtectedRoute(accessToken);

  // Summary
  printHeader('TEST SUMMARY');
  
  if (success) {
    printSuccess('All tests passed! ✓');
    console.log();
    print('🎉 SUCCESS FLAG OBTAINED! Check the output above. 🎉', 'green');
  } else {
    printError('Some tests failed. Please check the output above.');
  }

  console.log();
  rl.close();
}

// Run tests
runTests().catch((error) => {
  printError(`Unexpected error: ${error.message}`);
  console.error(error);
  process.exit(1);
});