import fs from 'node:fs';
const c = 'backend/src/modules/scale/controller.ts';
let s = fs.readFileSync(c, 'utf8');
s = s.replace(/import type \{ z \} from 'zod';\n/, '')
  .replace("import { AppError, Errors } from '../../shared/errors.ts';", "import { Errors } from '../../shared/errors.ts';")
  .replace(/\nfunction parseInput[\s\S]*?\n}\n/, '\n// Gecersiz girdi ZodError firlatir; middleware/error.ts diger uclarla ayni 422 VALIDATION_ERROR doner.\n')
  .replace('parseInput(scaleReadingInSchema, req.body)', 'scaleReadingInSchema.parse(req.body)')
  .replace('parseInput(scaleLatestQuerySchema, req.query)', 'scaleLatestQuerySchema.parse(req.query)');
fs.writeFileSync(c, s);
const t = 'backend/tests/scale.test.ts';
let u = fs.readFileSync(t, 'utf8');
const n = (u.match(/400/g) || []).length;
u = u.replace(/toBe\(400\)/g, 'toBe(422)').replace(/-> 400/g, '-> 422');
fs.writeFileSync(t, u);
console.log('test 400 once', n, 'sonra', (u.match(/400/g) || []).length);
