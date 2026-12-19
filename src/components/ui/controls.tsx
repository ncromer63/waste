import { useId, type ButtonHTMLAttributes, type ReactNode } from 'react';

const inputClass =
  'min-h-11 w-full rounded-lg border border-ink/50 bg-white px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand aria-invalid:border-danger';

interface ControlProps {
  id: string;
  className: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
}

interface FieldProps {
  label: string;
  error?: string | null;
  hint?: string;
  children: (control: ControlProps) => ReactNode;
}

/** Etiket, ipucu ve hatayi form alanina erisilebilir bicimde baglar. */
export function Field({ label, error, hint, children }: FieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-deep">
        {label}
      </label>
      {children({
        id,
        className: inputClass,
        'aria-invalid': Boolean(error),
        'aria-describedby': note ? noteId : undefined,
      })}
      {note ? (
        <p id={noteId} className={`mt-1 text-sm ${error ? 'text-danger' : 'text-ink/80'}`}>
          {note}
        </p>
      ) : null}
    </div>
  );
}

const variants = {
  primary: 'bg-brand text-white hover:bg-deep',
  secondary: 'border border-brand bg-white text-brand hover:bg-support',
  danger: 'border border-danger bg-white text-danger hover:bg-danger hover:text-white',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
}

export function Button({ variant = 'primary', type = 'button', className = '', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={`min-h-11 cursor-pointer rounded-lg px-4 py-2 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}
      {...rest}
    />
  );
}
