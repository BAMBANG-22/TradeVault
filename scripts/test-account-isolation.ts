import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_SETTINGS, AppSettings } from '../src/types/settings';
import { Trade, TradingAccount, PeriodicReview } from '../src/types/trade';
import {
  PRIMARY_ACCOUNT_ID,
  applyScopedSettingsToAccount,
  filterTradesByAccount,
  loadPeriodicReviews,
  resolveAccountScopedSettings,
  savePeriodicReviews,
  stampAccountIdOnTrade,
} from '../src/utils/journalExtras';
import {
  buildPreservedLifecycleMeta,
  decodeLifecycleMetaFromExecutionNotes,
  encodeLifecycleMetaIntoExecutionNotes,
  resolveTradeLifecycle,
} from '../src/utils/tradeLifecycle';
import {
  decodeTradeNotesWithMeta,
  encodeTradeNotesWithMetaB64,
} from '../src/storage/utf8Base64Url';
import { buildClosedTradeFromMt5Candidate } from '../src/utils/tradeScreenshotScanner';
import { isMissingColumnSchemaError } from '../src/utils/supabaseSync';
import { SUPABASE_SCHEMA_SQL } from '../src/utils/supabaseSchemaSql';
import {
  loadAppNotifications,
  pushAppNotification,
  clearAppNotifications,
} from '../src/utils/appNotifications';
import {
  addAgentMemoryNotes,
  clearAgentMemory,
  loadAgentMemory,
  loadLastSessionDayKey,
  saveLastSessionDayKey,
} from '../src/utils/agentDeskContext';

// Minimal localStorage polyfill for Node execution
const memoryStore = new Map<string, string>();
const localStorageShim = {
  getItem: (key: string) => (memoryStore.has(key) ? memoryStore.get(key)! : null),
  setItem: (key: string, value: string) => {
    memoryStore.set(key, String(value));
  },
  removeItem: (key: string) => {
    memoryStore.delete(key);
  },
  clear: () => memoryStore.clear(),
  key: (idx: number) => Array.from(memoryStore.keys())[idx] ?? null,
  get length() {
    return memoryStore.size;
  },
};
(globalThis as any).localStorage = localStorageShim;
(globalThis as any).window = {
  localStorage: localStorageShim,
  dispatchEvent: () => true,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
};

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  PASS: ${name}`);
}

console.log('=== TRADEVAULT MULTI-ACCOUNT ISOLATION VERIFICATION SUITE ===\n');

const ACC_PRIMARY: TradingAccount = {
  id: PRIMARY_ACCOUNT_ID,
  name: 'Akun Utama',
  accountType: 'LIVE',
  startingBalance: 10000,
  currency: 'USD',
  currencySymbol: '$',
  brokerCommissionPerLot: 6,
  defaultRiskPercent: 1.0,
};

const ACC_PROP: TradingAccount = {
  id: 'ACC-PROP-01',
  name: 'Prop Firm 50K',
  broker: 'FTMO',
  accountType: 'PROP',
  startingBalance: 50000,
  currency: 'EUR',
  currencySymbol: '€',
  brokerCommissionPerLot: 3,
  defaultRiskPercent: 0.5,
};

const baseTrade: Trade = {
  id: 'TRD-ISO-001',
  dateTime: '2026-12-22T10:00',
  instrument: 'XAUUSD',
  position: 'BUY',
  strategy: 'SMC Sweep',
  session: 'London',
  entryPrice: 2650,
  stopLoss: 2645,
  takeProfit: 2665,
  exitPrice: 2665,
  lotSize: 0.1,
  riskAmount: 50,
  riskPercentage: 0.5,
  outcome: 'WIN',
  grossProfit: 150,
  commission: 0.6,
  swap: 0,
  netProfit: 149.4,
  accountId: 'ACC-PROP-01',
  playbookId: 'pb-a-plus',
  mistakeTags: ['A_PLUS_SETUP'],
  emotionTag: 'CALM',
  checklistPassed: true,
  ruleCompliant: true,
  closeExchangeRate: {
    rate: 16200,
    baseCurrency: 'USD',
    quoteCurrency: 'IDR',
    timestamp: '2026-12-22T10:05:00.000Z',
    source: 'cache',
    status: 'CACHED_OFFLINE',
  },
  executionNotes: encodeLifecycleMetaIntoExecutionNotes('Clean entry', {
    status: 'CLOSED',
    orderType: 'Market',
    accountId: 'ACC-PROP-01',
    playbookId: 'pb-a-plus',
    mistakeTags: ['A_PLUS_SETUP'],
    emotionTag: 'CALM',
    checklistPassed: true,
    ruleCompliant: true,
    closeExchangeRate: {
      rate: 16200,
      baseCurrency: 'USD',
      quoteCurrency: 'IDR',
      timestamp: '2026-12-22T10:05:00.000Z',
      source: 'cache',
      status: 'CACHED_OFFLINE',
    },
  }),
};

test('Item 1A — buildPreservedLifecycleMeta keeps accountId & all behavioral metadata on screenshot/eval edit', () => {
  const resolved = resolveTradeLifecycle(baseTrade);
  const nextMeta = buildPreservedLifecycleMeta(
    baseTrade.executionNotes,
    resolved,
    { afterScreenshotUrl: 'https://example.com/after.png' },
    baseTrade
  );
  const reEncoded = encodeLifecycleMetaIntoExecutionNotes(baseTrade.executionNotes, nextMeta);
  const decoded = decodeLifecycleMetaFromExecutionNotes(reEncoded);

  assert.equal(decoded.accountId, 'ACC-PROP-01');
  assert.equal(decoded.playbookId, 'pb-a-plus');
  assert.deepEqual(decoded.mistakeTags, ['A_PLUS_SETUP']);
  assert.equal(decoded.emotionTag, 'CALM');
  assert.equal(decoded.checklistPassed, true);
  assert.equal(decoded.ruleCompliant, true);
  assert.equal(decoded.afterScreenshotUrl, 'https://example.com/after.png');
  assert.equal(decoded.closeExchangeRate?.rate, 16200);
});

test('Item 1B — MetaB64 encodes and decodes accountId & behavioral metadata cleanly', () => {
  const encodedNotes = encodeTradeNotesWithMetaB64({ ...baseTrade, notes: 'Note [test]' });
  const decoded = decodeTradeNotesWithMeta(encodedNotes);

  assert.equal(decoded.cleanNotes, 'Note [test]');
  assert.equal(decoded.meta.accountId, 'ACC-PROP-01');
  assert.equal(decoded.meta.playbookId, 'pb-a-plus');
  assert.deepEqual(decoded.meta.mistakeTags, ['A_PLUS_SETUP']);
  assert.equal(decoded.meta.emotionTag, 'CALM');
  assert.equal(decoded.meta.checklistPassed, true);
  assert.equal(decoded.meta.ruleCompliant, true);
});

test('Item 2A — stampAccountIdOnTrade stamps both top-level and [TV_META] without overwriting explicit accountId unless forced', () => {
  const unstamped: Trade = { ...baseTrade, accountId: undefined, executionNotes: undefined };
  const stamped = stampAccountIdOnTrade(unstamped, 'ACC-PROP-01');
  assert.equal(stamped.accountId, 'ACC-PROP-01');
  assert.equal(decodeLifecycleMetaFromExecutionNotes(stamped.executionNotes).accountId, 'ACC-PROP-01');

  const preserved = stampAccountIdOnTrade(stamped, PRIMARY_ACCOUNT_ID);
  assert.equal(preserved.accountId, 'ACC-PROP-01');

  const reassigned = stampAccountIdOnTrade(stamped, PRIMARY_ACCOUNT_ID, { force: true });
  assert.equal(reassigned.accountId, PRIMARY_ACCOUNT_ID);
  assert.equal(
    decodeLifecycleMetaFromExecutionNotes(reassigned.executionNotes).accountId,
    PRIMARY_ACCOUNT_ID
  );
});

test('Item 2B — buildClosedTradeFromMt5Candidate assigns targetAccountId on both Trade and [TV_META]', () => {
  const mt5Trade = buildClosedTradeFromMt5Candidate(
    {
      tempId: 'cand-1',
      ticketId: '991122',
      instrument: 'XAUUSD',
      position: 'BUY',
      lotSize: 0.05,
      entryPrice: 2650,
      exitPrice: 2660,
      stopLoss: 2645,
      takeProfit: 2660,
      openDateTime: '2026-12-22T09:00',
      closeDateTime: '2026-12-22T09:30',
      commission: -0.35,
      swap: 0,
      netProfit: 49.65,
      closeType: 'TP',
      notes: 'MT5 test',
      session: 'London',
      strategy: 'MT5 Test',
      isDuplicate: false,
      selected: true,
    },
    new Set(),
    { ...DEFAULT_SETTINGS, activeAccountId: 'ALL' },
    'ACC-PROP-01'
  );
  assert.equal(mt5Trade.accountId, 'ACC-PROP-01');
  assert.equal(
    decodeLifecycleMetaFromExecutionNotes(mt5Trade.executionNotes).accountId,
    'ACC-PROP-01'
  );
  assert.equal(filterTradesByAccount([mt5Trade], 'ACC-PROP-01').length, 1);
  assert.equal(filterTradesByAccount([mt5Trade], PRIMARY_ACCOUNT_ID).length, 0);
});

test('Item 3 — resolveAccountScopedSettings & applyScopedSettingsToAccount isolate settings across accounts', () => {
  const root: AppSettings = {
    ...DEFAULT_SETTINGS,
    startingBalance: 10000,
    currency: 'USD',
    currencySymbol: '$',
    brokerCommissionPerLot: 6,
    defaultRiskPercent: 1.0,
    riskCapitalBasis: 'EQUITY',
    accounts: [ACC_PRIMARY, ACC_PROP],
    activeAccountId: 'ACC-PROP-01',
    totalDeposits: 2500,
    totalWithdrawals: 500,
    capitalTransactions: undefined,
  };

  const propScoped = resolveAccountScopedSettings(root, 'ACC-PROP-01');
  assert.equal(propScoped.startingBalance, 50000);
  assert.equal(propScoped.currency, 'EUR');
  assert.equal(propScoped.currencySymbol, '€');
  assert.equal(propScoped.brokerCommissionPerLot, 3);
  assert.equal(propScoped.defaultRiskPercent, 0.5);
  assert.equal(propScoped.totalDeposits, 0); // Does NOT leak root deposits into sub-account!
  assert.equal(propScoped.totalWithdrawals, 0);

  const afterPropEdit = applyScopedSettingsToAccount(
    root,
    {
      startingBalance: 55000,
      brokerCommissionPerLot: 4,
      defaultRiskPercent: 0.75,
      riskCapitalBasis: 'BALANCE',
      totalDeposits: 1200,
      totalWithdrawals: 200,
      preTradeChecklist: [{ id: 'c1', labelId: 'Khusus Prop', labelEn: 'Prop Only', enabled: true }],
    },
    'ACC-PROP-01'
  );

  // Root & primary account remain completely untouched
  assert.equal(afterPropEdit.startingBalance, 10000);
  assert.equal(afterPropEdit.brokerCommissionPerLot, 6);
  assert.equal(afterPropEdit.defaultRiskPercent, 1.0);
  assert.equal(afterPropEdit.riskCapitalBasis, 'EQUITY');
  assert.equal(afterPropEdit.totalDeposits, 2500);
  assert.equal(afterPropEdit.totalWithdrawals, 500);

  const primaryAfter = resolveAccountScopedSettings(afterPropEdit, PRIMARY_ACCOUNT_ID);
  assert.equal(primaryAfter.startingBalance, 10000);
  assert.equal(primaryAfter.brokerCommissionPerLot, 6);
  assert.equal(primaryAfter.totalDeposits, 2500);

  const propAfter = resolveAccountScopedSettings(afterPropEdit, 'ACC-PROP-01');
  assert.equal(propAfter.startingBalance, 55000);
  assert.equal(propAfter.brokerCommissionPerLot, 4);
  assert.equal(propAfter.defaultRiskPercent, 0.75);
  assert.equal(propAfter.riskCapitalBasis, 'BALANCE');
  assert.equal(propAfter.totalDeposits, 1200);
  assert.equal(propAfter.totalWithdrawals, 200);
  assert.equal(propAfter.preTradeChecklist?.length, 1);
  assert.equal(propAfter.preTradeChecklist?.[0].id, 'c1');
});

test('Item 4A — Periodic reviews isolated per userId and accountId', () => {
  localStorageShim.clear();
  const sample = (id: string, accountId: string, note: string): PeriodicReview => ({
    id,
    periodType: 'WEEKLY',
    periodKey: '2026-W52',
    periodLabel: '2026-W52',
    accountId,
    whatWorked: note,
    recurringMistakes: '',
    nextPeriodFocus: '',
    rating: 4,
    snapshotStats: {
      totalTrades: 2,
      winRate: 50,
      netProfit: 100,
      profitFactor: 1.5,
      avgR: 0.5,
    },
    updatedAt: '2026-12-22T10:00:00.000Z',
  });

  savePeriodicReviews([sample('p1', PRIMARY_ACCOUNT_ID, 'Primary review')], 'user-a', PRIMARY_ACCOUNT_ID);
  savePeriodicReviews([sample('p2', 'ACC-PROP-01', 'Prop review')], 'user-a', 'ACC-PROP-01');
  savePeriodicReviews([sample('p3', PRIMARY_ACCOUNT_ID, 'User B review')], 'user-b', PRIMARY_ACCOUNT_ID);

  assert.equal(loadPeriodicReviews('user-a', PRIMARY_ACCOUNT_ID)[0]?.whatWorked, 'Primary review');
  assert.equal(loadPeriodicReviews('user-a', 'ACC-PROP-01')[0]?.whatWorked, 'Prop review');
  assert.equal(loadPeriodicReviews('user-b', PRIMARY_ACCOUNT_ID)[0]?.whatWorked, 'User B review');
});

test('Item 4B — App notifications & Agent Desk memory/session day isolated per scopeKey', () => {
  localStorageShim.clear();
  pushAppNotification(
    {
      category: 'trade',
      title: 'Trade A',
      summary: 'Primary',
      meta: 'Test',
      tone: 'positive',
    },
    'user-a__ACC-PRIMARY'
  );
  pushAppNotification(
    {
      category: 'trade',
      title: 'Trade B',
      summary: 'Prop',
      meta: 'Test',
      tone: 'info',
    },
    'user-a__ACC-PROP-01'
  );
  assert.equal(loadAppNotifications('user-a__ACC-PRIMARY').length, 1);
  assert.equal(loadAppNotifications('user-a__ACC-PRIMARY')[0].title, 'Trade A');
  assert.equal(loadAppNotifications('user-a__ACC-PROP-01')[0].title, 'Trade B');
  clearAppNotifications('user-a__ACC-PRIMARY');
  assert.equal(loadAppNotifications('user-a__ACC-PRIMARY').length, 0);
  assert.equal(loadAppNotifications('user-a__ACC-PROP-01').length, 1);

  addAgentMemoryNotes([{ text: 'Preferensi Akun Utama saja', category: 'preference' }], 'user-a__ACC-PRIMARY');
  saveLastSessionDayKey('2026-12-22', 'user-a__ACC-PRIMARY');
  assert.equal(loadAgentMemory('user-a__ACC-PRIMARY').length, 1);
  assert.equal(loadAgentMemory('user-a__ACC-PROP-01').length, 0);
  assert.equal(loadLastSessionDayKey('user-a__ACC-PRIMARY'), '2026-12-22');
  assert.equal(loadLastSessionDayKey('user-a__ACC-PROP-01'), null);
  clearAgentMemory('user-a__ACC-PRIMARY');
  assert.equal(loadAgentMemory('user-a__ACC-PRIMARY').length, 0);
});

test('Item 5 — Supabase SQL schema files stay synced, include idempotent ALTER TABLE migration, and detect missing-column errors', () => {
  const sqlFile = fs.readFileSync(path.resolve(process.cwd(), 'src/utils/supabaseSchema.sql'), 'utf8');
  for (const col of [
    'xauusd_pip_size',
    'risk_capital_basis',
    'accounts',
    'active_account_id',
    'capital_transactions',
    'total_deposits',
    'total_withdrawals',
    'pre_trade_checklist',
    'playbooks',
  ]) {
    assert.ok(
      sqlFile.includes(`ALTER TABLE public.user_settings ADD COLUMN IF NOT EXISTS ${col}`),
      `supabaseSchema.sql missing ALTER TABLE for ${col}`
    );
    assert.ok(
      SUPABASE_SCHEMA_SQL.includes(`ALTER TABLE public.user_settings ADD COLUMN IF NOT EXISTS ${col}`),
      `supabaseSchemaSql.ts missing ALTER TABLE for ${col}`
    );
  }
  assert.equal(sqlFile.trim(), SUPABASE_SCHEMA_SQL.trim());
  assert.equal(isMissingColumnSchemaError({ code: '42703', message: 'column "accounts" does not exist' }), true);
  assert.equal(isMissingColumnSchemaError({ code: 'PGRST204', message: "Could not find the 'accounts' column" }), true);
  assert.equal(isMissingColumnSchemaError({ code: '42501', message: 'row-level security policy' }), false);
});

console.log(`\nALL ${passed} MULTI-ACCOUNT ISOLATION TESTS PASSED!`);
