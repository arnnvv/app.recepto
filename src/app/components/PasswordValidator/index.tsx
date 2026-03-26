import { ValidationList, ValidationRule } from "../ValidationList";

export const PasswordValidator = ({ password, confirmPassword }: { password: string; confirmPassword: string }) => {
  const validationRules: ValidationRule[] = [
    {
      text: "At least one uppercase letter",
      validate: () => /[A-Z]/.test(password),
    },
    {
      text: "At least one lowercase letter",
      validate: () => /[a-z]/.test(password),
    },
    {
      text: "At least one number",
      validate: () => /[0-9]/.test(password),
    },

    {
      text: "Passwords match",
      validate: () => password === confirmPassword,
    },
    {
      text: "At least one special character (@#$%^&)",
      validate: () => /[@#$%^&]/.test(password),
    },
  ];

  return <ValidationList rules={validationRules} input={password} />;
};

export default PasswordValidator;
