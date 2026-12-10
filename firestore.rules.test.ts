// Security rules verification test suite for BITE LAB
// Verifies the Dirty Dozen attack payloads against DRAFT_firestore.rules / firestore.rules

export const DIRTY_DOZEN_CASES = [
  { name: 'Unverified Admin Email Spoof', path: 'products/p1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'Self-Admin Escalation', path: 'admins/user123', operation: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'Shadow Field Injection on Order', path: 'orders/o1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'Order Identity Spoofing', path: 'orders/o1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'Order Status Shortcutting', path: 'orders/o1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'Post-Completion Order Tampering', path: 'orders/o1', operation: 'update', expected: 'PERMISSION_DENIED' },
  { name: 'PII Scraping List Query on Orders', path: 'orders', operation: 'list', expected: 'PERMISSION_DENIED' },
  { name: 'Cross-User Customer Profile Read', path: 'customers/other_uid', operation: 'get', expected: 'PERMISSION_DENIED' },
  { name: 'ID Poisoning on Product', path: 'products/bad*id', operation: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'Oversized Items Array on Order', path: 'orders/o1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'Timestamp Forgery on Order', path: 'orders/o1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'Unmoderated Review Auto-Publish', path: 'reviews/r1', operation: 'create', expected: 'PERMISSION_DENIED' },
];
