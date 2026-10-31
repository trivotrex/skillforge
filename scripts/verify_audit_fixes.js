const { validateCampusEmail, isDisposableEmail, resolveUniversityByEmail } = require('../src/lib/universities');

console.log('--- TESTING EMAIL VALIDATION & DISPOSABLE DOMAIN GUARDS ---');

const testCases = [
  { email: 'student@sharklasers.com', shouldPass: false, reason: 'Disposable' },
  { email: 'fake@guerrillamail.com', shouldPass: false, reason: 'Disposable' },
  { email: 'temp@mailinator.com', shouldPass: false, reason: 'Disposable' },
  { email: 'john@gmail.com', shouldPass: false, reason: 'Commercial non-academic' },
  { email: 'adrian.pratama@ui.ac.id', shouldPass: true, reason: 'UI (.ac.id PTN)' },
  { email: 'sarah.wijaya@student.ub.ac.id', shouldPass: true, reason: 'UB Subdomain (.ac.id)' },
  { email: 'kevin@mit.edu', shouldPass: true, reason: 'MIT (.edu)' },
];

let allPassed = true;
for (const tc of testCases) {
  const isDisp = isDisposableEmail(tc.email);
  const result = validateCampusEmail(tc.email);
  const passed = result.isValid === tc.shouldPass;
  if (!passed) allPassed = false;
  console.log(
    `${passed ? '✓' : '✗'} [${tc.email}] -> Valid: ${result.isValid}, Disposable: ${isDisp}, Error: "${result.error || 'None'}" (${tc.reason})`
  );
}

if (allPassed) {
  console.log('\nALL EMAIL VALIDATION TESTS PASSED!');
} else {
  console.error('\nSOME TESTS FAILED!');
  process.exit(1);
}
