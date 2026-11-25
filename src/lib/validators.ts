import {
  CustomerFormValues,
  CustomerFormErrors,
  LoginFormValues,
  LoginFormErrors,
} from '@/models/types';

export function validateCustomerForm(values: CustomerFormValues): CustomerFormErrors {
  const errors: CustomerFormErrors = {};

  // 1. Full Name: Required, at least 2 characters
  const trimmedName = values.fullName.trim();
  if (!trimmedName) {
    errors.fullName = "Full name is required";
  } else if (trimmedName.length < 2) {
    errors.fullName = "Full name must be at least 2 characters";
  }

  // 2. Phone Number: Required, 8 to 15 digits; spaces, dashes, and leading + allowed
  const trimmedPhone = values.phone.trim();
  const phoneCharRegex = /^\+?[\d\s-]+$/;
  const digitsOnly = trimmedPhone.replace(/\D/g, "");

  if (!trimmedPhone) {
    errors.phone = "Phone number is required";
  } else if (!phoneCharRegex.test(trimmedPhone) || digitsOnly.length < 8 || digitsOnly.length > 15) {
    errors.phone = "Phone number must be between 8 and 15 digits";
  }

  // 3. Email: Optional, but must be valid format if provided
  const trimmedEmail = values.email.trim();
  if (trimmedEmail) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address";
    }
  }

  return errors;
}

export function validateLoginForm(values: LoginFormValues): LoginFormErrors {
  const errors: LoginFormErrors = {};

  // 1. Email: Required and must look like an email
  const trimmedEmail = values.email.trim();
  if (!trimmedEmail) {
    errors.email = "Email is required";
  } else {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address";
    }
  }

  // 2. Password: Required and at least 6 characters
  if (!values.password) {
    errors.password = "Password is required";
  } else if (values.password.length < 6) {
    errors.password = "Password must be at least 6 characters";
  }

  return errors;
}

