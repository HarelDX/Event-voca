import type { Permission } from '@ev/core';
import { type DB, tx } from './db.ts';
import { hashPin } from './security.ts';
import { setSetting } from './repo.ts';

export const ALL_PERMISSIONS: Permission[] = [
  'devices.manage',
  'pos.sell',
  'pos.discount',
  'pos.void',
  'payments.charge',
  'payments.refund',
  'orders.create',
  'kitchen.bump',
  'guests.checkin',
  'cleaning.tasks',
  'print.reprint',
  'reports.view',
];

/** Idempotent dev/demo seed: one branch, 16 halls, standard departments, owner + sample staff. */
export function seed(db: DB, opts: { ownerPin?: string } = {}) {
  if (db.prepare('SELECT 1 FROM branches LIMIT 1').get()) return;
  tx(db, () => {
    db.prepare('INSERT INTO branches (id, name) VALUES (?, ?)').run('br_main', 'סניף ראשי');
    const deps: [string, string][] = [
      ['dep_kitchen', 'מטבח'],
      ['dep_bar', 'בר'],
      ['dep_service', 'שירות'],
      ['dep_cashier', 'קופה'],
      ['dep_hostess', 'קבלת אורחים'],
      ['dep_cleaning', 'ניקיון ותפעול'],
      ['dep_management', 'הנהלה'],
    ];
    for (const [id, name] of deps) db.prepare('INSERT INTO departments (id, branch_id, name) VALUES (?, ?, ?)').run(id, 'br_main', name);
    for (let i = 1; i <= 16; i++) {
      db.prepare('INSERT INTO rooms (id, branch_id, name) VALUES (?, ?, ?)').run(`room_${String(i).padStart(2, '0')}`, 'br_main', `אולם ${i}`);
    }
    const staff: [string, string, string, Permission[]][] = [
      ['emp_owner', 'בעלים', opts.ownerPin ?? process.env.OWNER_PIN ?? '1234', ALL_PERMISSIONS],
      ['emp_cashier', 'קופאית לדוגמה', '1111', ['pos.sell', 'payments.charge', 'print.reprint', 'orders.create']],
      ['emp_waiter', 'מלצר לדוגמה', '2222', ['orders.create']],
      ['emp_chef', 'שף לדוגמה', '3333', ['kitchen.bump', 'print.reprint']],
      ['emp_hostess', 'מארחת לדוגמה', '4444', ['guests.checkin']],
      ['emp_cleaner', 'צוות ניקיון לדוגמה', '5555', ['cleaning.tasks']],
    ];
    for (const [id, name, pin, perms] of staff) {
      db.prepare('INSERT INTO employees (id, name, branch_id, roles, permissions, pin_hash) VALUES (?, ?, ?, ?, ?, ?)').run(
        id,
        name,
        'br_main',
        '[]',
        JSON.stringify(perms),
        hashPin(pin),
      );
    }
    setSetting(db, 'minAppVersion', '0.1.0');
  });
}
