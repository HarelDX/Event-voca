# הנחיות עבודה לסשנים של פיצ'רים

קראו קודם: `docs/architecture.md`, `docs/hardware-standard.md`, `docs/features.md`.

## מבנה
- `packages/core` – טיפוסים ולוגיקה טהורה (ללא I/O). כל מנוע (ניתוב, מכונת מצבים, מקודד) נכתב כאן עם בדיקות.
- `apps/server` – Hono + `node:sqlite`. פיצ'ר = תיקייה `src/features/<name>/` עם `register(app, db)` שנרשם ב-`src/features.ts`.
- `apps/web` – React + Vite PWA. פיצ'ר = תיקייה `src/features/<name>/`. מרחב עבודה נרשם ב-`src/workspaces/registry.tsx`.

## כללים
1. **אידמפוטנטיות**: כל פעולה עסקית מהמכשיר עוברת דרך `runtime.mutate(type, payload)`, ובשרת דרך `registerMutation`. אין POST ישיר שמשנה מצב עסקי.
2. **כל כתיבה בשרת רושמת `recordChange`** באותה טרנזקציה, כדי שהמכשירים יסתנכרנו.
3. **הרשאות עובד**, לא ייעוד מכשיר: `permission` בכל mutation, ו-`requirePermission` בכל route ניהולי.
4. **מיגרציות**: `migrate(db, [{ id: '<feature>_0001', sql }])`. אסור לשנות מיגרציה קיימת.
5. **כסף** באגורות (integer). **זמן** ב-ISO UTC.
6. **UI**: עברית, RTL, רכיבים מ-`apps/web/src/ui/kit.tsx` וטוקנים מ-`styles.css`. כפתורים בגובה 44px לפחות, ומצבי ריק, טעינה ושגיאה.
7. **בדיקות**: `npm test` (vitest) חייב לעבור, וכך גם `npm run typecheck` ו-`npm run build`. בדיקות שרת משתמשות ב-`testServer()` מ-`apps/server/src/test-helpers.ts`.
8. **אל תשנו קבצי יסוד** מעבר לשורת רישום (`features.ts`, `registry.tsx`, `core/index.ts`). אם חייבים, תעדו את זה ב-PR.

## הרצה
```
npm install
npm run dev:server   # :8787 (DB_PATH=event-voca.db, OWNER_PIN=1234)
npm run dev:web      # :5173 (proxy ל-/api ו-/rt)
npm test && npm run typecheck && npm run build
```
עובדי דמו: בעלים `emp_owner`/1234, קופאית `emp_cashier`/1111, מלצר `emp_waiter`/2222, שף `emp_chef`/3333, מארחת `emp_hostess`/4444, ניקיון `emp_cleaner`/5555.
