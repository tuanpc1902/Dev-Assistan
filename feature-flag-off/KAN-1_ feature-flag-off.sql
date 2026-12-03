-- KAN-1
CALL up_dba_insertOrUpdateFeatureFlag(
  'FEATURE_FLAG',
  'ff.partner.user-login-history-date-range-filter.enabled',
  'OFF',
  'Disables the date range filter for admin user login history.',
  'DEV-ENV,QAT-ENV,STG-ENV',
  'KAN-1'
);
