import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

const PHONE_LENGTH = 11;
const PHONE_REGEX = /^01\d{9}$/;

const getPhoneError = (phone) => {
  if (!phone) return 'Mobile number is required.';
  if (phone.length !== PHONE_LENGTH)
    return `Mobile number must be exactly ${PHONE_LENGTH} digits.`;
  if (!phone.startsWith('01')) return 'Mobile number must start with 01.';
  if (!PHONE_REGEX.test(phone)) return 'Enter a valid mobile number.';
  return '';
};

const inputClass =
  'w-full rounded-xl border border-[var(--ds-chaff)] bg-white px-3.5 py-2.5 text-sm text-[var(--primaryColor)] outline-none transition placeholder:text-gray-400 focus:border-[var(--secondaryColor)] focus:ring-2 focus:ring-[var(--secondaryColor)]/25';

const labelClass = 'text-sm font-semibold text-[var(--primaryColor)]';

const AddressForm = forwardRef(({ user, onAddressChange }, ref) => {
  const nameInputRef = useRef(null);
  const phoneInputRef = useRef(null);
  const addressInputRef = useRef(null);
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    address: '',
  });

  useEffect(() => {
    if (user) {
      setFormData({
        fullName: user.fullName || '',
        phone: user.phone || '',
        address: user.address || '',
      });
    }
  }, [user]);

  // Send initial data on load (after the initial render and potential user prop update)
  useEffect(() => {
    onAddressChange(formData);
  }, [formData, onAddressChange]);

  const phoneError = getPhoneError(formData.phone);
  const showPhoneError =
    Boolean(phoneError) && (phoneTouched || attemptedSubmit);
  const showPhoneSuccess =
    !phoneError && phoneTouched && Boolean(formData.phone);

  useImperativeHandle(
    ref,
    () => ({
      validate() {
        setAttemptedSubmit(true);
        const focusField = (fieldRef) => {
          fieldRef.current?.focus();
          fieldRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          });
          return false;
        };
        if (!formData.fullName.trim()) return focusField(nameInputRef);
        if (phoneError) return focusField(phoneInputRef);
        if (!formData.address.trim()) return focusField(addressInputRef);
        return true;
      },
    }),
    [phoneError, formData.fullName, formData.address],
  );

  const handleChange = (e) => {
    const { name, value } = e.target;

    let newValue = value;

    // Only allow digits in the phone field
    if (name === 'phone') {
      newValue = value.replace(/\D/g, '').slice(0, PHONE_LENGTH);
    }

    setFormData((prev) => {
      const newData = { ...prev, [name]: newValue };
      return newData;
    });
  };

  return (
    <section
      aria-labelledby="delivery-address-heading"
      className="ds-card p-4 sm:p-6"
    >
      <h2
        id="delivery-address-heading"
        className="text-xl font-bold italic text-[var(--primaryColor)] sm:text-2xl"
      >
        Delivery address
      </h2>
      <p className="mt-1 text-sm text-[var(--ds-ink-soft)]">
        Where should the mill send your rice?
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {/* Full Name */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="fullName" className={labelClass}>
            Full name{' '}
            <span className="text-[var(--ds-sale)]" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="fullName"
            ref={nameInputRef}
            name="fullName"
            type="text"
            autoComplete="name"
            placeholder="e.g. Md. Rahim Uddin"
            className={inputClass}
            required
            value={formData.fullName}
            onChange={handleChange}
          />
        </div>

        {/* Phone */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="phone" className={labelClass}>
            Mobile number{' '}
            <span className="text-[var(--ds-sale)]" aria-hidden="true">
              *
            </span>
          </label>

          <div className="relative">
            <input
              id="phone"
              ref={phoneInputRef}
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              placeholder="e.g. 01712345678"
              maxLength={PHONE_LENGTH}
              className={`pr-10 ${
                showPhoneError
                  ? 'w-full rounded-xl border border-red-500 bg-red-50 px-3.5 py-2.5 text-sm text-[var(--primaryColor)] outline-none transition placeholder:text-gray-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/25'
                  : showPhoneSuccess
                    ? `${inputClass} border-[var(--secondaryColor)]!`
                    : inputClass
              }`}
              required
              aria-invalid={showPhoneError}
              aria-describedby={showPhoneError ? 'phone-error' : 'phone-helper'}
              value={formData.phone}
              onChange={handleChange}
              onBlur={() => setPhoneTouched(true)}
            />
            {showPhoneError && (
              <AlertCircle
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-red-500"
                aria-hidden="true"
              />
            )}
            {showPhoneSuccess && (
              <CheckCircle2
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[var(--ds-green-ink)]"
                aria-hidden="true"
              />
            )}
          </div>

          <div className="flex items-start justify-between gap-2 text-xs">
            <div aria-live="polite" className="min-h-4">
              {showPhoneError ? (
                <p
                  id="phone-error"
                  className="flex items-center gap-1 font-medium text-red-600"
                >
                  <AlertCircle
                    className="size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  {phoneError}
                </p>
              ) : showPhoneSuccess ? (
                <p className="flex items-center gap-1 font-medium text-[var(--ds-green-ink)]">
                  <CheckCircle2
                    className="size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  Looks good
                </p>
              ) : (
                <p id="phone-helper" className="text-[var(--ds-ink-soft)]">
                  11 digits, starting with 01 (e.g. 01712345678).
                </p>
              )}
            </div>
            <span
              className={`shrink-0 tabular-nums ${
                showPhoneError ? 'font-medium text-red-600' : 'text-gray-400'
              }`}
            >
              {formData.phone.length}/{PHONE_LENGTH}
            </span>
          </div>
        </div>

        {/* Address */}
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="address" className={labelClass}>
            Address{' '}
            <span className="text-[var(--ds-sale)]" aria-hidden="true">
              *
            </span>
          </label>
          <textarea
            id="address"
            ref={addressInputRef}
            name="address"
            rows={2}
            autoComplete="street-address"
            placeholder="House / road / area, nearby landmark"
            className={`${inputClass} resize-y`}
            required
            value={formData.address}
            onChange={handleChange}
          />
          <p className="text-xs text-[var(--ds-ink-soft)]">
            Add a nearby landmark if your street is hard to find.
          </p>
        </div>
      </div>
    </section>
  );
});

AddressForm.displayName = 'AddressForm';

export default AddressForm;
