import { z } from 'zod';

const requiredString = () =>
  z.string({ required_error: 'Bu alan zorunludur.', invalid_type_error: 'Metin olmalıdır.' });
const email = requiredString().email('Geçerli bir e-posta adresi girin.');

const bodyErrors = {
  required_error: 'İstek gövdesi zorunludur.',
  invalid_type_error: 'İstek gövdesi nesne olmalıdır.',
};

export const RegisterInSchema = z.object(
  {
    name: requiredString()
      .min(2, 'Ad en az 2 karakter olmalıdır.')
      .max(80, 'Ad en fazla 80 karakter olabilir.'),
    email,
    password: requiredString()
      .min(8, 'Parola en az 8 karakter olmalıdır.')
      .max(128, 'Parola en fazla 128 karakter olabilir.'),
  },
  bodyErrors,
);

export const LoginInSchema = z.object(
  { email, password: requiredString() },
  bodyErrors,
);

export type RegisterIn = z.infer<typeof RegisterInSchema>;
export type LoginIn = z.infer<typeof LoginInSchema>;
