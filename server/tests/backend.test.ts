import { db } from '../src/database/db';
import { generateSalt, hashPasswordWithSalt, verifyPassword } from '../src/utils/crypto';
import { signJwt, verifyJwt } from '../src/utils/jwt';
import { ClosingProtectionService } from '../src/services/closingProtectionService';

async function runBackendTests() {
  console.log('====================================================');
  console.log('  RUNNING CENTRAL BACKEND SUITE OF TESTS (PHASE 2)');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`  ✓ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${testName}`);
      failed++;
    }
  }

  // 1. Database connection & Default Seed
  console.log('1. Database Connection & Seed Validation');
  const adminUser = db.getUserByUsername('admin');
  assert(adminUser !== undefined && adminUser.role === 'ADMIN', 'Default Admin Seed User exists with ADMIN role');
  assert(db.settings.has('company_profile'), 'Default Company Profile Setting exists');
  assert(db.settings.has('financial_closing'), 'Default Financial Closing Setting exists');

  // 2. User Creation & Duplicate Constraint Check
  console.log('\n2. User Management & Constraints');
  try {
    const salt = generateSalt();
    const hash = hashPasswordWithSalt('acc123', salt);
    const accountant = db.createUser({
      username: 'accountant1',
      password_hash: hash,
      salt,
      role: 'ACCOUNTANT',
      active: true,
    });
    assert(accountant.id > 0 && accountant.username === 'accountant1', 'Create Accountant User');
  } catch (e: any) {
    assert(false, `Create Accountant User failed: ${e.message}`);
  }

  let duplicateError = false;
  try {
    const salt = generateSalt();
    db.createUser({
      username: 'accountant1',
      password_hash: hashPasswordWithSalt('pass', salt),
      salt,
      role: 'ACCOUNTANT',
      active: true,
    });
  } catch (e) {
    duplicateError = true;
  }
  assert(duplicateError, 'Duplicate Username constraint properly rejected');

  // 3. Password Verification
  console.log('\n3. Password Hashing & Verification');
  const userAcc = db.getUserByUsername('accountant1');
  if (userAcc) {
    const valid = verifyPassword('acc123', userAcc.salt, userAcc.password_hash);
    const invalid = verifyPassword('wrongpass', userAcc.salt, userAcc.password_hash);
    assert(valid === true, 'Correct password verifies successfully');
    assert(invalid === false, 'Wrong password fails verification');
  } else {
    assert(false, 'Accountant user not found');
  }

  // 4. JWT Sign & Verification
  console.log('\n4. JWT Authentication Engine');
  const token = signJwt({ id: 1, username: 'admin', role: 'ADMIN' });
  const payload = verifyJwt(token);
  assert(payload !== null && payload.username === 'admin' && payload.role === 'ADMIN', 'JWT Signed and Verified successfully');

  const invalidTokenPayload = verifyJwt('invalid.jwt.token');
  assert(invalidTokenPayload === null, 'Invalid JWT Token rejected');

  // 5. Entities CRUD & Foreign Key Checks
  console.log('\n5. Domain Models CRUD & Relational Constraints');
  const city = db.createCityAuthority({ name: 'جهاز مدينة القاهرة الجديدة' });
  assert(city.id > 0, 'Create City Authority');

  const area = db.createArea({ city_authority_id: city.id, name: 'التجمع الخامس' });
  assert(area.id > 0 && area.city_authority_id === city.id, 'Create Area linked to City Authority');

  let invalidFkError = false;
  try {
    db.createArea({ city_authority_id: 99999, name: 'منطقة غير صالحة' });
  } catch (e) {
    invalidFkError = true;
  }
  assert(invalidFkError, 'Invalid Foreign Key for Area properly rejected');

  const parcel = db.createLandParcel({ area_id: area.id, city_authority_id: city.id, parcel_number: 'P-101' });
  assert(parcel.id > 0, 'Create Land Parcel');

  const client = db.createClient({ name: 'شركة العمران الحديثة', phone: '01000000000' });
  assert(client.id > 0, 'Create Client');

  const jobFile = db.createJobFile({
    file_number: 'JOB-2026-001',
    city_authority_id: city.id,
    area_id: area.id,
    land_parcel_id: parcel.id,
    client_id: client.id,
    status: 'OPEN',
  });
  assert(jobFile.id > 0, 'Create Job File');

  let dupJobFile = false;
  try {
    db.createJobFile({ file_number: 'JOB-2026-001' });
  } catch (e) {
    dupJobFile = true;
  }
  assert(dupJobFile, 'Duplicate Job File Number constraint properly rejected');

  const employee = db.createEmployee({ name: 'أحمد محمود', job_title: 'مهندس مساحة' });
  assert(employee.id > 0, 'Create Employee');

  const catIncome = db.createCategory({ name: 'رسوم معاينة', type: 'INCOME' });
  const catExpense = db.createCategory({ name: 'مصاريف انتقال', type: 'EXPENSE' });
  assert(catIncome.id > 0 && catExpense.id > 0, 'Create Categories');

  // 6. Transaction Safety & Rollback Test
  console.log('\n6. PostgreSQL Transaction Safety (Atomic Operations)');
  const initialIncomesCount = db.incomes.size;
  try {
    db.beginTransaction();
    db.createIncome({
      date: '2026-08-10',
      amount: 1000,
      vat_rate: 0.14,
      vat_amount: 140,
      net_amount: 1140,
      category_id: catIncome.id,
    });
    // Trigger intentional error to force rollback
    throw new Error('Simulated transaction failure');
  } catch (e) {
    db.rollbackTransaction();
  }
  assert(db.incomes.size === initialIncomesCount, 'Transaction Rollback successfully restored exact database state');

  // 7. Successful Transaction
  try {
    db.beginTransaction();
    const incomeRec = db.createIncome({
      date: '2026-08-10',
      amount: 5000,
      vat_rate: 0.14,
      vat_amount: 700,
      net_amount: 5700,
      category_id: catIncome.id,
      job_file_id: jobFile.id,
      statement: 'سداد دفعة معاينة أولى',
    });
    db.commitTransaction();
    assert(incomeRec.id > 0 && db.incomes.size === initialIncomesCount + 1, 'Transaction Commit successfully persisted financial record');
  } catch (e: any) {
    assert(false, `Commit Transaction failed: ${e.message}`);
  }

  // 8. Financial Closing Protection
  console.log('\n7. Financial Closing Protection Engine');
  db.settings.set('financial_closing', {
    key: 'financial_closing',
    value: {
      lastClosedDate: '2026-07-31',
      closings: [{ startDate: '2026-01-01', endDate: '2026-07-31' }],
    },
    updated_at: new Date().toISOString(),
  });

  const isClosedPast = ClosingProtectionService.isDateClosed('2026-07-15');
  const isClosedFuture = ClosingProtectionService.isDateClosed('2026-08-10');
  assert(isClosedPast === true, 'Past date in closed period identified as CLOSED');
  assert(isClosedFuture === false, 'Current open date identified as OPEN');

  let closedBlockError = false;
  try {
    ClosingProtectionService.assertNotClosed('2026-06-01');
  } catch (e) {
    closedBlockError = true;
  }
  assert(closedBlockError, 'Financial Closing Guard blocks transactions in closed periods');

  // 9. Audit Logging
  console.log('\n8. Central Audit Logging');
  const auditRec = db.createAuditLog({
    user_id: adminUser?.id,
    username: adminUser?.username,
    action: 'TEST_ACTION',
    entity: 'test_entity',
    details: { result: 'PASSED' },
  });
  assert(auditRec.id > 0 && db.auditLogs.has(auditRec.id), 'Audit log entry created and indexed centrally');

  console.log('\n====================================================');
  console.log(`  TEST RESULTS SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('====================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runBackendTests();
